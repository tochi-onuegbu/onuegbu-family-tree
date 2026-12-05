"use client";

import Link from "next/link";
import { SignOutButton } from "./SignOutButton";

// The one menu for the new design: Lineage (home), Photos, Members (admins), and sign in/out.
export function V2Nav({ active, signedIn, admin, onLineage }: { active?: "lineage" | "photos" | "signin" | "members"; signedIn: boolean; admin?: boolean; onLineage?: () => void }) {
  const cls = (k: string) => (active === k ? "on" : undefined);
  return (
    <nav className="atlas-nav" aria-label="Main">
      {/* Lineage always shows the whole family, not your own frame. */}
      <Link
        href="/?view=family"
        className={cls("lineage")}
        onClick={(e) => {
          if (onLineage) {
            e.preventDefault();
            onLineage();
          }
        }}
      >
        Lineage
      </Link>
      <Link href="/photos" className={cls("photos")}>Photos</Link>
      {admin && <Link href="/members" className={cls("members")}>Members</Link>}
      {signedIn ? (
        <SignOutButton />
      ) : (
        <Link href="/login" className={cls("signin")}>Sign in</Link>
      )}
    </nav>
  );
}
