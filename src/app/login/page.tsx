import { getViewer } from "@/lib/store";
import { V2Nav } from "@/components/atlas/V2Nav";
import { Figure } from "@/components/atlas/Figure";
import { LoginForm } from "./LoginForm";
import "@/components/atlas/atlas.css";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const viewer = await getViewer();
  return (
    <div className="v2 v2-page signin">
      <V2Nav active="signin" signedIn={!!viewer} />
      <div className="signin-frame">
        <Figure archive label="Onuegbu Lineage" />
      </div>
      <div className="signin-body">
        <div className="eyebrow-t">Onuegbu Lineage</div>
        <h1 className="v2-title">
          Nnọọ. <i>Welcome home.</i>
        </h1>
        <p className="v2-lead">
          This is a private place for the family. Sign in with the email you were invited with and we&apos;ll send you a
          link. No password needed.
        </p>
        {error && <p className="v2-error">That link has expired or was already used. Please ask for a new one.</p>}
        <LoginForm />
      </div>
    </div>
  );
}
