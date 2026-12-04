import { Arrival } from "@/components/arrival/Arrival";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <Arrival>
      <div className="panel" style={{ color: "var(--ink)" }}>
        <h2 style={{ fontSize: "1.6rem" }}>Come inside</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          This house is for family. Sign in with the email you were invited with and we&apos;ll send you a link.
        </p>
        {error && (
          <div className="notice err" style={{ marginBottom: 12 }}>
            That link has expired or was already used. Please ask for a new one.
          </div>
        )}
        <LoginForm />
      </div>
    </Arrival>
  );
}
