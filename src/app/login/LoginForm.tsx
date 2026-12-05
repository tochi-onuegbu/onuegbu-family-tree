"use client";

import { useActionState } from "react";
import { sendMagicLink } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, {});
  if (state.sent) {
    return (
      <p className="gate-sent" role="status">
        Check <b>{state.sent}</b> for your sign-in link. It opens the family lineage on this device.
      </p>
    );
  }
  return (
    <>
      <form action={action} className="gate-form">
        <input
          type="text"
          inputMode="email"
          autoComplete="email"
          name="email"
          required
          placeholder="Your email"
          aria-label="Your email"
        />
        <button className="pill dark" disabled={pending}>
          {pending ? "Sending…" : "Email me a link →"}
        </button>
      </form>
      {state.error && <p className="gate-error" role="alert">{state.error}</p>}
    </>
  );
}
