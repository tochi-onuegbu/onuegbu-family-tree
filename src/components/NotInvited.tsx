import { signOut } from "@/app/(site)/login/actions";

export function NotInvited({ email }: { email: string }) {
  return (
    <section className="section">
      <div className="wrap" style={{ maxWidth: 560 }}>
        <h1>Almost in</h1>
        <p>
          You&apos;re signed in as <strong>{email}</strong>, but this email hasn&apos;t been invited to the family
          house yet. Ask Tochi or one of the siblings to add it, then sign in again.
        </p>
        <form action={signOut}>
          <button className="btn">Sign out</button>
        </form>
      </div>
    </section>
  );
}
