"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FamilyData, Person } from "@/lib/types";
import { formatDate, parentsOf } from "@/lib/family";
import { CARD_H, CARD_W, layoutAtlas, type Placed } from "./layout";
import { assignPalettes, Figure } from "./Figure";
import { PersonStory } from "./PersonStory";
import { Links } from "./Links";
import { V2Nav } from "./V2Nav";
import { ageOf, first, igboWord } from "./util";

const surname = (p: Person) => p.names.find((n) => n.type === "surname" || n.type === "married_surname")?.value;

// The family atlas. It opens on the starting person, framed like an
// exhibition photograph; scrolling reads their story below the frame.
// "Family view" pulls the camera back, Google Earth style, until the whole
// family hangs on one wall. Clicking anyone on the wall flies back into
// their frame.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

interface Props {
  data: FamilyData;
  startId: string;
  youId: string | null;
  canUpload: boolean;
  signedIn: boolean;
}

export function Atlas({ data, startId, youId, canUpload, signedIn }: Props) {
  const [focusId, setFocusId] = useState(startId);
  const [hovered, setHovered] = useState<string | null>(null);
  // The wall is always laid out around the starting person; focusId is
  // whoever's frame we are in (or will fly into).
  const layout = useMemo(() => layoutAtlas(data, startId), [data, startId]);
  const byId = useMemo(() => new Map(data.people.map((p) => [p.id, p])), [data]);
  const focus = byId.get(focusId)!;
  assignPalettes(data.people.map((p) => p.id));

  const rootRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const cam = useRef({ z: 0, zt: 0, px: 0, py: 0, pxt: 0, pyt: 0, s: 1 });
  const dragged = useRef(false);
  const focusNode = layout.nodes.find((n) => n.id === focusId) ?? layout.nodes[0];
  const focusRef = useRef(focusNode);
  focusRef.current = focusNode;
  // In someone's frame: the page scrolls normally to reveal their story.
  const inPerson = () => cam.current.zt === 0 && cam.current.z < 0.08;

  const zoomTo = useCallback((z: number) => {
    cam.current.zt = clamp(z);
    if (z < 0.6) {
      cam.current.pxt = 0;
      cam.current.pyt = 0;
    }
  }, []);

  // Camera loop: everything moves through refs so React never re-renders per frame.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const tick = () => {
      const c = cam.current;
      const k = reduce ? 1 : 0.11;
      c.z += (c.zt - c.z) * k;
      c.px += (c.pxt - c.px) * k;
      c.py += (c.pyt - c.py) * k;
      if (Math.abs(c.zt - c.z) < 0.0005) c.z = c.zt;

      const root = rootRef.current;
      const world = worldRef.current;
      const hero = heroRef.current;
      if (root && world) {
        const vw = root.clientWidth;
        const vh = root.clientHeight;
        const mobile = vw < 700;
        const b = layout.bounds;
        const bw = b.maxX - b.minX;
        const bh = b.maxY - b.minY;
        // On phones show about three people across and let the rest be dragged into view.
        const spanW = mobile ? Math.min(bw, CARD_W * 3 + 180) : bw;
        const fit = Math.min((vw * (mobile ? 0.94 : 0.8)) / spanW, (vh * (mobile ? 0.62 : 0.68)) / bh, 1.1);
        const s0 = Math.max(fit * 2.2, (Math.min(vw, vh) / CARD_H) * 1.1);
        const e = smooth(0, 1, c.z);
        const s = Math.exp(lerp(Math.log(s0), Math.log(fit), e));
        const u = (1 / s - 1 / s0) / (1 / fit - 1 / s0 || 1);
        const ocx = mobile && spanW < bw ? 0 : (b.minX + b.maxX) / 2;
        const ocy = (b.minY + b.maxY) / 2 + (mobile ? 0 : 20);
        const f = focusRef.current;
        const cx = lerp(f.x, ocx, u) - c.px;
        const cy = lerp(f.y, ocy, u) - c.py;
        c.s = s;
        world.style.transform = `translate(${vw / 2 - cx * s}px, ${vh / 2 - cy * s}px) scale(${s})`;
        world.style.setProperty("--inv", String(1 / s));
        root.style.setProperty("--z", c.z.toFixed(4));
        root.dataset.mode = c.z < 0.08 ? "hero" : c.z > 0.85 ? "atlas" : "travel";

        if (hero) {
          const m = mobile ? 12 : 44;
          const t = smooth(0.0, 0.55, c.z);
          const cardX = vw / 2 + (f.x - cx) * s - (CARD_W * s) / 2;
          const cardY = vh / 2 + (f.y - cy) * s - (CARD_H * s) / 2;
          const x = lerp(m, cardX, t);
          const y = lerp(m, cardY, t);
          const sw = scrollRef.current?.clientWidth || vw;
          const w = lerp(sw - 2 * m, CARD_W * s, t);
          const h = lerp(vh - 2 * m, CARD_H * s, t);
          hero.style.transform = `translate(${x}px, ${y}px)`;
          hero.style.width = `${w}px`;
          hero.style.height = `${h}px`;
          const landed = t > 0.995;
          hero.style.visibility = landed ? "hidden" : "visible";
          // The hero frame *is* the focus card until it lands, so only one shows.
          world.querySelectorAll<HTMLElement>(".card").forEach((el) => {
            el.style.visibility = !landed && el.dataset.id === f.id ? "hidden" : "visible";
          });
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [layout]);

  // Input: wheel and pinch zoom, drag to pan, keys.
  useEffect(() => {
    const root = rootRef.current!;
    const onWheel = (e: WheelEvent) => {
      if (inPerson()) return; // native scroll through their story
      e.preventDefault();
      const c = cam.current;
      if (c.zt < 0.6) return; // mid-flight
      const d = e.ctrlKey ? e.deltaY * 0.012 : e.deltaY * 0.0016;
      zoomTo(clamp(c.zt + d, 0.6, 1));
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && c.z > 0.6) c.pxt -= e.deltaX / c.s;
    };
    const pts = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0 };
    let pinch = 0;
    const down = (e: PointerEvent) => {
      if (inPerson() || (e.target as HTMLElement).closest("button, a")) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      start = { x: e.clientX, y: e.clientY };
      dragged.current = false;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (e: PointerEvent) => {
      const prev = pts.get(e.pointerId);
      if (!prev) return;
      const c = cam.current;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) dragged.current = true;
      if (!dragged.current) return;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) zoomTo(clamp(c.zt - Math.log(d / pinch) * 0.9, 0.6, 1));
        pinch = d;
        return;
      }
      if (c.zt >= 0.6) {
        const b = layout.bounds;
        c.pxt = clamp(c.pxt + dx / c.s, -(b.maxX - b.minX) / 2, (b.maxX - b.minX) / 2);
        c.pyt = clamp(c.pyt + dy / c.s, -(b.maxY - b.minY) / 2, (b.maxY - b.minY) / 2);
      }
    };
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      pinch = 0;
    };
    const key = (e: KeyboardEvent) => {
      if (inPerson()) {
        if (e.key === "Escape") goFamily();
        return;
      }
      const c = cam.current;
      if (c.zt < 0.6) return;
      if (["-", "_"].includes(e.key)) zoomTo(clamp(c.zt + 0.2, 0.6, 1));
      else if (["+", "="].includes(e.key)) zoomTo(clamp(c.zt - 0.2, 0.6, 1));
      else return;
      e.preventDefault();
    };
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", key);
    return () => {
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", key);
    };
  }, [layout, zoomTo]);

  const row = layout.nodes.filter((n) => n.gen === focusNode.gen).sort((a, b) => a.x - b.x);
  const idx = row.findIndex((n) => n.id === focusId);
  const prev = idx > 0 ? byId.get(row[idx - 1].id) : undefined;
  const next = idx >= 0 && idx < row.length - 1 ? byId.get(row[idx + 1].id) : undefined;
  const parents = parentsOf(data, focusId);
  const age = ageOf(focus);
  const isYou = youId === focusId;
  const root = byId.get(startId)!;
  const rootIsYou = youId === startId;
  const familyName = surname(root) ?? surname(focus) ?? "Family";

  // Fly into someone's frame (from the wall, or a relative in a story).
  const openPerson = (id: string) => {
    if (dragged.current) return;
    setHovered(null);
    setFocusId(id);
    scrollRef.current?.scrollTo({ top: 0 });
    zoomTo(0);
  };
  // Switch frames side by side without leaving person view.
  const switchTo = (id: string) => {
    setFocusId(id);
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Back out to the whole family, rolling the story away first.
  const goFamily = () => {
    const sc = scrollRef.current;
    if (sc && sc.scrollTop > 10) {
      sc.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => zoomTo(1), 450);
    } else zoomTo(1);
  };
  const readOn = () => {
    const sc = scrollRef.current;
    sc?.scrollTo({ top: sc.clientHeight - 30, behavior: "smooth" });
  };

  return (
    <div className="atlas" ref={rootRef} data-mode="hero">
      {/* The wall */}
      <div className="world" ref={worldRef} data-hovering={hovered ? "" : undefined}>
        <Links data={data} nodes={layout.nodes} hovered={hovered} />
        {layout.nodes.map((n) => (
          <Card
            key={n.id}
            node={n}
            person={byId.get(n.id)!}
            isRoot={n.id === startId}
            isYou={n.id === youId}
            hovered={hovered === n.id}
            onHover={(on) => setHovered(on ? n.id : (h) => (h === n.id ? null : h))}
            onOpen={() => openPerson(n.id)}
          />
        ))}
      </div>

      {/* Fixed UI over the wall */}
      <div className="atlas-ui">
        <p className="atlas-caption">
          A living collection of the {familyName} family. Every face is a doorway: scroll or drag to travel, click to step in.
        </p>
        <button className="pill dark atlas-here" onClick={() => openPerson(startId)}>
          {rootIsYou ? "You are here" : "Starting with"}: {first(root)} <span aria-hidden>◎</span>
        </button>
        {layout.leftLabel && <div className="atlas-side left">← {layout.leftLabel}</div>}
        {layout.rightLabel && <div className="atlas-side right">{layout.rightLabel} →</div>}
        <div className="atlas-watermark" aria-hidden>
          <span>{familyName}</span>
          <span>Lineage</span>
        </div>
        <div className="atlas-zoom">
          <button aria-label="Zoom in" onClick={() => zoomTo(cam.current.zt - 0.3)}>+</button>
          <button aria-label="Zoom out" onClick={() => zoomTo(cam.current.zt + 0.3)}>−</button>
        </div>
      </div>

      {/* A person's frame, full bleed, with their story below it */}
      <div className="person-scroll" ref={scrollRef}>
      <div className="hero" ref={heroRef}>
        <div className="hero-media" key={focusId}>
          <Figure person={focus} />
          <span className="hero-shade" />
        </div>
        <div className="hero-content" key={`c-${focusId}`}>
          <div className="hero-mark left">{familyName}</div>
          <div className="hero-mark right">Lineage</div>
          <h1 className="hero-name">{first(focus)}</h1>
          <p className="hero-sub">
            {focus.displayName}
            <br />
            <span>
              {parents.length > 0 && `Child of ${parents.map(first).join(" and ")}`}
              {parents.length > 0 && age !== null && " · "}
              {age !== null && age}
              {focus.birthplace && ` · Born in ${focus.birthplace}`}
            </span>
          </p>
          {prev && (
            <button className="pill hero-prev" onClick={() => switchTo(prev.id)}>
              ← {first(prev)}
            </button>
          )}
          {next && (
            <button className="pill hero-next" onClick={() => switchTo(next.id)}>
              {first(next)} →
            </button>
          )}
          <button className="pill hero-family" onClick={goFamily}>
            ← Back to the family
          </button>
          <button className="pill hero-scroll" onClick={readOn}>
            {isYou ? "Your story" : `${first(focus)}'s story`} <span aria-hidden>↓</span>
          </button>
          <button className="hero-discover" onClick={readOn}>
            <span className="dot" aria-hidden>↓</span>
            Discover {first(focus)}
          </button>
        </div>
      </div>
        <div className="ps-spacer" aria-hidden />
        <PersonStory
          key={focusId}
          data={data}
          personId={focusId}
          youId={youId}
          canUpload={canUpload}
          onSwitch={switchTo}
          onBack={goFamily}
        />
      </div>

      <V2Nav active="lineage" signedIn={signedIn} />

    </div>
  );
}

