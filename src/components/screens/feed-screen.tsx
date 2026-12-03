"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
import { Eye, Flag, ImagePlus, Lock, MessageCircle, Pencil, Send, Trash2, X } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { Rozi } from "@/components/app/rozi";
import { useScrollLock } from "@/components/app/use-scroll-lock";
import { EmptyState } from "@/components/ui/empty-state";
import { SheetGrip } from "@/components/ui/sheet-grip";
import { hideWeights, workoutCard } from "@/lib/chats";
import { agoLabel, CAPTION_MAX, COMMENT_MAX, countLabel, preparePhoto, type PostAudience } from "@/lib/feed";
import {
  addComment, createPost, createYogaPost, deleteComment, deletePost, loadFeed, loadPost, photoLinks, reportPost, setPostLike,
  type FeedComment, type FeedPost, type PostReportReason, type YogaCard,
} from "@/lib/feed-repository";
import type { WorkoutSession } from "@/lib/types";
import { WorkoutCardView } from "./chats-screen";
import { LotusIcon } from "@/components/ui/lotus-icon";

const REPORT_REASONS: Array<{ id: PostReportReason; label: string }> = [
  { id: "harassment", label: "Harassment or bullying" }, { id: "inappropriate", label: "Inappropriate" }, { id: "spam", label: "Spam" },
  { id: "unsafe", label: "Unsafe advice" }, { id: "other", label: "Something else" },
];

/**
 * The feed: workouts you and your friends (and your Train together group) chose to post, newest first — a photo,
 * the workout card, a caption, 💪 likes and comments. Only friends see posts; never strangers.
 */
export function FeedScreen() {
  const { isDemo, browserClient, setNotice } = useFitTrack();
  const params = useSearchParams();
  const [posts, setPosts] = useState<FeedPost[] | null | undefined>(undefined);
  const [links, setLinks] = useState<Map<string, string>>(new Map());
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<string | null>(params.get("post"));

  const withPhotos = useCallback(async (list: FeedPost[]) => {
    if (!browserClient) return;
    const fresh = await photoLinks(browserClient, list.map((post) => post.photo ?? "").filter(Boolean));
    setLinks((current) => new Map([...current, ...fresh]));
  }, [browserClient]);

  const refresh = useCallback(async () => {
    if (isDemo || !browserClient) { setPosts(null); return; }
    try {
      const list = await loadFeed(browserClient);
      setPosts(list); setMore((list?.length ?? 0) === 20);
      if (list) void withPhotos(list);
    } catch { setPosts(null); }
  }, [isDemo, browserClient, withPhotos]);
  useEffect(() => { const timer = window.setTimeout(() => void refresh(), 0); return () => window.clearTimeout(timer); }, [refresh]);

  async function older() {
    if (!browserClient || !posts?.length) return;
    const page = await loadFeed(browserClient, posts[posts.length - 1].at).catch(() => []);
    if (!page) return;
    setPosts([...posts, ...page.filter((post) => !posts.some((existing) => existing.id === post.id))]);
    setMore(page.length === 20);
    void withPhotos(page);
  }

  const update = (next: FeedPost | null, id: string) => setPosts((list) => list ? (next ? list.map((post) => post.id === id ? next : post) : list.filter((post) => post.id !== id)) : list);

  if (isDemo || !browserClient) return <section className="feed-page"><EmptyState mood="cheer" title="Sign in to see the feed" text="See the workouts your friends post — and cheer them on with a 💪." action={{ label: "Sign in", href: "/settings?section=account" }} /></section>;
  if (posts === undefined) return <section className="feed-page"><p className="card-note" role="status">Loading the feed…</p></section>;
  if (posts === null) return <section className="feed-page"><EmptyState mood="chat-thinking" title="Almost ready" text="The feed needs the latest update. Please check back soon." /></section>;

  return (
    <section className="feed-page">
      <p className="feed-note">Only your friends and your Train together group see these posts.</p>
      {posts.length ? posts.map((post) => <PostCard key={post.id} post={post} photoUrl={post.photo ? links.get(post.photo) : undefined} onOpen={() => setOpen(post.id)}
        onChange={(next) => update(next, post.id)} onNotice={setNotice} />)
        : <div className="panel"><EmptyState mood="workout" title="Nothing here yet" text="Finish a workout and tap “Post to feed” — your friends’ posts show up here too." action={{ label: "Go to Train", href: "/today" }} /></div>}
      {more && <button type="button" className="button button-subtle feed-more" onClick={() => void older()}>Show older posts</button>}
      {open && <CommentsSheet postId={open} onClose={() => setOpen(null)} onChange={(next) => update(next, open)} />}
    </section>
  );
}

