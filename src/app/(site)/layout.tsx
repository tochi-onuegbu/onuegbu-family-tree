import Link from "next/link";
import { UliBand } from "@/components/Uli";
import { getViewer, isPublicPreview } from "@/lib/store";
import { signOut } from "@/app/login/actions";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const open = !viewer && (await isPublicPreview());
  return (
    <div className="classic">
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand">Onuegbu <span>Family House</span></Link>
            {(viewer || open) && (
            <nav className="nav" aria-label="Exhibit rooms">
              <Link href="/">Family</Link>
              <Link href="/timeline">Timeline</Link>
              <Link href="/photos">Photos</Link>
              {open && <Link href="/login">Sign in</Link>}
              {viewer && (
                <form action={signOut} style={{ display: "inline" }}>
                  <button className="linklike" title={viewer.email}>Sign out</button>
                </form>
              )}
            </nav>
            )}
          </div>
        </header>
        <UliBand />
        <main>{children}</main>
        <UliBand />
        <footer className="site-footer">
          <div className="wrap">
            <p>Private to the Onuegbu family. Please do not share pictures or details outside the family without asking.</p>
            <p>Igbo terms and motifs here are placeholders until the family confirms them.</p>
          </div>
        </footer>
    </div>
  );
}
