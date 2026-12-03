import type { PostAudience } from "./feed";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readWorkoutCard, type WorkoutCard } from "./chats";

type Row = Record<string, unknown>;
const NOT_READY = "The feed needs the latest database update. Please try again after it's installed.";
const BUCKET = "post-photos";

function fail(error: { code?: string; message: string }): never {
  const missing = error.code === "PGRST202" || error.code === "42883" || error.code === "PGRST205" || error.code === "42P01";
  throw new Error(missing ? NOT_READY : error.message);
}

export interface FeedComment { id: string; authorId: string; author: string; avatar?: string; body: string; at: string }
export interface FeedPost {
  id: string;
  authorId: string;
  author: string;
  avatar?: string;
  date: string;
  card: WorkoutCard | null;
  /** A yoga post (Yoga Phase 3): the flow and its minutes, filled in by the database from the finished flow. */
  yoga: YogaCard | null;
  caption: string;
  /** Storage path of the photo (load it with `photoLinks`). */
  photo: string | null;
  at: string;
  likes: number;
  liked: boolean;
  commentCount: number;
  comments: FeedComment[];
}

export interface YogaCard { title: string; minutes: number; flowId: string }

export function readYogaCard(payload: unknown): YogaCard | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as Row;
  if (row.kind !== "yoga" || typeof row.title !== "string") return null;
  return { title: row.title, minutes: Math.max(0, Number(row.minutes) || 0), flowId: String(row.flow_id ?? "") };
}

const comment = (row: Row): FeedComment => ({
  id: String(row.id), authorId: String(row.author_id), author: String(row.author ?? "Friend"), body: String(row.body ?? ""), at: String(row.at ?? row.created_at ?? ""),
  ...(typeof row.avatar === "string" && row.avatar ? { avatar: row.avatar } : {}),
});

export function toPost(row: Row): FeedPost {
  return {
    id: String(row.id), authorId: String(row.author_id), author: String(row.author ?? "Friend"), date: String(row.date ?? ""),
    ...(typeof row.avatar === "string" && row.avatar ? { avatar: row.avatar } : {}),
    card: readYogaCard(row.card) ? null : readWorkoutCard(row.card), yoga: readYogaCard(row.card), caption: String(row.caption ?? ""), photo: typeof row.photo === "string" && row.photo ? row.photo : null,
    at: String(row.at ?? ""), likes: Number(row.likes ?? 0), liked: row.liked === true, commentCount: Number(row.comment_count ?? 0),
    comments: Array.isArray(row.comments) ? (row.comments as Row[]).map(comment) : [],
  };
}

/** Your feed, newest first (null before the database update). Pass the last post's time for the next page. */
export async function loadFeed(client: SupabaseClient, before?: string): Promise<FeedPost[] | null> {
  const { data, error } = await client.rpc("feed", before ? { p_before: before, p_limit: 20 } : { p_limit: 20 });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883") return null;
    fail(error);
  }
  return ((data ?? []) as Row[]).map(toPost);
}

/** One post with all its comments (null if it's gone or you can't see it). */
export async function loadPost(client: SupabaseClient, postId: string): Promise<FeedPost | null> {
  const { data, error } = await client.rpc("post_detail", { p_post: postId });
  if (error) fail(error);
  return data ? toPost(data as Row) : null;
}

/** Short-lived private links for post photos (only works for photos you're allowed to see). */
export async function photoLinks(client: SupabaseClient, paths: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return new Map();
  const { data, error } = await client.storage.from(BUCKET).createSignedUrls(unique, 60 * 60);
  if (error || !data) return new Map();
  return new Map(data.filter((item) => item.signedUrl && item.path).map((item) => [item.path as string, item.signedUrl]));
}

/** Uploads the (already shrunk) photo into your own folder. Returns its path, or null without a photo. */
async function uploadPhoto(client: SupabaseClient, userId: string, photo: Blob | null | undefined): Promise<string | null> {
  if (!photo) return null;
  const path = `${userId}/${crypto.randomUUID()}.${photo.type === "image/jpeg" ? "jpg" : "webp"}`;
  const { error } = await client.storage.from(BUCKET).upload(path, photo, { contentType: photo.type, cacheControl: "3600", upsert: false });
  if (error) throw new Error(error.message.includes("exceeded") ? "That photo is too large. Try another one." : `The photo didn’t upload: ${error.message}`);
  return path;
}

