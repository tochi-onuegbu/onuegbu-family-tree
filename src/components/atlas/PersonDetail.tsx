"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { FamilyData, NameType, Person } from "@/lib/types";
import { birthYear, childrenOf, formatDate, parentsOf, partnersOf, siblingsOf } from "@/lib/family";
import type { AtlasLayout } from "./layout";
import { Figure } from "./Figure";
import { first } from "./util";

// A person, opened in place. Their portrait flies out of the wall, their
// name fills the room, and their photos and family float around them. Below,
// their story and the history they lived through.

const NAME_LABELS: Record<NameType, string> = {
  native: "Igbo name",
  christian: "Christian name",
  title: "Title",
  nickname: "Known as",
  birth_surname: "Family name at birth",
  married_surname: "Married name",
  surname: "Family name",
};

const SLOTS = [
  { l: 21, t: 15, w: 160, h: 200, r: -2 },
  { l: 49, t: 10, w: 210, h: 150, r: 0 },
  { l: 75, t: 19, w: 150, h: 190, r: 2 },
  { l: 18, t: 64, w: 180, h: 135, r: 1 },
  { l: 77, t: 62, w: 160, h: 160, r: -1 },
];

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
  layout: AtlasLayout;
  personId: string;
  origin: DOMRect | null;
  youId: string | null;
  canUpload: boolean;
  onSwitch: (id: string) => void;
  onClose: () => void;
}

