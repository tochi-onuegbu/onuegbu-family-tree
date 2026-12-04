import type { Metadata } from "next";
import Link from "next/link";
import { UliBand } from "@/components/Uli";
import { getViewer, isPublicPreview } from "@/lib/store";
import { signOut } from "./login/actions";
import "./globals.css";

export const metadata: Metadata = {
  title: "Onuegbu Family House",
  description: "A private exhibit of the Onuegbu family and Mum's family: people, photos, stories and history.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const open = !viewer && (await isPublicPreview());
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand">Onuegbu <span>Family House</span></Link>
            {(viewer || open) && (
            <nav className="nav" aria-label="Exhibit rooms">
              <Link href="/#tree">Family tree</Link>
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
      </body>
    </html>
  );
}
