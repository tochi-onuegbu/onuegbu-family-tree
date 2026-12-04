import { UliMotif } from "@/components/Uli";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <section className="hero" style={{ minHeight: "70vh" }}>
      <UliMotif className="hero-motif" />
      <div className="wrap" style={{ maxWidth: 520 }}>
        <div className="eyebrow">Onuegbu Family House</div>
        <h1>Nnọọ.</h1>
        <p className="lead">This house is for family. Sign in with the email you were invited with, and we&apos;ll send you a link. No password needed.</p>
        <div className="panel" style={{ color: "var(--ink)", marginTop: 24 }}>
          {error && <div className="notice err" style={{ marginBottom: 12 }}>That link has expired or was already used. Please ask for a new one.</div>}
          <LoginForm />
        </div>
      </div>
    </section>
  );
}