export function PersonDetail({ data, layout, personId, origin, youId, canUpload, onSwitch, onClose }: Props) {
  const person = data.people.find((p) => p.id === personId)!;
  const rootRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const peopleRef = useRef<HTMLDivElement>(null);
  const photosRef = useRef<HTMLDivElement>(null);
  const name = first(person);
  const { their } = pron(person);
  const Their = their[0].toUpperCase() + their.slice(1);

  const photos = data.media.filter((m) => m.personIds.includes(person.id));
  const stories = data.stories.filter((s) => s.personIds.includes(person.id));
  const parents = parentsOf(data, person.id);
  const partners = partnersOf(data, person.id);
  const siblings = siblingsOf(data, person.id);
  const kids = childrenOf(data, person.id);
  const relatives = [...parents, ...partners, ...kids, ...siblings];
  const isMe = youId === person.id;

  // Floating frames: portrait first, then their photos, then their people.
  const floats = useMemo(() => {
    const out: { key: string; node: React.ReactNode; onClick?: () => void; caption?: string }[] = [];
    for (const m of photos.slice(0, 4)) {
      out.push({
        key: m.id,
        // eslint-disable-next-line @next/next/no-img-element
        node: <img className="fig-img" src={m.url} alt={m.caption || `Photo of ${name}`} />,
        caption: m.caption,
        onClick: () => photosRef.current?.scrollIntoView({ behavior: "smooth" }),
      });
    }
    for (const r of relatives) {
      if (out.length >= 4) break;
      out.push({ key: r.id, node: <Figure person={r} />, caption: first(r), onClick: () => onSwitch(r.id) });
    }
    return out;
  }, [photos, relatives, name, onSwitch]);

  // Portrait flies from where it hung on the wall.
  useLayoutEffect(() => {
    const el = portraitRef.current;
    rootRef.current?.scrollTo({ top: 0 });
    if (!el || !origin || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const dx = origin.left + origin.width / 2 - (r.left + r.width / 2);
    const dy = origin.top + origin.height / 2 - (r.top + r.height / 2);
    el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${origin.width / r.width}, ${origin.height / r.height})` },
        { transform: "none" },
      ],
      { duration: 900, easing: "cubic-bezier(.2,.75,.15,1)" },
    );
    // origin only matters on first open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [personId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Life and times: their own milestones woven with Nigeria's history.
  const born = birthYear(person);
  const now = new Date().getFullYear();
  const end = person.death?.value ? Number(person.death.value.slice(0, 4)) : now;
  type Ev = { year: number; label: string; detail?: string; kind: "life" | "era" | "photo" };
  const events: Ev[] = [];
  if (born) events.push({ year: born, label: `${name} is born`, detail: [formatDate(person.birth), person.birthplace && `in ${person.birthplace}`].filter(Boolean).join(" "), kind: "life" });
  for (const p of partners) {
    const u = data.unions.find((x) => x.partnerIds.includes(p.id) && x.partnerIds.includes(person.id));
    if (u?.start?.value) events.push({ year: Number(u.start.value.slice(0, 4)), label: `Marries ${first(p)}`, detail: formatDate(u.start), kind: "life" });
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
      if (ye >= born - 12 && ys <= end) {
        const when = ye < born ? `Before ${name} was born` : ys === born && ye === born ? `The year ${name} was born` : ys <= born ? `${name} was born during it` : `${name} was about ${ys - born}`;
        events.push({ year: ys, label: e.name, detail: `${when}. ${e.note}`, kind: "era" });
      }
    }
  }
  events.sort((a, b) => a.year - b.year);

  const archive = photos.find((m) => m.date?.value && Number(m.date.value.slice(0, 4)) < 2000) ?? photos[0];
  const canEditHere = canUpload || isMe;

  const nodes = layout.nodes;
  const mm = (() => {
    const xs = nodes.map((n) => n.x);
    const ys = nodes.map((n) => n.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const sx = (v: number) => 10 + ((v - minX) / (maxX - minX || 1)) * 130;
    const sy = (v: number) => 8 + ((v - minY) / (maxY - minY || 1)) * 56;
    return { sx, sy };
  })();

  return (
    <div className="detail" ref={rootRef} role="dialog" aria-label={person.displayName}>
      <section className="d-hero">
        <button className="pill light d-back" onClick={onClose}>← Back to the family</button>
        <button className="pill dark d-count" onClick={() => photosRef.current?.scrollIntoView({ behavior: "smooth" })}>
          {name}&apos;s photos&nbsp;&nbsp;{photos.length}
        </button>

        <div className="d-float d-portrait" style={slot(0)}>
          <div className="d-frame" ref={portraitRef}>
            <Figure person={person} />
          </div>
        </div>
        {floats.map((f, i) => (
          <div className="d-float d-in" style={{ ...slot(i + 1), animationDelay: `${250 + i * 110}ms` }} key={f.key}>
            <button className="d-frame" onClick={f.onClick} aria-label={f.caption ?? "Photo"}>
              {f.node}
              {f.caption && <span className="d-cap">{f.caption}</span>}
            </button>
          </div>
        ))}

        <h1 className="d-name" key={person.id}>
          <span>{name}</span>
        </h1>
        <p className="d-sub">
          {person.displayName}
          <br />
          {relationLine(data, person)}
          {person.bio && (
            <>
              <br />
              {person.bio}
            </>
          )}
        </p>
        <div className="d-chips">
          <button className="pill dark" onClick={() => storyRef.current?.scrollIntoView({ behavior: "smooth" })}>{Their} story ↓</button>
          <button className="pill light" onClick={() => peopleRef.current?.scrollIntoView({ behavior: "smooth" })}>{Their} people</button>
          <button className="pill light" onClick={() => photosRef.current?.scrollIntoView({ behavior: "smooth" })}>Photos</button>
        </div>

        <button className="d-map" onClick={onClose} aria-label="Back to the family view">
          <span>Where {name} sits</span>
          <svg width="150" height="72" aria-hidden>
            {nodes.map((n) => (
              <rect
                key={n.id}
                x={mm.sx(n.x) - 6}
                y={mm.sy(n.y) - 8}
                width="12"
                height="16"
                rx="2"
                fill={n.id === person.id ? "var(--terra)" : "#cfd5dc"}
              />
            ))}
          </svg>
        </button>
      </section>

      <section className="d-band" ref={storyRef}>
        <p>
          {name}&apos;s story, told by the family. Memories, names, voice notes and photos added by anyone in the family
          gather here, going back in time.
        </p>
      </section>

      <section className="d-chapters">
        <div className="d-archive">
          {archive ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={archive.url} alt={archive.caption || `Photo of ${name}`} />
          ) : (
            <Figure person={{ ...person, portrait: undefined }} archive label={`An old photo of ${name} belongs here`} />
          )}
          <span className="d-archive-cap">{archive ? archive.caption || formatDate(archive.date) : "Archive photo · year and place"}</span>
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
              {person.names.map((n, i) => (
                <div key={i}>
                  <dt>{NAME_LABELS[n.type]}</dt>
                  <dd>
                    {n.value}
                    {n.meaning && <small>{n.meaning}</small>}
                  </dd>
                </div>
              ))}
            </dl>
            {person.names.some((n) => n.type === "native" && !n.meaning) && (
              <p className="d-muted">What does the Igbo name mean, and who gave it? Ask the family and add it here.</p>
            )}
          </div>

          <div className="d-chapter">
            <div className="eyebrow-t">Chapter two</div>
            <h2>
              Life <i>and times</i>
            </h2>
            <ol className="d-times">
              {events.map((e, i) => (
                <li key={i} className={e.kind}>
                  <span className="yr">{e.year}</span>
                  <span>
                    <b>{e.label}</b>
                    {e.detail && <small>{e.detail}</small>}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="d-chapter">
            <div className="eyebrow-t">Chapter three</div>
            <h2>
              Stories <i>about {name}</i>
            </h2>
            {stories.length === 0 ? (
              <p className="d-muted">
                No stories yet. How did {name} get {their} name? A favourite memory, a saying, a lesson? These are the first
                things to collect.
              </p>
            ) : (
              stories.map((s) => (
                <article key={s.id} className="d-story">
                  <h3>{s.title}</h3>
                  {s.toldBy && <small>As told by {s.toldBy}</small>}
                  <p>{s.body}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="d-people" ref={peopleRef}>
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

      <section className="d-photos" ref={photosRef}>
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
        {canEditHere && (
          <Link className="pill dark" href={`/people/${person.id}`}>
            {isMe ? "Add photos or change your profile picture" : `Add photos of ${name}`}
          </Link>
        )}
      </section>

      <footer className="d-foot">
        <button className="pill dark" onClick={onClose}>Back to the family ↑</button>
      </footer>
    </div>
  );
}

function slot(i: number): React.CSSProperties {
  const s = SLOTS[i];
  return {
    left: `${s.l}%`,
    top: `${s.t}%`,
    ["--w" as string]: `${s.w}px`,
    ["--h" as string]: `${s.h}px`,
    ["--r" as string]: `${s.r}deg`,
  };
}
