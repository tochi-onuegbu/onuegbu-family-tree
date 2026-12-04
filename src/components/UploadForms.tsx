"use client";

import { useActionState, useRef, useEffect } from "react";
import { uploadPhoto, uploadPortrait, type UploadState } from "@/app/actions";

function Notice({ state }: { state: UploadState }) {
  if (state.ok) return <div className="notice ok" role="status">{state.ok}</div>;
  if (state.error) return <div className="notice err" role="alert">{state.error}</div>;
  return null;
}

export function PortraitForm({ personId, firstName }: { personId: string; firstName: string }) {
  const [state, action, pending] = useActionState(uploadPortrait, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="form">
      <input type="hidden" name="personId" value={personId} />
      <label>
        Set {firstName}&apos;s profile picture
        <input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/gif" required />
      </label>
      <button className="btn" disabled={pending}>{pending ? "Uploading..." : "Save picture"}</button>
      <Notice state={state} />
    </form>
  );
}

export function PhotoForm({
  people,
  defaultTagged = [],
}: {
  people: { id: string; name: string }[];
  defaultTagged?: string[];
}) {
  const [state, action, pending] = useActionState(uploadPhoto, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="form">
      <label>
        Photos (you can pick several)
        <input type="file" name="files" accept="image/jpeg,image/png,image/webp,image/gif" multiple required />
      </label>
      <label>
        Caption
        <input type="text" name="caption" placeholder="Christmas in the village" maxLength={500} />
      </label>
      <label>
        Year (roughly is fine)
        <input type="number" name="year" min={1850} max={2100} placeholder="1998" />
      </label>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontSize: "0.88rem", color: "var(--muted)", marginBottom: 6 }}>Who is in it?</legend>
        <div className="checks">
          {people.map((p) => (
            <label key={p.id}>
              <input type="checkbox" name="personIds" value={p.id} defaultChecked={defaultTagged.includes(p.id)} />
              {p.name}
            </label>
          ))}
        </div>
      </fieldset>
      <button className="btn" disabled={pending}>{pending ? "Uploading..." : "Add to the exhibit"}</button>
      <Notice state={state} />
    </form>
  );
}
