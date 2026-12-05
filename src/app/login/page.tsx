import { LoginForm } from "./LoginForm";
import "@/components/atlas/atlas.css";

// Sign-in: "Nnọọ, welcome home." on flat tomato, with a family-only
// admission ticket that holds the email box.
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="gate">
      <h1 className="gate-hello">
        Nnọọ,
        <br />
        <i>welcome</i>
        <br />
        home.
      </h1>
      <section className="ticket" aria-label="Sign in">
        <div className="ticket-kicker">Admit one · Family only</div>
        <h2 className="ticket-title">
          The Onuegbu
          <br />
          Family Archive
        </h2>
        <div className="ticket-tear" aria-hidden="true" />
        {error && <p className="gate-error">That link has expired or was already used. Ask for a new one below.</p>}
        <LoginForm />
        <div className="ticket-meta">
          <span>No password needed</span>
          <span>Nº 0001</span>
        </div>
      </section>
      <p className="gate-foot">We&apos;ll email you a link that opens on your own frame.</p>
    </main>
  );
}
