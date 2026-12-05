"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FamilyData, Person } from "@/lib/types";
import { formatDate, parentsOf } from "@/lib/family";
import { CARD_H, CARD_W, layoutAtlas, type Placed } from "./layout";
import { assignPalettes, Figure } from "./Figure";
import { PersonDetail } from "./PersonDetail";
import { Links } from "./Links";
import { ageOf, first, igboWord } from "./util";

const surname = (p: Person) => p.names.find((n) => n.type === "surname" || n.type === "married_surname")?.value;

// The family atlas. It opens zoomed right into the starting person, framed
// like an exhibition photograph. Scrolling (or pinching) pulls the camera
// back, Google Earth style, until the whole family hangs on one wall.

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
  const [open, setOpen] = useState<{ id: string; rect: DOMRect | null } | null>(null);
  const layout = useMemo(() => layoutAtlas(data, focusId), [data, focusId]);
  const byId = useMemo(() => new Map(data.people.map((p) => [p.id, p])), [data]);
  const focus = byId.get(focusId)!;
  assignPalettes(data.people.map((p) => p.id));

  const rootRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const cam = useRef({ z: 0, zt: 0, px: 0, py: 0, pxt: 0, pyt: 0, s: 1 });
  const openRef = useRef(false);
  openRef.current = !!open;
  const dragged = useRef(false);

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
        const cx = lerp(0, ocx, u) - c.px;
        const cy = lerp(0, ocy, u) - c.py;
        c.s = s;
        world.style.transform = `translate(${vw / 2 - cx * s}px, ${vh / 2 - cy * s}px) scale(${s})`;
        world.style.setProperty("--inv", String(1 / s));
        root.style.setProperty("--z", c.z.toFixed(4));
        root.dataset.mode = c.z < 0.08 ? "hero" : c.z > 0.85 ? "atlas" : "travel";

        if (hero) {
          const m = mobile ? 12 : 44;
          const t = smooth(0.0, 0.55, c.z);
          const cardX = vw / 2 - cx * s - (CARD_W * s) / 2;
          const cardY = vh / 2 - cy * s - (CARD_H * s) / 2;
          const x = lerp(m, cardX, t);
          const y = lerp(m, cardY, t);
          const w = lerp(vw - 2 * m, CARD_W * s, t);
          const h = lerp(vh - 2 * m, CARD_H * s, t);
          hero.style.transform = `translate(${x}px, ${y}px)`;
          hero.style.width = `${w}px`;
          hero.style.height = `${h}px`;
          const landed = t > 0.995;
          hero.style.visibility = landed ? "hidden" : "visible";
          // The hero frame *is* the focus card until it lands, so only one shows.
          const fc = world.querySelector<HTMLElement>(".card.focus");
          if (fc) fc.style.visibility = landed ? "visible" : "hidden";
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
      if (openRef.current) return;
      e.preventDefault();
      const c = cam.current;
      const d = e.ctrlKey ? e.deltaY * 0.012 : e.deltaY * 0.0016;
      zoomTo(c.zt + d);
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && c.z > 0.6) c.pxt -= e.deltaX / c.s;
    };
    const pts = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0 };
    let pinch = 0;
    const down = (e: PointerEvent) => {
      if (openRef.current || (e.target as HTMLElement).closest("button, a")) return;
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
      if (openRef.current) return;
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

  const row = layout.nodes.filter((n) => n.gen === 0).sort((a, b) => a.x - b.x);
  const idx = row.findIndex((n) => n.id === focusId);
  const prev = idx > 0 ? byId.get(row[idx - 1].id) : undefined;
  const next = idx >= 0 && idx < row.length - 1 ? byId.get(row[idx + 1].id) : undefined;
  const parents = parentsOf(data, focusId);
  const age = ageOf(focus);
  const isYou = youId === focusId;
  const familyName = surname(focus) ?? "Family";

  const openPerson = (id: string, el: HTMLElement | null) => {
    if (dragged.current) return;
    setHovered(null);
    setOpen({ id, rect: el?.querySelector(".card-frame")?.getBoundingClientRect() ?? null });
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
            isFocus={n.id === focusId}
            isYou={n.id === youId}
            hovered={hovered === n.id}
            onHover={(on) => setHovered(on ? n.id : (h) => (h === n.id ? null : h))}
            onOpen={(el) => openPerson(n.id, el)}
          />
        ))}
      </div>

      {/* Fixed UI over the wall */}
      <div className="atlas-ui">
        <p className="atlas-caption">
          A living collection of the {familyName} family. Every face is a doorway: scroll or drag to travel, click to step in.
        </p>
        <button className="pill dark atlas-here" onClick={() => zoomTo(0)}>
          {isYou ? "You are here" : "Starting with"}: {first(focus)} <span aria-hidden>◎</span>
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

      {/* The opening frame: the starting person, full bleed */}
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
            </span>
          </p>
          {prev && (
            <button className="pill hero-prev" onClick={() => setFocusId(prev.id)}>
              ← {first(prev)}
            </button>
          )}
          {next && (
            <button className="pill hero-next" onClick={() => setFocusId(next.id)}>
              {first(next)} →
            </button>
          )}
          <button className="pill hero-family" onClick={() => zoomTo(1)}>
            Family view <span aria-hidden>◎</span>
          </button>
          <button className="pill hero-scroll" onClick={() => zoomTo(1)}>
            Scroll to zoom out <span aria-hidden>↓</span>
          </button>
          <button className="hero-discover" onClick={() => setOpen({ id: focusId, rect: heroRef.current?.getBoundingClientRect() ?? null })}>
            <span className="dot" aria-hidden>↑</span>
            Discover {first(focus)}
          </button>
        </div>
      </div>

      <nav className="atlas-nav" aria-label="More">
        <Link href="/timeline">Timeline</Link>
        <Link href="/photos">Photos</Link>
        {signedIn ? youId && <Link href={`/people/${youId}`}>My page</Link> : <Link href="/login">Sign in</Link>}
      </nav>

      {open && (
        <PersonDetail
          key="detail"
          data={data}
          layout={layout}
          personId={open.id}
          origin={open.rect}
          youId={youId}
          canUpload={canUpload}
          onSwitch={(id) => setOpen({ id, rect: null })}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function Card({
  node,
  person,
  isFocus,
  isYou,
  hovered,
  onHover,
  onOpen,
}: {
  node: Placed;
  person: Person;
  isFocus: boolean;
  isYou: boolean;
  hovered: boolean;
  onHover: (on: boolean) => void;
  onOpen: (el: HTMLElement | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rel = isFocus ? (isYou ? "You" : "Starting point") : node.rel;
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
      className={`card${isFocus ? " focus" : ""}${hovered ? " hovered" : ""}${node.gen <= -2 ? " elder" : ""}`}
      style={{ left: node.x - CARD_W / 2, top: node.y - CARD_H / 2, width: CARD_W }}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(true)}
      onPointerLeave={() => {
        onHover(false);
        ref.current?.style.setProperty("--rx", "0deg");
        ref.current?.style.setProperty("--ry", "0deg");
      }}
      onPointerMove={tilt}
    >
      <button className="card-frame" style={{ height: CARD_H }} onClick={() => onOpen(ref.current)} aria-label={`Open ${person.displayName}`}>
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