/** One post in the feed. */
function PostCard({ post, photoUrl, onOpen, onChange, onNotice }: { post: FeedPost; photoUrl?: string; onOpen: () => void; onChange: (post: FeedPost | null) => void; onNotice: (text: string) => void }) {
  const { state, browserClient, weightUnit } = useFitTrack();
  const mine = post.authorId === state.profile.id;
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [busy, setBusy] = useState(false);

  async function like() {
    if (!browserClient || busy) return;
    const on = !post.liked;
    onChange({ ...post, liked: on, likes: Math.max(0, post.likes + (on ? 1 : -1)) });
    try { const likes = await setPostLike(browserClient, post.id, on); onChange({ ...post, liked: on, likes }); }
    catch (cause) { onChange(post); onNotice(cause instanceof Error ? cause.message : "That didn’t work."); }
  }

  async function remove() {
    if (!browserClient || !window.confirm("Delete this post? Its photo, likes and comments go too.")) return;
    setBusy(true);
    try { await deletePost(browserClient, post.id); onChange(null); onNotice("Post deleted."); }
    catch (cause) { onNotice(cause instanceof Error ? cause.message : "That didn’t work."); setBusy(false); }
  }

  return (
    <article className="panel post-card">
      <header className="post-head">
        <Link href={`/people/${post.authorId}`} className="post-author-face" aria-label={`${post.author}’s profile`}><Avatar value={post.avatar} name={post.author} size={42} /></Link>
        <span><Link href={`/people/${post.authorId}`} className="post-author"><strong>{mine ? "You" : post.author}</strong></Link><small>{agoLabel(post.at)}</small></span>
        <button type="button" className="icon-button" aria-label="Post options" aria-expanded={menu} onClick={() => setMenu(!menu)}>···</button>
        {menu && <div className="chat-menu" role="menu">
          {mine ? <button type="button" role="menuitem" className="danger-text" disabled={busy} onClick={() => { setMenu(false); void remove(); }}><Trash2 aria-hidden="true" /> Delete post</button>
            : <button type="button" role="menuitem" onClick={() => { setMenu(false); setReporting(true); }}><Flag aria-hidden="true" /> Report post</button>}
        </div>}
      </header>
      {post.photo && <div className="post-photo">{photoUrl
        // eslint-disable-next-line @next/next/no-img-element -- short-lived private link, not optimisable by next/image
        ? <img src={photoUrl} alt={`Photo from ${post.author}’s workout`} loading="lazy" />
        : <span className="post-photo-wait" aria-hidden="true" />}</div>}
      {post.caption && <p className="post-caption">{post.caption}</p>}
      {post.card && <WorkoutCardView card={post.card} unit={weightUnit} />}
      {post.yoga && <YogaCardView card={post.yoga} />}
      <div className="post-actions">
        <button type="button" className={`post-like ${post.liked ? "on" : ""}`} aria-pressed={post.liked} aria-label={post.liked ? "Remove your 💪" : "Send 💪"} onClick={() => void like()}>
          <span aria-hidden="true">💪</span> {post.likes || ""}
        </button>
        <button type="button" className="post-comments-button" onClick={onOpen}><MessageCircle aria-hidden="true" /> {post.commentCount || ""}<span className="sr-only"> comments</span></button>
        {post.likes > 0 && <small>{countLabel(post.likes, "person sent 💪", "people sent 💪")}</small>}
      </div>
      {post.comments.length > 0 && <button type="button" className="post-preview" onClick={onOpen}>
        {post.comments.map((item) => <span key={item.id}><strong>{item.authorId === state.profile.id ? "You" : item.author.split(" ")[0]}</strong> {item.body}</span>)}
        {post.commentCount > post.comments.length && <small>View all {post.commentCount} comments</small>}
      </button>}
      {reporting && <ReportSheet postId={post.id} commentId={null} onClose={() => setReporting(false)} />}
    </article>
  );
}

