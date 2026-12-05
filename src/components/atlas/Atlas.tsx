"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FamilyData, Person } from "@/lib/types";
import { parentsOf } from "@/lib/family";
import { CARD_H, CARD_W, layoutAtlas, type Placed } from "./layout";
import { assignPalettes, Figure } from "./Figure";
import { PersonStory } from "./PersonStory";
import { Links } from "./Links";
import { V2Nav } from "./V2Nav";
import { kinship, yourKin } from "@/lib/kinship";
import { ageOf, first, igboWord } from "./util";

const surname = (p: Person) => p.names.find((n) => n.type === "surname" || n.type === "married_surname")?.value;

// The family atlas. It opens on the starting person, framed like an
// exhibition photograph. Scrolling (or pinching) pulls the camera back,
// Google Earth style, until the whole family hangs on one wall; scrolling
// the other way, or clicking anyone, flies into their frame. "Discover"
// rolls their story up from below the frame.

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
  admin?: boolean;
  /** People whose pages this viewer may edit. */
  editable?: string[];
  member?: { userId: string; name: string } | null;
  /** Open zoomed out on the whole family (the Lineage tab) instead of on one person. */
  startOnFamily?: boolean;
}

// A slow, eased scroll (the browser's own "smooth" is quick and uneven, esp. in Safari).
function glide(el: HTMLElement, to: number, ms: number) {
  const from = el.scrollTop;
  const d = to - from;
  if (Math.abs(d) < 2) return;
  const t0 = performance.now();
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / ms);
    el.scrollTop = from + d * ease(t);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function Atlas({ data, startId, youId, canUpload, signedIn, admin, editable = [], member = null, startOnFamily = false }: Props) {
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
  const cam = useRef({ z: startOnFamily ? 1 : 0, zt: startOnFamily ? 1 : 0, px: 0, py: 0, pxt: 0, pyt: 0, s: 1, fx: NaN, fy: NaN });
  const dragged = useRef(false);
  const focusNode = layout.nodes.find((n) => n.id === focusId) ?? layout.nodes[0];
  const focusRef = useRef(focusNode);
  focusRef.current = focusNode;
  // Reading someone's story below their frame: the page scrolls normally.
  const reading = () => cam.current.zt === 0 && cam.current.z < 0.08 && (scrollRef.current?.scrollTop ?? 0) > 0;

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
      // The point the camera dives toward glides when the target person changes.
      const tf = focusRef.current;
      if (Number.isNaN(c.fx) || c.z <= 0.001) [c.fx, c.fy] = [tf.x, tf.y];
      c.fx += (tf.x - c.fx) * k;
      c.fy += (tf.y - c.fy) * k;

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
        const cx = lerp(c.fx, ocx, u) - c.px;
        const cy = lerp(c.fy, ocy, u) - c.py;
        c.s = s;
        world.style.transform = `translate(${vw / 2 - cx * s}px, ${vh / 2 - cy * s}px) scale(${s})`;
        world.style.setProperty("--inv", String(1 / s));
        root.style.setProperty("--z", c.z.toFixed(4));
        root.dataset.mode = c.z < 0.08 ? "hero" : c.z > 0.85 ? "atlas" : "travel";
        { const sc = scrollRef.current; root.style.setProperty("--read", sc ? Math.min(1, sc.scrollTop / Math.max(1, sc.clientHeight)).toFixed(3) : "0"); }
        if ((scrollRef.current?.scrollTop ?? 0) > 0) root.dataset.reading = "";
        else delete root.dataset.reading;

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
      if (reading()) return; // native scroll through their story
      e.preventDefault();
      const c = cam.current;
      const d = e.ctrlKey ? e.deltaY * 0.012 : e.deltaY * 0.0016;
      // Zooming in from the wall lands on the person nearest the pointer.
      if (d < 0 && c.zt > 0.5 && c.zt + d <= 0.5) aimAt(e.clientX, e.clientY);
      zoomTo(c.zt + d);
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && c.z > 0.6) c.pxt -= e.deltaX / c.s;
    };
    const pts = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0 };
    let pinch = 0;
    const down = (e: PointerEvent) => {
      if (reading() || (e.target as HTMLElement).closest("button, a")) return;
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
        if (pinch) zoomTo(c.zt - Math.log(d / pinch) * 0.9);
        pinch = d;
        return;
      }
      if (c.zt < 0.9) {
        // Before the family is fully revealed, dragging up pulls the camera back.
        zoomTo(c.zt - dy * 0.0035);
      } else {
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
      if ((e.target as HTMLElement).closest?.("input, textarea, select, [contenteditable]")) return;
      if (reading()) {
        if (e.key === "Escape") goFamily(true);
        return;
      }
      const c = cam.current;
      if (["ArrowDown", "PageDown", "-", " "].includes(e.key)) zoomTo(c.zt + 0.25);
      else if (["ArrowUp", "PageUp", "+", "="].includes(e.key)) zoomTo(c.zt - 0.25);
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
  const toYou = youId && !isYou ? yourKin(kinship(data, youId, focusId)) : "";
  const root = byId.get(startId)!;
  const rootIsYou = youId === startId;
  const familyName = surname(root) ?? surname(focus) ?? "Family";

  // Pick who to fly into when zooming in: the card nearest the pointer.
  const aimAt = (x: number, y: number) => {
    let best: string | null = null;
    let bd = Infinity;
    worldRef.current?.querySelectorAll<HTMLElement>(".card").forEach((el) => {
      const r = el.querySelector(".card-frame")!.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
      if (d < bd) [bd, best] = [d, el.dataset.id!];
    });
    if (best && best !== focusRef.current.id) {
      const c = cam.current;
      c.pxt = c.pyt = 0;
      setFocusId(best);
    }
  };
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
  const goFamily = (fromBottom?: unknown) => {
    const sc = scrollRef.current;
    const root = rootRef.current;
    // Deep in the story (the button at the bottom): don't roll all the way
    // back up. Fade the page away and pull straight out to the family.
    if (fromBottom === true && sc && root && sc.scrollTop > sc.clientHeight) {
      root.dataset.leaving = "";
      setTimeout(() => {
        sc.scrollTop = 0;
        zoomTo(1);
        setTimeout(() => delete root.dataset.leaving, 650);
      }, 320);
      return;
    }
    if (sc && sc.scrollTop > 10) {
      glide(sc, 0, 900);
      setTimeout(() => zoomTo(1), 700);
    } else zoomTo(1);
  };
  const readOn = () => {
    const sc = scrollRef.current;
    if (sc) glide(sc, sc.clientHeight - 30, 1300);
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
          <button className="pill dark hero-family" onClick={() => goFamily()}>
            <span aria-hidden>←</span> Back to the family tree
          </button>
          <div className="hero-mark left">{familyName}</div>
          <div className="hero-mark right">Lineage</div>
          <div className="hero-title">
          <h1 className="hero-name" style={{ ["--len" as string]: Math.max(first(focus).length, 5) }}>
            {first(focus)}
          </h1>
          <p className="hero-sub">
            {focus.displayName}
            <br />
            <span>
              {toYou && `${toYou} · `}
              {parents.length > 0 && `Child of ${parents.map(first).join(" and ")}`}
              {parents.length > 0 && age !== null && " · "}
              {age !== null && age}
              {focus.birthplace && ` · Born in ${focus.birthplace}`}
            </span>
          </p>
          </div>
          {prev && (
            <div className="hero-side left">
              <button className="pill hero-prev" onClick={() => switchTo(prev.id)}>
                ← {first(prev)}
              </button>
            </div>
          )}
          {next && (
            <div className="hero-side right">
              <button className="pill hero-next" onClick={() => switchTo(next.id)}>
                {first(next)} →
              </button>
            </div>
          )}
          <button className="hero-discover" onClick={readOn}>
            <span className="dot" aria-hidden>↓</span>
            <span>
              Click to discover <b>{first(focus)}</b>
            </span>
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
          canEdit={editable.includes(focusId)}
          member={member}
          onSwitch={switchTo}
          onBack={() => goFamily(true)}
        />
      </div>

      <V2Nav active="lineage" signedIn={signedIn} admin={admin} onLineage={() => goFamily(true)} />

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
      </button>
      <div className="card-label">
        <b>{first(person)}</b> {rel && <span>· {rel}</span>}
      </div>
      <div className={`card-info ${node.x < 0 ? "to-left" : "to-right"}`} aria-hidden={!hovered}>
        <div className="ci-name">{person.displayName.split(" ").slice(0, 2).join(" ")}</div>
        <div className="ci-meta">
          {[rel, igbo]
            .filter(Boolean)
            .join(" · ")}
        </div>
        <div className="ci-go">Click to step in →</div>
      </div>
    </div>
  );
}
