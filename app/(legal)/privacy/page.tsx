import type { Metadata } from "next";
import { PrivacyText } from "@/components/app/legal-text";

export const metadata: Metadata = { title: "Privacy policy · RozFit", robots: { index: false } };

/** Opens without signing in or finishing setup. */
export default function Page() {
  return <main className="legal-page legal-text"><h1>Privacy policy</h1><PrivacyText /></main>;
}
