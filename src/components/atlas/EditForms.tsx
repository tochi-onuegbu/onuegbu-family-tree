"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { LifeEvent, NameType, PersonName } from "@/lib/types";
import {
  addPersonPhotos,
  deleteLifeEvent,
  deleteStory,
  removePersonPhoto,
  saveLifeEvent,
  saveStoryPhoto,
  saveProfile,
  saveStory,
  type EditState,
} from "@/app/profile/actions";

// Small inline forms for editing a person's page in place.

type Action = (s: EditState, f: FormData) => Promise<EditState>;

function useForm(action: Action, onDone?: () => void) {
  const [state, run, pending] = useActionState<EditState, FormData>(action, {});
  useEffect(() => {
    if (state.ok) onDone?.();
    // only when a save succeeds
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return { state, run, pending };
}

function Msg({ state }: { state: EditState }) {
  if (state.error) return <span className="e-msg err">{state.error}</span>;
  if (state.ok) return <span className="e-msg">{state.ok}</span>;
  return null;
}

// ---- "Edit your page": one form, one Save ---------------------------------
// The fields live in different parts of the page (picture and about at the
// top, names in chapter one) and all point at one form by id, saved from a
// bar pinned to the bottom of the screen.

export function ProfileSaveBar({ formId, personId, onClose }: { formId: string; personId: string; label?: string; onClose: () => void }) {
  const { state, run, pending } = useForm(saveProfile, onClose);
  // Count what has changed: every field that belongs to this form, grouped so
  // a name's three boxes count once.
  const [changed, setChanged] = useState<string[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const t = e.target as HTMLInputElement | null;
      if (!t || t.form?.id !== formId || !t.name) return;
      const key = t.name.startsWith("name.") ? t.name.split(".").slice(0, 2).join(".") : t.name;
      setChanged((c) => (c.includes(key) ? c : [...c, key]));
    };
    document.addEventListener("input", on, true);
    document.addEventListener("change", on, true);
    return () => {
      document.removeEventListener("input", on, true);
      document.removeEventListener("change", on, true);
    };
  }, [formId]);
  const n = changed.length;
  const words = ["nothing yet", "1 thing", "2 things", "3 things", "4 things", "5 things"];
  return (
    <>
      <form id={formId} action={run} encType="multipart/form-data">
        <input type="hidden" name="personId" value={personId} />
      </form>
      <div className="e-bar" role="region" aria-label="Save your changes">
        <span className="e-bar-label">
          {n === 0 ? <>Editing, <i>nothing changed yet</i></> : <>You changed <i>{words[n] ?? `${n} things`}</i></>}
        </span>
        <Msg state={state} />
        <button type="button" className="e-undo" onClick={onClose} disabled={pending}>{n ? "Undo all" : "Cancel"}</button>
        <button type="submit" form={formId} className="e-save" disabled={pending}>
          {pending ? "Saving…" : "Save"}
          <span aria-hidden="true">✓</span>
        </button>
      </div>
    </>
  );
}

export function PortraitField({ formId, children }: { formId: string; children: React.ReactNode }) {
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <label className="e-portrait">
      <span className="e-portrait-img">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="New profile picture" />
        ) : (
          children
        )}
      </span>
      <span className="pill light">{preview ? "Picture chosen ✓" : "Change profile picture"}</span>
      <input
        type="file"
        name="portrait"
        accept="image/jpeg,image/png,image/webp"
        form={formId}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          setPreview(f ? URL.createObjectURL(f) : null);
        }}
      />
    </label>
  );
}

export function BioField({ formId, bio }: { formId: string; bio?: string }) {
  return (
    <label className="e-field e-bio">
      <span>About</span>
      <textarea name="bio" form={formId} defaultValue={bio} rows={2} maxLength={500} placeholder="Where you live, what you do, what you love" />
    </label>
  );
}

const TYPES: [NameType, string][] = [
  ["native", "Igbo name"],
  ["christian", "English name"],
  ["nickname", "Known as"],
  ["title", "Title"],
  ["surname", "Family name"],
  ["birth_surname", "Family name at birth"],
  ["married_surname", "Married name"],
];

