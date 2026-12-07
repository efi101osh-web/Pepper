"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

/**
 * Starts its contents afresh whenever the owner leaves the page and comes back.
 * Next keeps the last few pages alive in the background, so without this an old
 * "Saved" message or an unsaved change would still be showing.
 */
export function FreshOnReturn({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);
  useEffect(() => () => setVisit((count) => count + 1), []);
  return <Fragment key={visit}>{children}</Fragment>;
}
