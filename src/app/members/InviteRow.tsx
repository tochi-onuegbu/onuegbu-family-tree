"use client";

import { useActionState } from "react";
import { saveInvite, type InviteState } from "./actions";

export function InviteRow({ personId, email, role }: { personId: string; email?: string; role?: string }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(saveInvite, {});
  return (
    <form action={action} className="m-form">
      <input type="hidden" name="personId" value={personId} />
      <input name="email" type="email" defaultValue={email} placeholder="their email" aria-label="Email" required />
      <select name="role" defaultValue={role ?? "contributor"} aria-label="Access">
        <option value="contributor">Family member</option>
        <option value="admin">Admin</option>
        <option value="viewer">View only</option>
      </select>
      <button className="pill dark" disabled={pending}>{pending ? "Saving…" : email ? "Update" : "Add"}</button>
      {state.error && <span className="m-msg err">{state.error}</span>}
      {state.ok && <span className="m-msg">{state.ok}</span>}
    </form>
  );
}