/** Calls the create function; if the post can't be made, the uploaded photo is removed again. */
async function createWithPhoto(client: SupabaseClient, userId: string, photo: Blob | null | undefined, name: string, args: Record<string, unknown>): Promise<string> {
  const path = await uploadPhoto(client, userId, photo);
  const { data, error } = await client.rpc(name, { ...args, p_photo: path });
  if (error) {
    if (path) await client.storage.from(BUCKET).remove([path]);
    fail(error);
  }
  return String(data);
}

/** Posts a finished workout (card, caption, optional photo). */
export async function createPost(client: SupabaseClient, userId: string, input: { date: string; card: WorkoutCard; caption: string; photo?: Blob | null; audience?: PostAudience }): Promise<string> {
  // "all" is sent without the new argument, so posting works before the database update too. A smaller audience then
  // fails (nothing is posted): it must never go out to more people than chosen.
  const limited = input.audience && input.audience !== "all";
  return createWithPhoto(client, userId, input.photo, "create_post", { p_date: input.date, p_card: input.card, p_caption: input.caption, ...(limited ? { p_audience: input.audience } : {}) })
    .catch((cause) => { throw limited && cause instanceof Error && cause.message === NOT_READY ? new Error("Choosing who sees it isn’t switched on yet. Nothing was posted.") : cause; });
}

/**
 * Posts a finished yoga flow. The database checks the flow was finished that day (yoga_sessions) and fills in the
 * minutes itself; only the title shown on the card comes from the app.
 */
export async function createYogaPost(client: SupabaseClient, userId: string, input: { date: string; flowId: string; title: string; caption: string; photo?: Blob | null }): Promise<string> {
  return createWithPhoto(client, userId, input.photo, "create_yoga_post", { p_date: input.date, p_flow_id: input.flowId, p_title: input.title.slice(0, 80), p_caption: input.caption });
}

/** Deletes your post and its photo. */
export async function deletePost(client: SupabaseClient, postId: string): Promise<void> {
  const { data, error } = await client.rpc("delete_post", { p_post: postId });
  if (error) fail(error);
  if (typeof data === "string" && data) await client.storage.from(BUCKET).remove([data]);
}

/** Workout days (or, with `yoga`, yoga days) you've already posted. Empty before the database update. */
export async function loadPostedDates(client: SupabaseClient, since: string, kind: "workout" | "yoga" = "workout"): Promise<Set<string>> {
  const { data, error } = await client.rpc(kind === "yoga" ? "my_yoga_post_dates" : "my_post_dates", { p_since: since });
  if (error) return new Set();
  return new Set(((data ?? []) as unknown[]).map((value) => String(typeof value === "object" && value ? Object.values(value)[0] : value)));
}

async function call<T>(client: SupabaseClient, name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.rpc(name, args);
  if (error) fail(error);
  return data as T;
}

/** Like or unlike; returns the new like count. Tells the author about a new like (best effort). */
export async function setPostLike(client: SupabaseClient, postId: string, on: boolean): Promise<number> {
  const count = Number(await call<number>(client, "set_post_like", { p_post: postId, p_on: on }));
  if (on) void notifyFeed(client, "like", postId);
  return count;
}

export async function addComment(client: SupabaseClient, postId: string, body: string): Promise<FeedComment> {
  const row = await call<Row>(client, "add_comment", { p_post: postId, p_body: body });
  void notifyFeed(client, "comment", postId);
  return comment(row);
}

export const deleteComment = (client: SupabaseClient, commentId: string) => call<boolean>(client, "delete_comment", { p_comment: commentId });
export type PostReportReason = "harassment" | "inappropriate" | "spam" | "unsafe" | "other";
export const reportPost = (client: SupabaseClient, postId: string, commentId: string | null, reason: PostReportReason, note: string) =>
  call<boolean>(client, "report_post", { p_post: postId, p_comment: commentId, p_reason: reason, p_note: note });

async function notifyFeed(client: SupabaseClient, kind: "like" | "comment", postId: string): Promise<void> {
  const { data } = await client.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return;
  await fetch("/api/push/feed", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ kind, postId }) }).catch(() => undefined);
}
