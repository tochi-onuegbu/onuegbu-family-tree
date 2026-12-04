import type { Metadata } from "next";
import Link from "next/link";
import { UliBand } from "@/components/Uli";
import "./globals.css";

export const metadata: Metadata = {
  title: "Onuegbu Family House",
  description: "A private exhibit of the Onuegbu family and Mum's family: people, photos, stories and history.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand">Onuegbu <span>Family House</span></Link>
            <nav className="nav" aria-label="Exhibit rooms">
              <Link href="/#tree">Family tree</Link>
              <Link href="/timeline">Timeline</Link>
              <Link href="/photos">Photos</Link>
            </nav>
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
