import { APP_VERSION, legalReady, OWNER } from "@/lib/app-info";

const owner = OWNER.name || "[owner’s legal name]";
const country = OWNER.country || "[country]";
const email = OWNER.email || "[contact email]";

/** Before the owner's details are in, the live site never shows the drafts. */
function Draftable({ children }: { children: React.ReactNode }) {
  if (legalReady) return children;
  if (process.env.NODE_ENV === "production") return <p>This page is being prepared. Until it is ready, RozFit is a private test version.</p>;
  return <><p className="legal-draft"><strong>Draft, only visible in development.</strong> The parts in [brackets] and a lawyer’s check are still missing.</p>{children}</>;
}

export function PrivacyText() {
  return (
    <Draftable>
      <p>RozFit is run by {owner}, {country}. Questions about your data: {email}.</p>
      <h2>What RozFit keeps</h2>
      <ul>
        <li><strong>Without an account:</strong> your answers, plan and workouts stay on your device.</li>
        <li><strong>With an account:</strong> your email, name, date of birth, sex and your “why” if you gave them, height, weight, goals, plan, workouts, check-ins (including soreness and pain), water, yoga, routines, and anything you send to friends, with photos you add.</li>
        <li><strong>Reminders:</strong> if you turn them on, an address for this device so messages can reach it.</li>
        <li><strong>If the app breaks:</strong> a short error report, with or without an account. It has the page, the kind of error, where in RozFit’s code it happened, the app version, your phone and browser type, and the time. It never has your name, email, weight, workouts, notes, chats or health answers.</li>
      </ul>
      <p>Some of this is about your health. It is used to build and adjust your plan and to show your progress. RozFit has no adverts and does not sell your data.</p>
      <p>If you tell RozFit that you are pregnant or have a health condition, that answer stays on your phone. It is not sent to us, your trainer or Rozi AI, and a new phone won’t remember it. Your saved workouts can show that a plan was easier, but not why. While such an answer or the gentle plan is on, Rozi answers questions about training on your phone, not with Rozi AI.</p>
      <h2>Who can see it</h2>
      <ul>
        <li><strong>You.</strong> Your date of birth is not shown to other users.</li>
        <li><strong>Friends and buddies</strong> see what you share with them, such as chats and shared plans.</li>
        <li><strong>Your trainer</strong>, only if you link one, and only what you choose to share.</li>
        <li><strong>The people who run RozFit</strong> can reach the database to keep it working. Chats between users are protected in transit and on the server, but they are not end-to-end encrypted.</li>
      </ul>
      <h2>Services RozFit uses</h2>
      <ul>
        <li><strong>Supabase</strong> stores accounts and data (Mumbai, India).</li>
        <li><strong>Vercel</strong> runs the website.</li>
        <li><strong>Groq and Google Gemini</strong> answer Rozi AI questions, only if you are 18 or older and switch it on. They get your question and the training details needed, such as sets, age, height and weight, never your name, email or phone number. They may keep questions for a while.</li>
        <li><strong>Apple, Google or your browser’s maker</strong> deliver notifications, if you turn them on.</li>
        <li><strong>YouTube</strong> opens only when you tap a video link that goes there.</li>
      </ul>
      <h2>How long, and your choices</h2>
      <ul>
        <li>Error reports are deleted after 30 days. They are not linked to you, so they can’t be looked up or removed for one person.</li>
        <li>Saved chats with Rozi AI are removed after 180 days. You can delete them sooner.</li>
        <li>Download your data or delete your history in Settings, Your data.</li>
        <li>Delete your account in Settings, Account, or at <a href="/delete-account">the delete-account page</a>. Your data and pictures are deleted with it.</li>
        <li>If someone reports a message, post or comment, a copy of it is kept so it can be checked, even if its writer deletes their account. If you report a Rozi answer, your question, the answer and any note you add are kept until you delete your account.</li>
        <li>You may have more rights where you live, such as asking for a copy or a correction, or complaining to a data protection authority.</li>
      </ul>
      <h2>Age</h2>
      <p>RozFit is for people aged 13 and over. Rozi AI and being found by others are for adults.</p>
    </Draftable>
  );
}

export function TermsText() {
  return (
    <Draftable>
      <p>These terms are between you and {owner}, {country}. By using RozFit you agree to them.</p>
      <h2>Using RozFit</h2>
      <ul>
        <li>You must be 13 or older. If you are under 18, ask a parent or guardian first.</li>
        <li>Give true answers. Your plan is built from them.</li>
        <li>Keep your email account safe: the sign-in code goes there.</li>
      </ul>
      <h2>Your health comes first</h2>
      <p>RozFit gives general fitness information. It is not medical advice. Read the Health and safety note, and stop if something hurts.</p>
      <h2>Friends and chats</h2>
      <p>What you send stays yours. Be kind: no harassment, hate, sexual content, dangerous advice or other people’s private details. Content or accounts that break this can be removed.</p>
      <h2>Rozi AI</h2>
      <p>AI answers can be wrong. Rozi changes nothing without your OK. Check anything important.</p>
      <h2>Changes and ending</h2>
      <p>RozFit is still growing: features can change or stop. You can delete your account at any time. If these terms change in an important way, the app will tell you.</p>
      <h2>Responsibility and law</h2>
      <p>[Liability, governing law and disputes: to be written by a lawyer for {country}.]</p>
      <p>Contact: {email}</p>
    </Draftable>
  );
}

export function HealthText() {
  return <>
    <p>RozFit gives general fitness information. It is not a medical service and does not diagnose or treat anything.</p>
    <ul>
      <li>Talk to a doctor before you start if you are pregnant, have a heart condition, an injury or another health problem, or have not exercised for a long time.</li>
      <li>Stop if you feel pain, dizziness, chest pressure or trouble breathing. In an emergency, call your local emergency number.</li>
      <li>Ticking pain in a check-in always switches the day to gentle recovery. This cannot be turned off.</li>
      <li>Recovery, BMI and water numbers are guides from what you enter, not measurements.</li>
      <li>If food or weight worries you, talk to a health professional. You deserve support.</li>
    </ul>
  </>;
}

export function AboutText() {
  return <>
    <p>RozFit helps you move a little every day: a plan for your level and equipment, pictures and videos for the moves, yoga, recovery, friends, and Rozi to cheer you on.</p>
    <p>Workouts are built by fixed, written rules from your answers and what you log. Rozi AI is optional and only answers questions.</p>
    <p>Version {APP_VERSION}</p>
  </>;
}

export function ContactText() {
  return OWNER.email
    ? <p>Ideas, problems or questions? Write to <a href={`mailto:${OWNER.email}`}>{OWNER.email}</a>. Please don’t send medical details.</p>
    : <p>A contact address is being set up. Until then, tell the person who invited you to RozFit.</p>;
}
