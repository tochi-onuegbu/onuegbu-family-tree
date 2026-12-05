"use client";

import { Fragment, useActionState, useRef, useState } from "react";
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

const LEN = 6;

function CodeForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(verifyCode, {});
  const [digits, setDigits] = useState<string[]>(() => Array(LEN).fill(""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const code = digits.join("");

  // Put digits in from box i onward (typing one, or pasting the whole code).
  const fill = (i: number, raw: string) => {
    const got = raw.replace(/\D/g, "").slice(0, LEN - i).split("");
    if (!got.length) return;
    const next = [...digits];
    got.forEach((d, k) => (next[i + k] = d));
    setDigits(next);
    const to = Math.min(i + got.length, LEN - 1);
    boxes.current[to]?.focus();
    if (next.every(Boolean)) setTimeout(() => form.current?.requestSubmit(), 60);
  };

  return (
    <form ref={form} action={action} className="gate-body">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="code" value={code} />
      <p className="gate-line gate-line-code">
        <label htmlFor="gate-d0">Check your email.</label>
        <br />
        <i>Enter your code.</i>
      </p>
      <div className="gate-otp" role="group" aria-label="Six-digit code">
        {digits.map((d, i) => (
          <Fragment key={i}>
            {i === LEN / 2 && <span className="gate-otp-dash" aria-hidden="true">–</span>}
            <input
              id={`gate-d${i}`}
              ref={(el) => { boxes.current[i] = el; }}
              className="gate-otp-box"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Digit ${i + 1}`}
              maxLength={i === 0 ? LEN : 1}
              autoFocus={i === 0}
              value={d}
              disabled={pending}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) { const n = [...digits]; n[i] = ""; setDigits(n); return; }
                fill(i, v.length > 1 && d ? v.replace(d, "") || v : v);
              }}
              onPaste={(e) => { e.preventDefault(); fill(i, e.clipboardData.getData("text")); }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !d && i > 0) {
                  e.preventDefault();
                  const n = [...digits]; n[i - 1] = ""; setDigits(n);
                  boxes.current[i - 1]?.focus();
                } else if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
                else if (e.key === "ArrowRight" && i < LEN - 1) boxes.current[i + 1]?.focus();
              }}
            />
          </Fragment>
        ))}
      </div>
      <div className="gate-act stack">
        <div className="gate-act-left">
          <button className="gate-go" disabled={pending || code.length < LEN}>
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
