import Link from "next/link";
import { SignOutButton } from "./SignOutButton";

// The one menu for the new design: Lineage (home), Photos, Members (admins), and sign in/out.
export function V2Nav({ active, signedIn, admin }: { active?: "lineage" | "photos" | "signin" | "members"; signedIn: boolean; admin?: boolean }) {
  const cls = (k: string) => (active === k ? "on" : undefined);
  return (
    <nav className="atlas-nav" aria-label="Main">
      <Link href="/" className={cls("lineage")}>Lineage</Link>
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
