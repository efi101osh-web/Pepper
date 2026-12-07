"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { repeatTarget } from "@/lib/repeat-target";

/**
 * A link that still works when the visitor is already at its address: it goes
 * back to the section, or to the top of the page. Next's Link does not scroll
 * when the address stays the same.
 */
export function SiteLink(props: Omit<ComponentProps<typeof Link>, "onClick">) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Leave "open in a new tab" and similar to the browser.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const section = repeatTarget(event.currentTarget.href, window.location.href);
    if (section === null) return;
    event.preventDefault();
    if (section === "") window.scrollTo(0, 0);
    else document.getElementById(section)?.scrollIntoView();
  }

  return <Link {...props} onClick={handleClick} />;
}
