"use client";

import { Fragment } from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { AccountActions } from "./account-cards";
import { BrandMark } from "./brand-mark";
import { Avatar } from "./avatar";
import { APP_VERSION } from "@/lib/app-info";

export interface MenuItem {
  group: string;
  id: string;
  label: string;
  icon: LucideIcon;
  /** Icon tile colour, like iOS Settings. */
  color: string;
  value?: string;
  /** Opens another page; otherwise the row opens `/settings?section=<id>` (or runs onClick). */
  href?: string;
  onClick?: () => void;
}

/** Settings as a grouped list, with your profile on top and the version at the bottom (approved preview 8). */
export function SettingsMenu({ items, name, avatar }: { items: MenuItem[]; name: string; avatar?: string }) {
  return <>
    <Link href="/profile" className="settings-me"><Avatar value={avatar} name={name} size={48} /><span><strong>{name}</strong><small>Your profile</small></span><ChevronRight aria-hidden="true" /></Link>
    {[...new Set(items.map((item) => item.group))].map((group) => (
      <Fragment key={group}>
        <h2 className="sheet-group">{group}</h2>
        <ul className="sheet-list">{items.filter((item) => item.group === group).map((item) => {
          const inner = <><span className="menu-icon" style={{ background: item.color }}><item.icon aria-hidden="true" /></span><span>{item.label}</span><small>{item.value}</small><ChevronRight aria-hidden="true" /></>;
          return <li key={item.id}>{item.onClick ? <button type="button" onClick={item.onClick}>{inner}</button> : <Link href={item.href ?? `/settings?section=${item.id}`}>{inner}</Link>}</li>;
        })}</ul>
      </Fragment>
    ))}
    <AccountActions />
    <footer className="settings-version"><BrandMark /><strong>RozFit</strong><span>Version {APP_VERSION}</span><span>Small steps, every day</span></footer>
  </>;
}
