import { LoginForm } from "./LoginForm";
import "@/components/atlas/atlas.css";

// The door to the family archive: one rich frame, a greeting, an email box.
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="gate">
      <div className="gate-frame">
        <div className="gate-eyebrow">The Onuegbu family archive</div>
        <h1 className="gate-hello">Nnọọ</h1>
        <p className="gate-sub">Welcome home. Sign in and we&apos;ll take you to your place in the family.</p>
        {error && <p className="gate-error">That link has expired or was already used. Ask for a new one below.</p>}
        <LoginForm />
        <p className="gate-note">Private to the family. No password needed.</p>
        <div className="gate-mark left">Onuegbu</div>
        <div className="gate-mark right">Lineage</div>
      </div>
    </div>
  );
}
