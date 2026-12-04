"use client";

import { useActionState } from "react";
import { sendMagicLink } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, {});
  if (state.sent) {
    return (
      <div className="notice ok" role="status">
        Check {state.sent} for a sign-in link. It opens the family house on this device.
      </div>
    );
  }
  return (
    <form action={action} className="form">
      <label>
        Your email
        <input type="text" inputMode="email" autoComplete="email" name="email" required placeholder="you@example.com" />
      </label>
      <button className="btn" disabled={pending}>{pending ? "Sending..." : "Email me a sign-in link"}</button>
      {state.error && <div className="notice err" role="alert">{state.error}</div>}
    </form>
  );
}