/** All comments on a post, and the box to add one. */
function CommentsSheet({ postId, onClose, onChange }: { postId: string; onClose: () => void; onChange: (post: FeedPost | null) => void }) {
  const { state, browserClient } = useFitTrack();
  useScrollLock();
  const [post, setPost] = useState<FeedPost | null | undefined>(undefined);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reporting, setReporting] = useState<FeedComment | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const me = state.profile.id;

  useEffect(() => {
    if (!browserClient) return;
    let live = true;
    loadPost(browserClient, postId).then((found) => { if (live) setPost(found); }).catch(() => { if (live) setPost(null); });
    return () => { live = false; };
  }, [browserClient, postId]);

  async function send() {
    if (!browserClient || !post || busy) return;
    const body = text.trim();
    if (!body) return;
    setBusy(true); setError("");
    try {
      const added = await addComment(browserClient, post.id, body);
      const next = { ...post, comments: [...post.comments, { ...added, author: state.profile.displayName, ...(state.profile.avatar ? { avatar: state.profile.avatar } : {}) }], commentCount: post.commentCount + 1 };
      setPost(next); setText("");
      onChange({ ...next, comments: next.comments.slice(-2) });
      window.setTimeout(() => end.current?.scrollIntoView({ block: "end" }), 50);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "That didn’t send."); }
    finally { setBusy(false); }
  }

  async function remove(item: FeedComment) {
    if (!browserClient || !post) return;
    try {
      if (await deleteComment(browserClient, item.id)) {
        const next = { ...post, comments: post.comments.filter((entry) => entry.id !== item.id), commentCount: Math.max(0, post.commentCount - 1) };
        setPost(next); onChange({ ...next, comments: next.comments.slice(-2) });
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "That didn’t work."); }
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Comments" onClick={onClose}>
      <section className="modal chat-sheet comments-sheet" onClick={(event) => event.stopPropagation()}>
        <SheetGrip onClose={onClose} />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <h2>Comments</h2>
        {post === undefined ? <p role="status" className="card-note">Loading…</p> : post === null ? <p className="card-note">This post was deleted or isn’t shared with you.</p> : <>
          <p className="card-note">{post.authorId === me ? "Your" : `${post.author.split(" ")[0]}’s`} {post.card?.title ?? "workout"}</p>
          {post.comments.length ? <ul className="comment-list">{post.comments.map((item) => {
            const canDelete = item.authorId === me || post.authorId === me;
            return (
              <li key={item.id}>
                <Avatar value={item.avatar} name={item.author} size={34} />
                <span><strong>{item.authorId === me ? "You" : item.author}</strong> <small>{agoLabel(item.at)}</small><p>{item.body}</p></span>
                {canDelete ? <button type="button" className="icon-button" aria-label="Delete comment" onClick={() => void remove(item)}><Trash2 aria-hidden="true" /></button>
                  : <button type="button" className="icon-button" aria-label="Report comment" onClick={() => setReporting(item)}><Flag aria-hidden="true" /></button>}
              </li>
            );
          })}</ul> : <div className="chat-empty"><Rozi mood="chat-hello" size={90} eager /><p>No comments yet. Say something nice 💬</p></div>}
          <div ref={end} />
          <div className="comment-compose">
            <label className="msg-input"><span className="sr-only">Comment</span><textarea rows={1} maxLength={COMMENT_MAX + 50} value={text} placeholder="Add a comment" onChange={(event) => { setText(event.target.value); setError(""); }}
              onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} /></label>
            <button type="button" className="button button-primary chat-send" aria-label="Post comment" disabled={busy || !text.trim() || text.trim().length > COMMENT_MAX} onClick={() => void send()}><Send aria-hidden="true" /></button>
          </div>
        </>}
        {error && <p role="alert" className="form-error">{error}</p>}
        {reporting && post && <ReportSheet postId={post.id} commentId={reporting.id} onClose={() => setReporting(null)} />}
      </section>
    </div>,
    document.body,
  );
}

