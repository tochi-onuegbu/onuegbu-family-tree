"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const ArrivalScene = dynamic(() => import("./ArrivalScene"), { ssr: false });

const CHAPTERS = [
  { at: 0.0, eyebrow: "Onuegbu Family House", title: "Nnọọ.", body: "Welcome home. Scroll to arrive." },
  { at: 0.22, eyebrow: "Chapter one · The land", title: "Every family begins somewhere.", body: "Red earth, palm trees, and the village our names come from." },
  { at: 0.45, eyebrow: "Chapter two · Two lineages", title: "Dad's line and Mum's line.", body: "Two families who met, married, and made us." },
  { at: 0.68, eyebrow: "Chapter three · The compound", title: "This is our compound.", body: "The iroko holds the family tree. The obi holds our stories." },
  { at: 0.88, eyebrow: "Chapter four · The obi", title: "Come inside.", body: "" },
];

function canUseWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Arrival({ children }: { children: React.ReactNode }) {
  const progress = useRef(0);
  const [p, setP] = useState(0);
  const [mode, setMode] = useState<"loading" | "3d" | "simple">("loading");
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setMode(!reduce && canUseWebGL() ? "3d" : "simple");
    const onScroll = () => {
      const el = track.current;
      if (!el) return;
      const max = el.offsetHeight - window.innerHeight;
      const v = Math.min(1, Math.max(0, window.scrollY / Math.max(1, max)));
      progress.current = v;
      setP(v);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  if (mode === "simple") {
    return <div className="arrival-simple">{children}</div>;
  }

  const current = [...CHAPTERS].reverse().find((c) => p >= c.at) ?? CHAPTERS[0];
  const showDoor = p > 0.9;

  return (
    <div ref={track} className="arrival-track">
      <div className="arrival-stage">
        {mode === "3d" && <ArrivalScene progress={progress} />}
        <div className="arrival-vignette" />
        <div className="arrival-copy" key={current.title}>
          <div className="eyebrow">{current.eyebrow}</div>
          <h1>{current.title}</h1>
          {current.body && <p>{current.body}</p>}
        </div>
        <div className={`arrival-door${showDoor ? " open" : ""}`}>{children}</div>
        <div className="arrival-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${p})` }} />
        </div>
        {p < 0.03 && <div className="arrival-hint">Scroll</div>}
      </div>
    </div>
  );
}
