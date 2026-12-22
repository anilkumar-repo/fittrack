"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Flame, UserPlus, X } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { MessageButton } from "@/components/app/message-button";
import { EmptyState } from "@/components/ui/empty-state";
import { BIO_LIMIT, normalizeUsername, relationAction, suggestUsername, usernameProblem, type Relation } from "@/lib/discover";
import {
  cancelFriendRequest, loadFriendRequests, loadPersonProfile, respondFriendRequest, sendFriendRequest, setPublicProfile, usernameAvailable,
  type FriendRequests, type Person, type PersonProfile,
} from "@/lib/discover-repository";

/** Friend button logic shared by request rows and profile pages. Returns the new relation. */
function useFriendAction() {
  const { browserClient, setNotice } = useFitTrack();
  const [busy, setBusy] = useState("");
  const act = useCallback(async (person: Pick<Person, "id" | "name" | "relation" | "requestId">): Promise<Relation | null> => {
    if (!browserClient || busy) return null;
    const { action } = relationAction(person.relation);
    if (action === "none") return null;
    setBusy(person.id);
    try {
      if (action === "add") {
        const result = await sendFriendRequest(browserClient, person.id);
        setNotice(result === "requested" ? `Friend request sent to ${person.name.split(" ")[0]}.` : `You and ${person.name.split(" ")[0]} are friends now.`);
        return result === "requested" ? "requested" : "friend";
      }
      if (action === "cancel") { await cancelFriendRequest(browserClient, person.id); setNotice("Request cancelled."); return "none"; }
      // accept: an incoming request (the database also accepts when you send one back)
      if (person.requestId) await respondFriendRequest(browserClient, person.requestId, true);
      else await sendFriendRequest(browserClient, person.id);
      setNotice(`You and ${person.name.split(" ")[0]} are friends now.`);
      return "friend";
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "That didn’t work. Try again."); return null; }
    finally { setBusy(""); }
  }, [browserClient, busy, setNotice]);
  return { act, busy };
}

/** One person in friend requests. */
function PersonRow({ person, onChange, extra }: { person: Person; onChange: (next: Person) => void; extra?: React.ReactNode }) {
  const { act, busy } = useFriendAction();
  const { label, action } = relationAction(person.relation);
  return (
    <li className="person-row">
      <Link href={`/people/${person.id}`} className="person-link">
        <Avatar value={person.avatar} name={person.name} size={44} />
        <span><strong>{person.name}</strong><small>{[person.username ? `@${person.username}` : "", person.mutual ? `${person.mutual} mutual ${person.mutual === 1 ? "friend" : "friends"}` : ""].filter(Boolean).join(" · ") || " "}</small></span>
      </Link>
      {extra ?? (action === "none"
        ? <span className="person-state"><Check aria-hidden="true" /> {label}</span>
        : <button type="button" className={`button small ${action === "cancel" ? "button-subtle" : "button-primary"}`} disabled={busy === person.id}
          onClick={async () => { const next = await act(person); if (next) onChange({ ...person, relation: next }); }}>
          {action === "add" && <UserPlus aria-hidden="true" />}{label}
        </button>)}
    </li>
  );
}