/** Report a post or a comment. */
function ReportSheet({ postId, commentId, onClose }: { postId: string; commentId: string | null; onClose: () => void }) {
  const { browserClient, setNotice } = useFitTrack();
  useScrollLock();
  const [reason, setReason] = useState<PostReportReason | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    if (!browserClient || !reason || busy) return;
    setBusy(true);
    try { await reportPost(browserClient, postId, commentId, reason, note); setNotice("Thanks — it was reported. You can also block this person from their chat."); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "That didn’t work."); setBusy(false); }
  }
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="modal-backdrop report-backdrop" role="dialog" aria-modal="true" aria-label="Report" onClick={onClose}>
      <section className="modal chat-sheet" onClick={(event) => event.stopPropagation()}>
        <SheetGrip onClose={onClose} />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <h2>Report this {commentId ? "comment" : "post"}</h2>
        <div className="chip-row">{REPORT_REASONS.map((item) => <button key={item.id} type="button" className={`chip ${reason === item.id ? "chip-on" : ""}`} aria-pressed={reason === item.id} onClick={() => setReason(item.id)}>{item.label}</button>)}</div>
        <label className="field-label">More details <small className="field-hint">optional</small><textarea rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /></label>
        <button type="button" className="button button-primary full-width" disabled={busy || !reason} onClick={() => void send()}><Flag aria-hidden="true" /> Report</button>
        {error && <p role="alert" className="form-error">{error}</p>}
      </section>
    </div>,
    document.body,
  );
}

/** A finished yoga flow on a post: the flow's name and minutes (minutes come from the database). */
export function YogaCardView({ card }: { card: YogaCard }) {
  return (
    <div className="yoga-post-card">
      <span className="yoga-post-icon"><LotusIcon aria-hidden="true" /></span>
      <span><small>Yoga</small><strong>{card.title}</strong><em>{card.minutes} min</em></span>
    </div>
  );
}

const AUDIENCES: Array<{ id: PostAudience; label: string; note: string }> = [
  { id: "all", label: "Friends and group", note: "Everyone in Friends and Train together" },
  { id: "friends", label: "Friends only", note: "Only people in your Friends" },
  { id: "group", label: "Group only", note: "Only your Train together group" },
];

/** "Post to feed" after a workout: a preview, who can see it, and whether it shows weights. Nothing is shared until you tap Post. */
export function PostWorkoutSheet({ session, onClose, onPosted }: { session: WorkoutSession; onClose: () => void; onPosted: () => void }) {
  const { state, browserClient, weightUnit } = useFitTrack();
  const [audience, setAudience] = useState<PostAudience>("all");
  const [weights, setWeights] = useState(true);
  const full = useMemo(() => workoutCard(session, state.sessions), [session, state.sessions]);
  const card = full && (weights ? full : hideWeights(full));
  return (
    <PostSheet onClose={onClose} onPosted={onPosted} placeholder="How did it go?"
      blocked={card ? "" : "Finish at least one set to post this workout."}
      posted={audience === "group" ? "Posted! Your Train together group can see it." : audience === "friends" ? "Posted! Your friends can see it in the feed." : "Posted! Your friends and group can see it in the feed."}
      preview={card && <WorkoutCardView card={card} unit={weightUnit} first={3} />}
      submit={(caption, photo) => createPost(browserClient!, state.profile.id, { date: session.date, card: card!, caption, photo, audience })}>
      <fieldset className="post-who">
        <legend><Lock aria-hidden="true" />Who can see it?</legend>
        {AUDIENCES.map((option) => <label key={option.id}>
          <input type="radio" name="post-audience" checked={audience === option.id} onChange={() => setAudience(option.id)} />
          <span><strong>{option.label}</strong><small>{option.note}</small></span>
        </label>)}
      </fieldset>
      {full?.exercises.some((exercise) => exercise.topKg) && <div className="post-weights">
        <span><strong>Show my weights</strong><small>Off hides the {weightUnit} on every move</small></span>
        <button type="button" role="switch" aria-checked={weights} aria-label="Show my weights" className={`toggle ${weights ? "on" : ""}`} onClick={() => setWeights(!weights)}><span /></button>
      </div>}
    </PostSheet>
  );
}

