"use client";

import { useRef } from "react";
import { signOut } from "@/app/login/actions";

// Sign out asks first, in a small card that matches the site.
export function SignOutButton() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()}>Sign out</button>
      <dialog
        ref={ref}
        className="confirm"
        aria-labelledby="confirm-title"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
      >
        <div className="confirm-card">
          <h2 id="confirm-title" className="confirm-title">
            Leaving <i>so soon?</i>
          </h2>
          <p className="confirm-text">You&apos;ll need a new email link to sign back in on this device.</p>
          <form action={signOut} className="confirm-actions">
            <button type="button" className="confirm-stay" onClick={() => ref.current?.close()} autoFocus>
              Stay
            </button>
            <button type="submit" className="confirm-go">Sign out</button>
          </form>
        </div>
      </dialog>
    </>
  );
}
