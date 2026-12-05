"use client";

import { useActionState, useEffect, useState } from "react";
import type { Note, NoteTopic } from "@/lib/types";
import { addNote, deleteNote, setNoteStatus, type EditState } from "@/app/profile/actions";

// "This might not be right": notes anyone in the family can leave on a page.

const TOPICS: [NoteTopic, string][] = [
  ["name", "A name"],
  ["date", "A date"],
  ["place", "A place"],
  ["story", "A story"],
  ["photo", "A photo"],
  ["other", "Something else"],
];
const TOPIC_LABEL = Object.fromEntries(TOPICS) as Record<NoteTopic, string>;

const when = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function Notes({
  personId,
  name,
  notes,
  member,
  canEdit,
}: {
  personId: string;
  name: string;
  notes: Note[];
  member: { userId: string; name: string } | null;
  canEdit: boolean;
}) {
  const [writing, setWriting] = useState(false);
  const open = notes.filter((n) => n.status === "open");
  const fixed = notes.filter((n) => n.status === "fixed");
  return (
    <div className="nt">
      {notes.length === 0 && !writing && (
        <p className="d-muted">Something here not quite right? A date, a spelling, a place? Leave a note so the family can check it.</p>
      )}
      {[...open, ...fixed].map((n) => (
        <article key={n.id} className={`nt-card${n.status === "fixed" ? " fixed" : ""}`}>
          <div className="nt-top">
            <span className="nt-chip">{TOPIC_LABEL[n.topic] ?? "Note"}</span>
            {n.status === "fixed" && <span className="nt-done">✓ Fixed</span>}
          </div>
          <p>{n.body}</p>
          <footer>
            <small>
              {n.authorName ?? "Family member"} · {when(n.createdAt)}
            </small>
            {member && (canEdit || n.authorId === member.userId) && (
              <span className="nt-tools">
                <form action={setNoteStatus}>
                  <input type="hidden" name="id" value={n.id} />
                  <input type="hidden" name="status" value={n.status === "fixed" ? "open" : "fixed"} />
                  <button className="st-tool">{n.status === "fixed" ? "Reopen" : "Mark fixed"}</button>
                </form>
                <form action={deleteNote}>
                  <input type="hidden" name="id" value={n.id} />
                  <button className="st-tool">Delete</button>
                </form>
              </span>
            )}
          </footer>
        </article>
      ))}
      {member &&
        (writing ? (
          <NoteForm personId={personId} name={name} author={member.name} onDone={() => setWriting(false)} />
        ) : (
          <button className="pill light nt-add" onClick={() => setWriting(true)}>
            <span aria-hidden="true">+</span> Leave a note
          </button>
        ))}
    </div>
  );
}

function NoteForm({ personId, name, author, onDone }: { personId: string; name: string; author: string; onDone: () => void }) {
  const [topic, setTopic] = useState<NoteTopic>("date");
  const [state, run, pending] = useActionState<EditState, FormData>(addNote, {});
  useEffect(() => {
    if (state.ok) onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <form action={run} className="nt-form">
      <input type="hidden" name="personId" value={personId} />
      <input type="hidden" name="authorName" value={author} />
      <input type="hidden" name="topic" value={topic} />
      <div className="nt-sub">What might not be right?</div>
      <div className="nt-topics" role="radiogroup" aria-label="What the note is about">
        {TOPICS.map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={topic === v} className={topic === v ? "on" : ""} onClick={() => setTopic(v)}>
            {l}
          </button>
        ))}
      </div>
      <textarea
        name="body"
        rows={3}
        maxLength={2000}
        required
        autoFocus
        placeholder="e.g. The year should be 1931, not 1932. Grandma remembers it."
        aria-label="Your note"
      />
      <div className="e-actions">
        <button className="pill dark" disabled={pending}>{pending ? "Saving…" : "Add note"}</button>
        <button type="button" className="pill e-cancel" onClick={onDone}>Cancel</button>
        {state.error && <span className="e-msg err">{state.error}</span>}
      </div>
    </form>
  );
}
