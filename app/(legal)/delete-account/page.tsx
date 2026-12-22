import type { Metadata } from "next";
import { DeleteAccountForm } from "@/components/app/delete-account-form";
import { OWNER } from "@/lib/app-info";

export const metadata: Metadata = { title: "Delete your account · RozFit" };

/** Google Play's account-deletion link: works in any browser, without the app or finishing setup. */
export default function Page() {
  return (
    <main className="legal-page legal-text">
      <h1>Delete your RozFit account</h1>
      <p>You can do it here, without opening the app{OWNER.name ? `. RozFit is run by ${OWNER.name}` : ""}.</p>
      <h2>What is deleted</h2>
      <p>Your account and everything in it: profile, workouts, check-ins, body weight, routines, yoga, friends, chats, old posts, Rozi chats and your pictures. It happens right away and can’t be undone.</p>
      <h2>What is kept</h2>
      <p>If someone reported a message, post or comment of yours, the copy in that report is kept so it can be checked. If you used Rozi AI, the AI provider may keep past questions for a while. They were sent without your name or email.</p>
      <p>Want a copy of your data first? In the app: Settings, Your data.</p>
      <h2>Delete it now</h2>
      <DeleteAccountForm />
      {OWNER.email && <p>Can’t get into your email? Write to {OWNER.email}.</p>}
    </main>
  );
}
