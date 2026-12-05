"use client";

import { useState } from "react";
import { BioField, LifeEventForm, NamesField, PhotoDelete, PhotoUploader, ProfileSaveBar, RemoveEvent, RemoveStory, StoryForm, StoryPhotoButton } from "./EditForms";
import type { FamilyData, NameType, Person } from "@/lib/types";
import { birthYear, childrenOf, formatDate, parentsOf, partnersOf, siblingsOf } from "@/lib/family";
import { Figure } from "./Figure";
import { Notes } from "./Notes";
import { first } from "./util";

// Everything below a person's framed portrait: scroll down from the frame to
// read their names, life and times, stories, people and photos.

const NAME_LABELS: Record<NameType, string> = {
  native: "Igbo name",
  christian: "English name",
  title: "Title",
  nickname: "Known as",
  birth_surname: "Family name at birth",
  married_surname: "Married name",
  surname: "Family name",
};

const list = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

function relationLine(data: FamilyData, p: Person) {
  const kids = childrenOf(data, p.id);
  if (kids.length) {
    const w = p.gender === "female" ? "Mother" : p.gender === "male" ? "Father" : "Parent";
    return `${w} of ${list(kids.map(first))}`;
  }
  const parents = parentsOf(data, p.id);
  if (parents.length) return `Child of ${list(parents.map(first))}`;
  return "";
}

type Pron = { they: string; their: string };
const pron = (p: Person): Pron =>
  p.gender === "female" ? { they: "she", their: "her" } : p.gender === "male" ? { they: "he", their: "his" } : { they: "they", their: "their" };

interface Props {
  data: FamilyData;
  personId: string;
  youId: string | null;
  canUpload: boolean;
  /** May edit this page (themselves, their parent, or an admin). */
  canEdit?: boolean;
  /** Signed-in family member: may add stories. */
  member?: { userId: string; name: string } | null;
  onSwitch: (id: string) => void;
  onBack: () => void;
}

