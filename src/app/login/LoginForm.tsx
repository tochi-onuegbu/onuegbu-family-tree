"use client";

import { useActionState, useState } from "react";
import { sendMagicLink, verifyCode } from "./actions";

export function LoginForm({ expired }: { expired?: boolean }) {
  const [state, action, pending] = useActionState(sendMagicLink, {});
  const [email, setEmail] = useState("");
  if (state.sent) return <CodeForm email={state.sent} />;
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </p>
      <div className="gate-act">
       <div className="gate-act-left">
        <button className="gate-go" disabled={pending}>
          {pending ? "Sending your code…" : "Send my code"}
          <span className="gate-go-dot" aria-hidden="true">{pending ? <span className="gate-spin" /> : "→"}</span>
        </button>
       </div>
       <p className="gate-hint">
         To access the family lineage site, enter the email you were invited with and we&apos;ll send you a one-time sign-in code.
       </p>
      </div>
      {expired && !state.error && <p className="gate-error">That sign-in link has expired or was already used. Enter your email to get a code.</p>}
      {state.error && <p className="gate-error" role="alert">{state.error}</p>}

    </form>
  );
}

function CodeForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(verifyCode, {});
  const [code, setCode] = useState("");
  return (
    <form action={action} className="gate-body">
      <input type="hidden" name="email" value={email} />
      <p className="gate-line">
        <label htmlFor="gate-code">Check your email. My code is</label>
        <br />
        <input
          id="gate-code"
          className="gate-input gate-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={12}
          required
          autoFocus
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))}
        />
      </p>
      <div className="gate-act">
        <div className="gate-act-left">
          <button className="gate-go" disabled={pending}>
            {pending ? "Signing you in…" : "Sign in"}
            <span className="gate-go-dot" aria-hidden="true">{pending ? <span className="gate-spin" /> : "→"}</span>
          </button>
        </div>
        <p className="gate-hint">
          We sent a code to <b>{email}</b>. Type it here on any device. <a href="/login">Use a different email</a>
        </p>
      </div>
      {state.error && <p className="gate-error" role="alert">{state.error}</p>}
    </form>
  );
}
