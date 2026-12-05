import { LoginForm } from "./LoginForm";
import "@/components/atlas/atlas.css";

// Sign-in: one flat frame with a sentence you finish with your email.
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="gate">
      <div className="gate-frame">
        <div className="gate-eyebrow">The Onuegbu family archive</div>
        <LoginForm expired={!!error} />
        <div className="gate-mark left">Onuegbu</div>
        <div className="gate-mark right">Lineage</div>
      </div>
    </main>
  );
}