export function PersonStory({ data, personId, youId, canUpload, canEdit, member, onSwitch, onBack }: Props) {
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [allStories, setAllStories] = useState(false);
  const formId = `profile-${personId}`;
  const person = data.people.find((p) => p.id === personId)!;
  const name = first(person);
  const { their } = pron(person);
  const Their = their[0].toUpperCase() + their.slice(1);

  const photos = data.media.filter((m) => m.personIds.includes(person.id));
  const stories = data.stories.filter((s) => s.personIds.includes(person.id));
  const parents = parentsOf(data, person.id);
  const partners = partnersOf(data, person.id);
  const siblings = siblingsOf(data, person.id);
  const kids = childrenOf(data, person.id);
  const isMe = youId === person.id;
  const relation = relationLine(data, person);

  // Life and times: their own milestones woven with Nigeria's history.
  const born = birthYear(person);
  const now = new Date().getFullYear();
  const end = person.death?.value ? Number(person.death.value.slice(0, 4)) : now;
  type Ev = { year: number; label: string; detail?: string; kind: "life" | "era" | "photo"; own?: (typeof ownEvents)[number] };
  const ownEvents = (data.lifeEvents ?? []).filter((e) => e.personId === person.id);
  const events: Ev[] = [];
  for (const e of ownEvents)
    if (e.date.value) events.push({ year: Number(e.date.value.slice(0, 4)), label: e.title, detail: [e.date.precision !== "year" && formatDate(e.date), e.note].filter(Boolean).join(". "), kind: "life", own: e });
  if (born) events.push({ year: born, label: `${name} is born`, detail: [formatDate(person.birth), person.birthplace && `in ${person.birthplace}`].filter(Boolean).join(" "), kind: "life" });
  for (const p of partners) {
    const u = data.unions.find((x) => x.partnerIds.includes(p.id) && x.partnerIds.includes(person.id));
    if (u?.start?.value) events.push({ year: Number(u.start.value.slice(0, 4)), label: `Marries ${first(p)}`, detail: formatDate(u.start), kind: "life" });
  }
  // Where their family story starts: their parents' wedding.
  if (parents.length === 2) {
    const u = data.unions.find((x) => parents.every((pp) => x.partnerIds.includes(pp.id)));
    if (u?.start?.value)
      events.push({ year: Number(u.start.value.slice(0, 4)), label: `${first(parents[0])} and ${first(parents[1])} get married`, detail: `${Their} parents' wedding, ${formatDate(u.start)}`, kind: "life" });
  }
  for (const k of kids) {
    const y = birthYear(k);
    if (y) events.push({ year: y, label: `${first(k)} is born`, detail: formatDate(k.birth), kind: "life" });
  }
  for (const m of photos) {
    if (m.date?.value) events.push({ year: Number(m.date.value.slice(0, 4)), label: m.caption || "A photo", kind: "photo" });
  }
  if (born) {
    for (const e of data.eras) {
      const ys = Number(e.start.slice(0, 4));
      const ye = Number(e.end.slice(0, 4));
      if (ye >= born && ys <= end) {
        const when = ye < born ? `Before ${name} was born` : ys === born && ye === born ? `The year ${name} was born` : ys <= born ? `${name} was born during it` : `${name} was about ${ys - born}`;
        events.push({ year: ys, label: e.name, detail: `${when}. ${e.note}`, kind: "era" });
      }
    }
  }
  events.sort((a, b) => a.year - b.year);

  const SHOWN = 3;
  const shownStories = allStories ? stories : stories.slice(0, SHOWN);

  return (
    <div className={`story${editing ? " is-editing" : ""}`} aria-label={`${person.displayName}: story`}>
      <header className="s-intro">
        <div className="eyebrow-t">{isMe ? "Your story" : `${name}'s story`}</div>
        <h2>
          {person.displayName.split(" ").slice(0, -1).join(" ") || name} <i>{person.displayName.split(" ").at(-1)}</i>
        </h2>
        <p>
          {[relation, person.bio].filter(Boolean).join(". ")}
        </p>
        {canEdit && !editing && (
          <button className="pill dark s-edit" onClick={() => setEditing(true)}>
            {isMe ? "Edit your page" : `Edit ${name}'s page`}
          </button>
        )}
        {editing && (
          <div className="e-top">
            <BioField formId={formId} bio={person.bio} />
          </div>
        )}
      </header>
      {editing && (
        <ProfileSaveBar formId={formId} personId={person.id} label={isMe ? "your page" : `${name}'s page`} onClose={() => setEditing(false)} />
      )}

      <section className="d-band">
        <p>
          {name}&apos;s story, told by the family. Memories, names, voice notes and photos added by anyone in the family
          gather here, going back in time.
        </p>
      </section>

      <section className="d-chapters">
        <div className={`d-archive${person.storyPhoto ? " has-photo" : ""}`}>
          {person.storyPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={person.storyPhoto} alt={`${name}`} />
          ) : (
            <Figure person={{ ...person, portrait: undefined }} archive label={`A photo of ${name} belongs here`} />
          )}
          {!person.storyPhoto && <span className="d-archive-cap">{canEdit ? `A photo of ${isMe ? "you" : name} goes here` : "Archive photo · year and place"}</span>}
          {canEdit && <StoryPhotoButton personId={person.id} has={!!person.storyPhoto} />}
        </div>
        <div className="d-text">
          <div className="d-chapter">
            <div className="eyebrow-t">Chapter one</div>
            <h2>
              Names <i>and roots</i>
            </h2>
            <dl className="d-names">
              {person.birthplace && (
                <div>
                  <dt>Born in</dt>
                  <dd>{person.birthplace}</dd>
                </div>
              )}
              {person.hometown && (
                <div>
                  <dt>Hometown</dt>
                  <dd>{person.hometown}</dd>
                </div>
              )}
              {!editing && person.names.map((n, i) => (
                <div key={i}>
                  <dt>{NAME_LABELS[n.type]}</dt>
                  <dd>
                    {n.value}
                    {n.meaning && <small>{n.meaning}</small>}
                  </dd>
                </div>
              ))}
            </dl>
            {editing && <NamesField formId={formId} names={person.names} />}
            {!editing && person.names.some((n) => n.type === "native" && !n.meaning) && (
              <p className="d-muted">What does the Igbo name mean, and who gave it? Ask the family and add it here.</p>
            )}
          </div>

          <div className="d-chapter">
            <div className="eyebrow-t">Chapter two</div>
            <h2>
              Life <i>and times</i>
            </h2>
            <ol className="d-times">
              {events.map((e, i) =>
                e.own && open === e.own.id ? (
                  <li key={i} className="life">
                    <span className="yr">{e.year}</span>
                    <LifeEventForm personId={person.id} event={e.own} onDone={() => setOpen(null)} />
                  </li>
                ) : (
                  <li key={i} className={e.kind}>
                    <span className="yr">{e.year}</span>
                    <span>
                      <b>{e.label}</b>
                      {e.detail && <small>{e.detail}</small>}
                      {editing && e.own && (
                        <span className="e-tools">
                          <button className="e-link" onClick={() => setOpen(e.own!.id)}>Edit</button>
                          <RemoveEvent id={e.own.id} />
                        </span>
                      )}
                    </span>
                  </li>
                ),
              )}
            </ol>
            {canEdit &&
              (adding ? (
                <div className="e-add">
                  <div className="e-sub">Add a moment to {isMe ? "your" : `${name}'s`} timeline</div>
                  <LifeEventForm key={`new-${ownEvents.length}`} personId={person.id} onDone={() => setAdding(false)} />
                </div>
              ) : (
                <button className="e-link e-plus" onClick={() => setAdding(true)}>+ Add a moment</button>
              ))}
          </div>

          <div className="d-chapter">
            <div className="eyebrow-t">Chapter three</div>
            <h2>
              Stories <i>about {name}</i>
            </h2>
            {stories.length === 0 ? (
              <p className="d-muted">
                No stories yet. How did {name} get {their} name? A favorite memory, a saying, a lesson? These are the first
                things to collect.
              </p>
            ) : (
              <div className="st-list">
                {shownStories.map((s) =>
                  open === s.id && member ? (
                    <StoryForm key={s.id} personId={person.id} name={name} teller={member.name} story={s} onDone={() => setOpen(null)} />
                  ) : (
                    <StoryCard key={s.id} story={s} mine={!!member && s.authorId === member.userId} onEdit={() => setOpen(s.id)} />
                  ),
                )}
                {stories.length > SHOWN && (
                  <button className="st-all" onClick={() => setAllStories((v) => !v)}>
                    {allStories ? "Show fewer stories" : `See all ${stories.length} stories`}
                    <span aria-hidden="true">{allStories ? "↑" : "↓"}</span>
                  </button>
                )}
              </div>
            )}
            {member &&
              (open === "new-story" ? (
                <StoryForm personId={person.id} name={name} teller={member.name} onDone={() => setOpen(null)} />
              ) : (
                <button className="pill dark e-story-btn" onClick={() => setOpen("new-story")}>
                  {isMe ? "Add a story about yourself" : `Tell a story about ${name}`}
                </button>
              ))}
          </div>

          <div className="d-chapter">
            <div className="eyebrow-t">Chapter four</div>
            <h2>
              Family <i>notes</i>
            </h2>
            <Notes
              personId={person.id}
              name={name}
              notes={(data.notes ?? []).filter((n) => n.personId === person.id)}
              member={member ?? null}
              canEdit={!!canEdit}
            />
          </div>
        </div>
      </section>

      <section className="d-people">
        <h2>
          {Their} <i>people</i>
        </h2>
        {[
          ["Parents", parents],
          ["Partner", partners],
          ["Children", kids],
          ["Siblings", siblings],
        ].map(([label, ps]) =>
          (ps as Person[]).length ? (
            <div className="d-group" key={label as string}>
              <h4>{label as string}</h4>
              <div className="d-row">
                {(ps as Person[]).map((r) => (
                  <button key={r.id} className="d-person" onClick={() => onSwitch(r.id)}>
                    <span className="d-thumb">
                      <Figure person={r} />
                    </span>
                    <b>{first(r)}</b>
                  </button>
                ))}
              </div>
            </div>
          ) : null,
        )}
      </section>

      <section className="d-photos">
        <h2>
          Photos <i>of {name}</i>
        </h2>
        {photos.length === 0 ? (
          <p className="d-muted">No photos of {name} yet.</p>
        ) : (
          <div className="d-grid">
            {photos.map((m) => (
              <figure key={m.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.caption || `Photo of ${name}`} loading="lazy" />
                {(canEdit || (member && m.uploadedBy === member.userId)) && <PhotoDelete id={m.id} />}
                {(m.caption || m.date) && (
                  <figcaption>
                    {m.caption}
                    {m.date && <small>{formatDate(m.date)}</small>}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}
        {member && <PhotoUploader personId={person.id} name={isMe ? "yourself" : name} />}
      </section>

      <footer className="d-foot">
        <button className="pill dark" onClick={onBack}><span aria-hidden>←</span> Back to the family tree</button>
      </footer>
    </div>
  );
}

/** One story as a card. Long ones fold, with Show more / Show less. */
function StoryCard({ story, mine, onEdit }: { story: { id: string; title: string; body: string; toldBy?: string }; mine: boolean; onEdit: () => void }) {
  const [more, setMore] = useState(false);
  const long = story.body.length > 280 || story.body.split("\n").length > 4;
  return (
    <article className={`st-card${long && !more ? " folded" : ""}`}>
      <header>
        <h3>{story.title}</h3>
        {story.toldBy && <small>As told by {story.toldBy}</small>}
      </header>
      <p>{story.body}</p>
      {(long || mine) && (
        <footer className={long ? "" : "bare"}>
          {long && (
            <button className="st-more" onClick={() => setMore((v) => !v)} aria-expanded={more}>
              {more ? "Show less" : "Show more"}
              <span aria-hidden="true">{more ? "↑" : "↓"}</span>
            </button>
          )}
          {mine && (
            <span className="st-tools">
              <button className="st-tool" onClick={onEdit}>Edit</button>
              <RemoveStory id={story.id} />
            </span>
          )}
        </footer>
      )}
    </article>
  );
}
