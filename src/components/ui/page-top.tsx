import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";

/** A quiet page header: round back button and a centred title. The app's top bar hides while it is on screen (CSS .page-top). */
export function PageTop({ back, title, sub, close = false, action, className = "" }: { back: string; title: string; sub?: string; close?: boolean; action?: React.ReactNode; className?: string }) {
  return (
    <header className={`page-top ${className}`}>
      <Link href={back} className="icon-button" aria-label={close ? "Close" : "Back"}>{close ? <X aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}</Link>
      <div><h1>{title}</h1>{sub && <small>{sub}</small>}</div>
      {action}
    </header>
  );
}