/** Friends: requests waiting for you, and the ones you sent. Nothing shows when there are none. */
export function FriendRequestsCard({ onAccepted }: { onAccepted: () => void }) {
  const { isDemo, browserClient, setNotice } = useFitTrack();
  const [requests, setRequests] = useState<FriendRequests>({ incoming: [], outgoing: [] });
  const { act, busy } = useFriendAction();
  const refresh = useCallback(async () => {
    if (!isDemo && browserClient) setRequests(await loadFriendRequests(browserClient));
  }, [isDemo, browserClient]);
  useEffect(() => { const timer = window.setTimeout(() => void refresh(), 0); return () => window.clearTimeout(timer); }, [refresh]);

  async function decline(person: Person) {
    if (!browserClient || !person.requestId) return;
    try { await respondFriendRequest(browserClient, person.requestId, false); } catch (cause) { setNotice(cause instanceof Error ? cause.message : "That didn’t work. Try again."); }
    void refresh();
  }

  return <>
    {requests.incoming.length > 0 && <article className="panel">
      <div className="panel-title"><h3>Friend requests</h3><span className="panel-count">{requests.incoming.length}</span></div>
      <ul className="people-list">{requests.incoming.map((person) => <PersonRow key={person.id} person={person} onChange={() => undefined} extra={
        <span className="person-actions">
          <button type="button" className="button button-primary small" disabled={busy === person.id} onClick={async () => { if (await act(person)) { void refresh(); onAccepted(); } }}><Check aria-hidden="true" /> Accept</button>
          <button type="button" className="icon-button" aria-label={`Decline ${person.name}`} onClick={() => void decline(person)}><X aria-hidden="true" /></button>
        </span>} />)}</ul>
    </article>}
    {requests.outgoing.length > 0 && <article className="panel">
      <div className="panel-title"><h3>Requests you sent</h3><span className="panel-count">{requests.outgoing.length}</span></div>
      <ul className="people-list">{requests.outgoing.map((person) => <PersonRow key={person.id} person={person} onChange={() => void refresh()} />)}</ul>
    </article>}
  </>;
}

/** Someone's profile: name, picture, @username and bio; for friends (and you) streaks and this month. */
export function PersonScreen({ userId }: { userId: string }) {
  const { state, isDemo, browserClient } = useFitTrack();
  const [profile, setProfile] = useState<PersonProfile | null | undefined>(undefined);
  const { act, busy } = useFriendAction();
  const target = userId === "me" ? state.profile.id : userId;

  useEffect(() => {
    if (isDemo || !browserClient) return;
    let live = true;
    loadPersonProfile(browserClient, target).then((found) => { if (live) setProfile(found); }).catch(() => { if (live) setProfile(null); });
    return () => { live = false; };
  }, [isDemo, browserClient, target]);

  if (isDemo || !browserClient) return <section className="person-page"><EmptyState mood="chat-hello" title="Sign in to see profiles" text="Profiles live in your account." action={{ label: "Sign in", href: "/settings?section=account" }} /></section>;
  if (profile === undefined) return <section className="person-page"><p className="card-note" role="status">Loading…</p></section>;
  if (profile === null) return <section className="person-page"><EmptyState mood="grumpy" title="Profile not available" text="This person can’t be found right now." action={{ label: "Back to Friends", href: "/friends" }} /></section>;

  const mine = profile.relation === "self";
  const { label, action } = relationAction(profile.relation);
  return (
    <section className="person-page">
      {/* The top bar already has the back button (to Together), so no second "← Back" here (2026-11-25). */}
      <article className="panel person-card">
        <Avatar value={profile.avatar} name={profile.name} size={88} />
        <h2>{profile.name}</h2>
        {profile.username && <p className="person-handle">@{profile.username}</p>}
        {profile.bio && <p className="person-bio">{profile.bio}</p>}
        <p className="person-meta">{profile.friends} {profile.friends === 1 ? "friend" : "friends"}{!mine && profile.mutual ? ` · ${profile.mutual} mutual` : ""}</p>
        <div className="person-actions">
          {mine ? <Link href="/settings?section=public" className="button button-subtle small">Edit profile</Link>
            : action === "none" ? <span className="person-state"><Check aria-hidden="true" /> {label}</span>
            : <button type="button" className={`button small ${action === "cancel" ? "button-subtle" : "button-primary"}`} disabled={busy === profile.id}
              onClick={async () => { const next = await act(profile); if (next) setProfile({ ...profile, relation: next }); }}>{action === "add" && <UserPlus aria-hidden="true" />}{label}</button>}
          {profile.relation === "friend" && <MessageButton userId={profile.id} />}
        </div>
      </article>

      {profile.stats ? <div className="person-stats">
        <div><strong><Flame aria-hidden="true" /> {profile.stats.streak}</strong><small>day streak</small></div>
        <div><strong>{profile.stats.month}</strong><small>workouts this month</small></div>
        <div><strong>{profile.stats.week}/{profile.stats.weekGoal}</strong><small>this week</small></div>
      </div> : !mine && profile.relation !== "friend" && <p className="card-note person-locked">Become friends to see {profile.name.split(" ")[0]}’s streak and workouts.</p>}
    </section>
  );
}

