import type { Metadata } from "next";
import { TermsText } from "@/components/app/legal-text";

export const metadata: Metadata = { title: "Terms of use · RozFit", robots: { index: false } };

/** Opens without signing in or finishing setup. */
export default function Page() {
  return <main className="legal-page legal-text"><h1>Terms of use</h1><TermsText /></main>;
}
