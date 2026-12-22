"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { useChats } from "@/components/screens/chats-screen";

const TABS = [
  { href: "/friends", label: "Friends" },
  { href: "/chats", label: "Chats" },
] as const;

/** Friends and Chats side by side, with unread chats on the Chats tab. Guests see one sign-in page, so no tabs. */
export function TogetherTabs() {
  const pathname = usePathname();
  const { unread } = useChats();
  const { isDemo } = useFitTrack();
  if (isDemo) return null;
  return (
    <nav className="segmented together-tabs" aria-label="Together">
      {TABS.map((tab) => {
        const on = pathname === tab.href;
        return (
          <Link key={tab.href} href={tab.href} className={on ? "selected" : ""} aria-current={on ? "page" : undefined}
            aria-label={tab.href === "/chats" && unread ? `Chats, ${unread} unread` : tab.label}>
            {tab.label}{tab.href === "/chats" && unread > 0 && <span className="tab-count">{unread > 9 ? "9+" : unread}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