/** "Post to feed" after a yoga flow (Yoga Phase 3). The database refuses a flow that wasn't finished that day. */
export function PostYogaSheet({ flowId, title, minutes, date, onClose, onPosted }: { flowId: string; title: string; minutes: number; date: string; onClose: () => void; onPosted?: () => void }) {
  const { state, browserClient } = useFitTrack();
  return (
    <PostSheet onClose={onClose} onPosted={onPosted} placeholder="How do you feel?" note="Your friends and your Train together group will see it. Never strangers."
      blocked="" preview={<YogaCardView card={{ title, minutes, flowId }} />}
      submit={(caption, photo) => createYogaPost(browserClient!, state.profile.id, { date, flowId, title, caption, photo })} />
  );
}

function PostSheet({ preview, blocked, placeholder, note, posted = "Posted! Your friends can see it in the feed.", children, submit, onClose, onPosted }: {
  preview: React.ReactNode; blocked: string; placeholder: string; note?: string; posted?: string; children?: React.ReactNode;
  submit: (caption: string, photo: Blob | null) => Promise<unknown>; onClose: () => void; onPosted?: () => void;
}) {
  const { state, browserClient, setNotice } = useFitTrack();
  useScrollLock();
  const [caption, setCaption] = useState("");
  const [writing, setWriting] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy("photo"); setError("");
    try { const small = await preparePhoto(file); setPhoto(small); setPreviewUrl(URL.createObjectURL(small)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "That photo couldn’t be used."); }
    finally { setBusy(""); if (picker.current) picker.current.value = ""; }
  }

  async function post() {
    if (!browserClient || blocked || busy) return;
    setBusy("post"); setError("");
    try {
      await submit(caption.trim(), photo);
      setNotice(posted);
      onPosted?.(); onClose();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "That didn’t post. Try again."); setBusy(""); }
  }

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Post to feed" onClick={onClose}>
      <section className="modal chat-sheet post-sheet" onClick={(event) => event.stopPropagation()}>
        <SheetGrip onClose={onClose} />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <h2>Post to feed</h2>
        {note && <p className="card-note">{note}</p>}
        {blocked ? <p className="card-note">{blocked}</p> : <>
          <p className="post-label"><Eye aria-hidden="true" />This is what they will see</p>
          <div className="post-preview">
            <div className="post-preview-me"><Avatar value={state.profile.avatar} name={state.profile.displayName} size={36} /><span><strong>{state.profile.displayName}</strong><small>Now</small></span></div>
            {previewUrl && <div className="post-photo">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the shrunk photo */}
              <img src={previewUrl} alt="Your photo" />
              <button type="button" className="icon-button post-photo-remove" aria-label="Remove photo" onClick={() => { setPhoto(null); setPreviewUrl(""); }}><X aria-hidden="true" /></button>
            </div>}
            {caption.trim() && <p>{caption}</p>}
            {preview}
          </div>
          <div className="post-add">
            <button type="button" disabled={busy === "photo"} onClick={() => picker.current?.click()}><ImagePlus aria-hidden="true" />{busy === "photo" ? <span role="status">Preparing…</span> : previewUrl ? "Change photo" : "Add a photo"}</button>
            <button type="button" aria-expanded={writing} onClick={() => setWriting(!writing)}><Pencil aria-hidden="true" />Caption</button>
          </div>
          <input ref={picker} type="file" accept="image/*" hidden onChange={(event) => void pick(event.target.files?.[0])} />
          {writing && <textarea className="post-caption" aria-label="Caption, optional" rows={2} maxLength={CAPTION_MAX} value={caption} placeholder={placeholder} autoFocus onChange={(event) => setCaption(event.target.value)} />}
          {children}
          <button type="button" className="button button-primary live-next" disabled={Boolean(busy)} onClick={() => void post()}><span>{busy === "post" ? "Posting…" : "Post"}</span><i><Send aria-hidden="true" /></i></button>
        </>}
        {error && <p role="alert" className="form-error">{error}</p>}
      </section>
    </div>,
    document.body,
  );
}
