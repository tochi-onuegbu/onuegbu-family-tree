"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { FamilyData } from "@/lib/types";

const FamilyTree3D = dynamic(() => import("./FamilyTree3D"), {
  ssr: false,
  loading: () => <div className="tree3d" />,
});

/** 3D tree by default; the flat tree stays one tap away and is the fallback. */
export function TreeSwitcher({ data, flat }: { data: FamilyData; flat: React.ReactNode }) {
  const [view, setView] = useState<"3d" | "flat">("3d");
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = document.createElement("canvas");
    if (reduce || !(c.getContext("webgl2") || c.getContext("webgl"))) setView("flat");
  }, []);
  return (
    <>
      <div className="view-toggle" role="group" aria-label="Tree view">
        <button aria-pressed={view === "3d"} onClick={() => setView("3d")}>Living tree</button>
        <button aria-pressed={view === "flat"} onClick={() => setView("flat")}>Simple view</button>
      </div>
      {view === "3d" ? <FamilyTree3D data={data} /> : flat}
    </>
  );
}