function Card({
  node,
  person,
  isRoot,
  isYou,
  hovered,
  onHover,
  onOpen,
}: {
  node: Placed;
  person: Person;
  isRoot: boolean;
  isYou: boolean;
  hovered: boolean;
  onHover: (on: boolean) => void;
  onOpen: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rel = isRoot ? (isYou ? "You" : "Starting point") : node.rel;
  const igbo = igboWord(node.rel);
  const tilt = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -10}deg`);
    el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
  };
  return (
    <div
      ref={ref}
      data-id={node.id}
      className={`card${isRoot ? " focus" : ""}${hovered ? " hovered" : ""}${node.gen <= -2 ? " elder" : ""}`}
      style={{ left: node.x - CARD_W / 2, top: node.y - CARD_H / 2, width: CARD_W }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(true)}
      onPointerLeave={() => {
        onHover(false);
        ref.current?.style.setProperty("--rx", "0deg");
        ref.current?.style.setProperty("--ry", "0deg");
      }}
      onPointerMove={tilt}
    >
      <button className="card-frame" style={{ height: CARD_H }} onClick={onOpen} aria-label={`Open ${person.displayName}`}>
        <Figure person={person} archive={node.gen <= -2} />
        <span className="card-plus" aria-hidden>+</span>
      </button>
      <div className="card-label">
        <b>{first(person)}</b> {rel && <span>· {rel}</span>}
      </div>
      <div className={`card-info ${node.x < 0 ? "to-left" : "to-right"}`} aria-hidden={!hovered}>
        <div className="ci-name">{person.displayName.split(" ").slice(0, 2).join(" ")}</div>
        <div className="ci-meta">
          {[rel, igbo, person.birth.precision === "exact" ? `born ${formatDate(person.birth).replace(/ \d{4}$/, "")}` : ""]
            .filter(Boolean)
            .join(" · ")}
        </div>
        <div className="ci-go">Click to step in →</div>
      </div>
    </div>
  );
}
