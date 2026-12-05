"use client";

import { useActionState } from "react";
import { sendMagicLink } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, {});
  if (state.sent) {
    return (
      <p className="gate-sent" role="status">
        Your ticket is on its way. Check <b>{state.sent}</b> and open the link on this device.
      </p>
    );
  }
  return (
    <>
      <form action={action} className="gate-form">
        <label htmlFor="gate-email">Your email</label>
        <input
          id="gate-email"
          type="text"
          inputMode="email"
          autoComplete="email"
          name="email"
          required
          placeholder="you@email.com"
        />
        <button disabled={pending}>
          {pending ? "Sending…" : "Email me my ticket →"}
        </button>
      </form>
      {state.error && <p className="gate-error" role="alert">{state.error}</p>}
    </>
  );
}
