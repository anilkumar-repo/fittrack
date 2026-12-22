"use client";

import { useEffect, useRef, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requestAccountDeletion } from "@/lib/account-deletion";
import { clearDemoState } from "@/lib/demo-data";
import { releasePush } from "@/lib/push-client";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { clearYogaDevice } from "@/lib/yoga";

/** Signs in for this page only: nothing is saved in the browser, so leaving halfway leaves nobody signed in. */
function pageOnlyClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }) : null;
}

/** The public delete-account page: email → code → type DELETE. Someone already signed in here goes straight to DELETE. */
export function DeleteAccountForm() {
  const client = useRef<SupabaseClient | null>(null);
  const [step, setStep] = useState<"loading" | "email" | "code" | "confirm" | "done" | "off">("loading");
  /** The app itself is signed in in this browser: its local copy goes too. Otherwise that copy is someone's guest data. */
  const [appAccount, setAppAccount] = useState<{ id: string } | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    void (async () => {
      const app = getSupabaseBrowserClient();
      const session = (await app?.auth.getSession())?.data.session;
      if (!live) return;
      client.current = session ? app : pageOnlyClient();
      if (session) { setAppAccount({ id: session.user.id }); setEmail(session.user.email ?? ""); }
      setStep(!client.current ? "off" : session ? "confirm" : "email");
    })();
    return () => { live = false; };
  }, []);

  async function run(work: () => Promise<string | null>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setError(await work().catch(() => "That didn’t work. Check your connection and try again.") ?? "");
    setBusy(false);
  }

  const sendCode = () => run(async () => {
    const { error: sendError } = await client.current!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } });
    // No account, or asked again too soon (which only happens to real accounts): same screen, so this page never tells who uses RozFit.
    if (sendError && sendError.status !== 429 && sendError.code !== "otp_disabled" && sendError.code !== "user_not_found") return "We couldn’t send the email. Try again later.";
    setStep("code");
    return null;
  });
  const checkCode = () => run(async () => {
    const { error: codeError } = await client.current!.auth.verifyOtp({ email: email.trim(), token: code, type: "email" });
    if (codeError) return "That code didn’t work or has expired.";
    setStep("confirm");
    return null;
  });
  const remove = () => run(async () => {
    const { data } = await client.current!.auth.getSession();
    const problem = await requestAccountDeletion(data.session?.access_token);
    if (problem) return problem;
    if (appAccount) {
      await releasePush(client.current!, appAccount.id).catch(() => undefined);
      await client.current!.auth.signOut({ scope: "local" }).catch(() => undefined);
      clearDemoState();
      clearYogaDevice(true);
    }
    setStep("done");
    return null;
  });

  if (step === "loading") return <p role="status">Loading…</p>;
  if (step === "off") return <p>Accounts aren’t set up on this copy of RozFit.</p>;
  if (step === "done") return <p role="status"><strong>Your account is deleted.</strong> Thank you for training with RozFit.</p>;
  const act = step === "email" ? sendCode : step === "code" ? checkCode : remove;
  return (
    <form className="sign-in-form" onSubmit={(event) => { event.preventDefault(); void act(); }}>
      {step === "email" && <label className="field-label">The email of your account<input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>}
      {step === "code" && <>
        <p role="status">If {email.trim()} has an account, a code is on its way. It can take a few minutes. Type the code here; don’t tap the link in the email.</p>
        <label className="field-label">Code from the email<input className="code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} placeholder="123456" /></label>
      </>}
      {step === "confirm" && <>
        <p>This deletes the account of <strong>{email.trim()}</strong> for good.</p>
        <label className="field-label">Type DELETE to confirm<input type="text" autoCapitalize="characters" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="DELETE" /></label>
      </>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className={`button full-width ${step === "confirm" ? "button-danger" : "button-primary"}`}
        disabled={busy || (step === "code" && code.length < 6) || (step === "confirm" && typed.trim().toUpperCase() !== "DELETE")}>
        {busy ? "One moment…" : step === "email" ? "Email me a code" : step === "code" ? "Continue" : "Delete my account"}
      </button>
      {step === "code" && <button type="button" className="text-button" onClick={() => { setStep("email"); setCode(""); setError(""); }}>Use a different email</button>}
    </form>
  );
}
