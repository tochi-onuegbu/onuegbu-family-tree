"use client";

import { useActionState } from "react";
import { sendMagicLink } from "./actions";

export function LoginForm({ expired }: { expired?: boolean }) {
  const [state, action, pending] = useActionState(sendMagicLink, {});
  if (state.sent) {
    return (
      <div className="gate-body" role="status">
        <p className="gate-line">
          Check your email.
          <br />
          <i>We&apos;re waiting for you.</i>
        </p>
        <p className="gate-hint">
          We sent a link to <b>{state.sent}</b>. Open it on this device and it takes you straight to your own frame.
        </p>
      </div>
    );
  }
  return (
    <form action={action} className="gate-body">
      <p className="gate-line">
        <label htmlFor="gate-email">Nnọọ. My email is</label>
        <br />
        <input
          id="gate-email"
          className="gate-input"
          type="text"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          name="email"
          required
          autoFocus
          placeholder="you@email.com"
        />
        <br />
        <i>take me home.</i>
      </p>
      {expired && !state.error && <p className="gate-error">That link has expired or was already used. Ask for a new one.</p>}
      {state.error && <p className="gate-error" role="alert">{state.error}</p>}
      <p className="gate-hint">
        This archive is private to the family, so we sign you in by email instead of a password. Use the email you were
        invited with and we&apos;ll send you a one-time link that opens on your own frame.
      </p>
      <button className="gate-go" disabled={pending}>
        <span className="gate-go-dot" aria-hidden="true">→</span>
        <span>{pending ? "Sending…" : <>Send my <b>link</b></>}</span>
      </button>
    </form>
  );
}