export function NamesField({ formId, names }: { formId: string; names: PersonName[] }) {
  const [rows, setRows] = useState(() => names.map((n) => ({ ...n, removed: false })));
  return (
    <div className="e-names">
      <input type="hidden" name="nameRows" value={rows.length} form={formId} />
      {rows.map((n, i) => (
        <div className={`e-name${n.removed ? " removed" : ""}`} key={i}>
          <input type="hidden" name={`name.${i}.id`} value={n.id ?? ""} form={formId} />
          <input type="hidden" name={`name.${i}.remove`} value={n.removed ? "1" : "0"} form={formId} />
          <select name={`name.${i}.type`} defaultValue={n.type} form={formId} aria-label="Kind of name" disabled={n.removed}>
            {TYPES.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <input name={`name.${i}.value`} defaultValue={n.value} placeholder="Name" form={formId} aria-label="Name" disabled={n.removed} />
          <input name={`name.${i}.meaning`} defaultValue={n.meaning} placeholder="What it means, who gave it" form={formId} aria-label="Meaning" disabled={n.removed} />
          <button
            type="button"
            className="e-x"
            aria-label={n.removed ? "Keep this name" : "Remove this name"}
            title={n.removed ? "Undo" : "Remove"}
            onClick={() => setRows((r) => r.map((x, k) => (k === i ? { ...x, removed: !x.removed } : x)))}
          >
            {n.removed ? "↺" : "×"}
          </button>
        </div>
      ))}
      <button type="button" className="e-link e-plus" onClick={() => setRows((r) => [...r, { type: "native", value: "", removed: false }])}>
        + Add another name
      </button>
    </div>
  );
}

// ---- Photos of a person ----------------------------------------------------

export function PhotoUploader({ personId, name }: { personId: string; name: string }) {
  const [count, setCount] = useState(0);
  const { state, run, pending } = useForm(addPersonPhotos, () => setCount(0));
  return (
    <form action={run} className="e-upload">
      <input type="hidden" name="personId" value={personId} />
      <label className="pill light">
        {count ? `${count} photo${count > 1 ? "s" : ""} chosen` : `Choose photos of ${name}`}
        <input type="file" name="files" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={(e) => setCount(e.target.files?.length ?? 0)} />
      </label>
      {count > 0 && <button className="pill dark" disabled={pending}>{pending ? "Uploading…" : "Upload"}</button>}
      <Msg state={state} />
    </form>
  );
}

/** The framed story photo: pick a file and it saves straight away. */
export function StoryPhotoButton({ personId, has }: { personId: string; has: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const { state, run, pending } = useForm(saveStoryPhoto);
  return (
    <form ref={ref} action={run} className="d-archive-edit">
      <input type="hidden" name="personId" value={personId} />
      <label className={`pill light${pending ? " busy" : ""}`}>
        <span aria-hidden="true">{pending ? "" : has ? "↻" : "+"}</span>
        {pending ? "Uploading…" : has ? "Change photo" : "Add a photo"}
        <input
          type="file"
          name="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          disabled={pending}
          onChange={(e) => e.target.files?.length && ref.current?.requestSubmit()}
        />
      </label>
      {state.error && <span className="e-msg err">{state.error}</span>}
    </form>
  );
}

/** A delete control on a photo, with a quick "are you sure". */
export function PhotoDelete({ id }: { id: string }) {
  const [asking, setAsking] = useState(false);
  const { state, run, pending } = useForm(removePersonPhoto);
  if (!asking)
    return (
      <button type="button" className="ph-del" aria-label="Delete this photo" title="Delete" onClick={() => setAsking(true)}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    );
  return (
    <form action={run} className="ph-ask">
      <input type="hidden" name="id" value={id} />
      <span>{state.error ?? "Delete this photo?"}</span>
      <div>
        <button className="pill light" disabled={pending}>{pending ? "Deleting…" : "Delete"}</button>
        <button type="button" className="pill ph-keep" onClick={() => setAsking(false)}>Keep</button>
      </div>
    </form>
  );
}

export function LifeEventForm({ personId, event, onDone }: { personId: string; event?: LifeEvent; onDone?: () => void }) {
  const { state, run, pending } = useForm(saveLifeEvent, onDone);
  const [y, m, d] = (event?.date.value ?? "").split("-");
  const p = event?.date.precision;
  return (
    <form action={run} className="e-form e-event">
      <input type="hidden" name="personId" value={personId} />
      {event && <input type="hidden" name="id" value={event.id} />}
      <div className="e-date">
        <input name="year" inputMode="numeric" defaultValue={y} placeholder="Year" aria-label="Year" required />
        <input name="month" inputMode="numeric" defaultValue={p === "exact" || p === "month" ? Number(m) : ""} placeholder="Month" aria-label="Month (optional)" />
        <input name="day" inputMode="numeric" defaultValue={p === "exact" ? Number(d) : ""} placeholder="Day" aria-label="Day (optional)" />
      </div>
      <input name="title" defaultValue={event?.title} placeholder="What happened? e.g. Graduated from university" aria-label="Title" required maxLength={140} />
      <textarea name="note" defaultValue={event?.note} rows={2} placeholder="A few words (optional)" aria-label="Note" maxLength={1000} />
      <div className="e-actions">
        <button className="pill dark" disabled={pending}>{pending ? "Saving…" : event ? "Save" : "Add to timeline"}</button>
        {onDone && (
          <button type="button" className="pill e-cancel" onClick={onDone}>Cancel</button>
        )}
        <Msg state={state} />
      </div>
    </form>
  );
}

export function RemoveEvent({ id }: { id: string }) {
  return (
    <form action={deleteLifeEvent} className="e-tiny">
      <input type="hidden" name="id" value={id} />
      <button className="e-link">Remove</button>
    </form>
  );
}

export function StoryForm({
  personId,
  name,
  teller,
  story,
  onDone,
}: {
  personId: string;
  name: string;
  teller: string;
  story?: { id: string; title: string; body: string; toldBy?: string };
  onDone?: () => void;
}) {
  const { state, run, pending } = useForm(saveStory, onDone);
  return (
    <form action={run} className="e-form e-story">
      <input type="hidden" name="personId" value={personId} />
      {story && <input type="hidden" name="id" value={story.id} />}
      <input name="title" defaultValue={story?.title} placeholder={`A title, e.g. "How ${name} got the name"`} aria-label="Title" required />
      <textarea name="body" defaultValue={story?.body} rows={5} placeholder="Tell it the way you'd tell it at the table" aria-label="Story" required />
      <label className="e-told">
        <span>Told by</span>
        <input name="toldBy" defaultValue={story?.toldBy ?? teller} aria-label="Told by" />
      </label>
      <div className="e-actions">
        <button className="pill dark" disabled={pending}>{pending ? "Saving…" : story ? "Save" : "Add story"}</button>
        {onDone && (
          <button type="button" className="pill e-cancel" onClick={onDone}>Cancel</button>
        )}
        <Msg state={state} />
      </div>
    </form>
  );
}

export function RemoveStory({ id }: { id: string }) {
  return (
    <form action={deleteStory} className="e-tiny">
      <input type="hidden" name="id" value={id} />
      <button className="st-tool">Delete</button>
    </form>
  );
}
