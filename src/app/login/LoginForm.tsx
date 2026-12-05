"use client";

import { useActionState } from "react";
import { sendMagicLink } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, {});
  if (state.sent) {
    return (
      <p className="v2-sent" role="status">
        Check <b>{state.sent}</b> for your sign-in link. It opens the family lineage on this device.
      </p>
    );
  }
  return (
    <form action={action} className="v2-form">
      <label>
        <span>Your email</span>
        <input type="text" inputMode="email" autoComplete="email" name="email" required placeholder="you@example.com" />
      </label>
      <button className="pill dark" disabled={pending}>
        {pending ? "Sending..." : "Email me a sign-in link →"}
      </button>
      {state.error && <p className="v2-error" role="alert">{state.error}</p>}
    </form>
  );
}
