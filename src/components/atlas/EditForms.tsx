"use client";

import { useActionState, useEffect, useState } from "react";
import type { LifeEvent, NameType, PersonName } from "@/lib/types";
import {
  deleteLifeEvent,
  deleteName,
  deleteStory,
  saveBio,
  saveLifeEvent,
  saveName,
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

export function BioForm({ personId, bio }: { personId: string; bio?: string }) {
  const { state, run, pending } = useForm(saveBio);
  return (
    <form action={run} className="e-form e-bio">
      <input type="hidden" name="personId" value={personId} />
      <label>
        <span>About</span>
        <textarea name="bio" defaultValue={bio} rows={2} maxLength={500} placeholder="Where you live, what you do, what you love" />
      </label>
      <div className="e-actions">
        <button className="pill dark" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
        <Msg state={state} />
      </div>
    </form>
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

export function NameForm({ personId, name, onDone }: { personId: string; name?: PersonName; onDone?: () => void }) {
  const { state, run, pending } = useForm(saveName, onDone);
  return (
    <div className="e-row">
      <form action={run} className="e-form e-inline">
        <input type="hidden" name="personId" value={personId} />
        {name?.id && <input type="hidden" name="id" value={name.id} />}
        <select name="type" defaultValue={name?.type ?? "native"} aria-label="Kind of name">
          {TYPES.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <input name="value" defaultValue={name?.value} placeholder="Name" aria-label="Name" required />
        <input name="meaning" defaultValue={name?.meaning} placeholder="What it means, who gave it" aria-label="Meaning" />
        <button className="pill dark" disabled={pending}>{pending ? "…" : name ? "Save" : "Add"}</button>
        <Msg state={state} />
      </form>
      {name?.id && (
        <form action={deleteName}>
          <input type="hidden" name="id" value={name.id} />
          <button className="e-link" aria-label={`Remove ${name.value}`}>Remove</button>
        </form>
      )}
    </div>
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
        {onDone && event && (
          <button type="button" className="e-link" onClick={onDone}>Cancel</button>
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
          <button type="button" className="e-link" onClick={onDone}>Cancel</button>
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
      <button className="e-link">Delete</button>
    </form>
  );
}

/** Toggle helper for "Add" buttons that open a form. */
export function useOpen() {
  return useState<string | null>(null);
}