/** Settings: @username and bio. People can no longer be searched (2026-12-22); anyone still findable from before gets the switch to turn it off. */
export function PublicProfileCard() {
  const { state, getState, updateState, isDemo, browserClient, setNotice } = useFitTrack();
  const profile = state.profile;
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile.username ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [taken, setTaken] = useState(false);
  const [busy, setBusy] = useState(false);

  // Is the typed username free? (checked after a short pause)
  useEffect(() => {
    const name = normalizeUsername(username);
    if (!browserClient || !editing || !name || usernameProblem(name) || name === profile.username) { const timer = window.setTimeout(() => setTaken(false), 0); return () => window.clearTimeout(timer); }
    const timer = window.setTimeout(() => void usernameAvailable(browserClient, name).then((free) => setTaken(!free)).catch(() => undefined), 350);
    return () => window.clearTimeout(timer);
  }, [username, browserClient, editing, profile.username]);

  if (isDemo || !browserClient) return null;

  async function save(next: { username: string; bio: string; findable: boolean }) {
    if (!browserClient || busy) return;
    setBusy(true);
    try {
      const saved = await setPublicProfile(browserClient, next);
      const current = getState();
      updateState({ ...current, profile: { ...current.profile, ...(saved.username ? { username: saved.username } : { username: undefined }), bio: saved.bio, findable: saved.findable } });
      setNotice("Profile saved.");
      setEditing(false);
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : "That didn’t save."); }
    finally { setBusy(false); }
  }

  const problem = usernameProblem(username) ?? (taken ? "That username is taken." : null);
  return (
    <article className="panel public-profile">
      <div className="panel-title"><h3>Your profile</h3><Link href={`/people/${profile.id}`} className="text-button">View</Link></div>
      {editing ? <form className="public-profile-form" onSubmit={(event) => { event.preventDefault(); if (!problem) void save({ username, bio, findable: profile.findable === true }); }}>
        <label className="field-label">Username
          <span className="username-input"><span aria-hidden="true">@</span><input type="text" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={21} value={username} placeholder={suggestUsername(profile.displayName) || "yourname"} onChange={(event) => setUsername(normalizeUsername(event.target.value))} /></span>
          {problem ? <small className="form-error">{problem}</small> : <small className="field-hint">Friends see it on your profile. Letters, numbers, dots and underscores.</small>}
        </label>
        <label className="field-label">Bio <small className="field-hint">{bio.trim().length}/{BIO_LIMIT}</small>
          <textarea rows={2} maxLength={BIO_LIMIT} value={bio} placeholder="e.g. Lifting 3× a week, training for my first 5k" onChange={(event) => setBio(event.target.value)} />
        </label>
        <div className="account-card-actions">
          <button className="button button-primary small" disabled={busy || Boolean(problem)}>{busy ? "Saving…" : "Save"}</button>
          <button type="button" className="text-button" onClick={() => { setEditing(false); setUsername(profile.username ?? ""); setBio(profile.bio ?? ""); }}>Cancel</button>
        </div>
      </form> : <button type="button" className="public-profile-view" onClick={() => { setUsername(profile.username ?? suggestUsername(profile.displayName)); setBio(profile.bio ?? ""); setEditing(true); }}>
        <strong>{profile.username ? `@${profile.username}` : "Choose a @username"}</strong>
        <span>{profile.bio || "Add a short bio"}</span>
        <small>Edit</small>
      </button>}

      {profile.findable === true && <div className="settings-toggle-row">
        <span><strong>Let people find me</strong><small>Search is gone from the app. Turn this off to hide your name everywhere.</small></span>
        <button type="button" role="switch" aria-checked={true} aria-label="Let people find me" className="toggle on" disabled={busy}
          onClick={() => void save({ username: profile.username ?? "", bio: profile.bio ?? "", findable: false })}><span /></button>
      </div>}
    </article>
  );
}
