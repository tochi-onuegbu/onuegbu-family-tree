import type { FamilyData, Person } from "@/lib/types";
import { childrenOf, parentsOf, partnersOf, sortByAge } from "@/lib/family";

// Places everyone connected to the focus person on a flat "gallery wall":
// older generations above, younger below, Mum's side to the left and Dad's
// side (the shared surname) to the right. No lines are drawn; the position
// itself tells you how people are related.

export const CARD_W = 200;
export const CARD_H = 250;
const GAP_X = 90;
const ROW_Y = 400;

export interface Placed {
  id: string;
  x: number; // card centre, world units
  y: number;
  gen: number;
  side: number; // -1 left (Mum's side), 1 right (Dad's side), 0 centre
  rel: string;
}

export interface AtlasLayout {
  nodes: Placed[];
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  leftLabel?: string;
  rightLabel?: string;
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const surname = (p: Person) => p.names.find((n) => n.type === "surname")?.value;

function word(gen: number, g: Person["gender"], kind: "line" | "partner" | "sibling") {
  if (kind === "partner") return "Partner";
  if (kind === "sibling") return g === "female" ? "Sister" : g === "male" ? "Brother" : "Sibling";
  if (gen === -1) return g === "female" ? "Mother" : g === "male" ? "Father" : "Parent";
  if (gen === -2) return g === "female" ? "Grandmother" : g === "male" ? "Grandfather" : "Grandparent";
  if (gen < -2) return "Ancestor";
  if (gen === 1) return g === "female" ? "Daughter" : g === "male" ? "Son" : "Child";
  if (gen === 2) return "Grandchild";
  return "Relative";
}

export function layoutAtlas(data: FamilyData, focusId: string): AtlasLayout {
  const byId = new Map(data.people.map((p) => [p.id, p]));
  const gen = new Map<string, number>([[focusId, 0]]);
  const side = new Map<string, number>([[focusId, 0]]);
  const rel = new Map<string, string>();
  const directLine = new Set<string>([focusId]);
  const queue = [focusId];

  while (queue.length) {
    const id = queue.shift()!;
    const g = gen.get(id)!;
    const s = side.get(id)!;
    const parents = parentsOf(data, id);
    // Order parents: the one sharing the child's surname goes right.
    const childSurname = byId.get(id) ? surname(byId.get(id)!) : undefined;
    const ordered = [...parents].sort((a, b) => {
      const sa = surname(a) && surname(a) === childSurname ? 1 : 0;
      const sb = surname(b) && surname(b) === childSurname ? 1 : 0;
      return sa - sb || a.id.localeCompare(b.id);
    });
    ordered.forEach((p, i) => {
      if (gen.has(p.id)) return;
      gen.set(p.id, g - 1);
      side.set(p.id, s !== 0 ? s : ordered.length === 1 ? 0 : i === 0 ? -1 : 1);
      if (directLine.has(id)) directLine.add(p.id);
      queue.push(p.id);
    });
    for (const c of childrenOf(data, id)) {
      if (gen.has(c.id)) continue;
      gen.set(c.id, g + 1);
      side.set(c.id, s);
      if (directLine.has(id) && g >= 0) directLine.add(c.id);
      queue.push(c.id);
    }
    for (const p of partnersOf(data, id)) {
      if (gen.has(p.id)) continue;
      gen.set(p.id, g);
      side.set(p.id, s);
      queue.push(p.id);
    }
  }

  // Relationship words, relative to the focus person.
  const focusParents = new Set(parentsOf(data, focusId).map((p) => p.id));
  const focusPartners = new Set(partnersOf(data, focusId).map((p) => p.id));
  for (const [id, g] of gen) {
    const p = byId.get(id)!;
    if (id === focusId) rel.set(id, "");
    else if (focusPartners.has(id)) rel.set(id, word(0, p.gender, "partner"));
    else if (g === 0 && parentsOf(data, id).some((pp) => focusParents.has(pp.id))) rel.set(id, word(0, p.gender, "sibling"));
    else if (directLine.has(id)) rel.set(id, word(g, p.gender, "line"));
    else rel.set(id, g < 0 ? "Family elder" : "Relative");
  }

  // Rows, starting from the focus row and working outwards.
  const rows = new Map<number, string[]>();
  for (const [id, g] of gen) rows.set(g, [...(rows.get(g) ?? []), id]);
  const x = new Map<string, number>();
  const S = CARD_W + GAP_X;

  const settle = (ids: string[], hint: Map<string, number>) => {
    const sorted = [...ids].sort((a, b) => hint.get(a)! - hint.get(b)! || a.localeCompare(b));
    const pos: number[] = [];
    sorted.forEach((id, i) => {
      const h = hint.get(id)!;
      pos.push(i === 0 ? h : Math.max(h, pos[i - 1] + S));
    });
    const shift = sorted.reduce((t, id, i) => t + hint.get(id)! - pos[i], 0) / sorted.length;
    sorted.forEach((id, i) => x.set(id, pos[i] + shift));
  };

  // Focus row: siblings by age, focus fixed at 0, partners next to their person.
  const row0 = rows.get(0) ?? [focusId];
  const core = sortByAge(row0.filter((id) => !focusPartners.has(id)).map((id) => byId.get(id)!)).map((p) => p.id);
  const fi = core.indexOf(focusId);
  const ordered0 = [...core];
  ordered0.splice(fi + 1, 0, ...[...focusPartners].filter((id) => gen.get(id) === 0));
  const f0 = ordered0.indexOf(focusId);
  ordered0.forEach((id, i) => x.set(id, (i - f0) * S));

  const gens = [...rows.keys()];
  const minG = Math.min(...gens);
  const maxG = Math.max(...gens);
  for (let g = -1; g >= minG; g--) {
    const hint = new Map<string, number>();
    for (const id of rows.get(g)!) {
      const kids = childrenOf(data, id).filter((c) => x.has(c.id) && gen.get(c.id) === g + 1);
      const base = kids.length ? kids.reduce((t, c) => t + x.get(c.id)!, 0) / kids.length : 0;
      const coParents = kids.length ? parentsOf(data, kids[0].id).length : 1;
      const s = side.get(id) ?? 0;
      const own = coParents > 1 ? (s < 0 ? -1 : 1) * (S / 2 + 20) : 0;
      // Couples whose sides are equal (grandparents) still need a left/right.
      const order = coParents > 1 && kids.length ? (parentsOf(data, kids[0].id).findIndex((p) => p.id === id) === 0 ? -1 : 1) : 0;
      hint.set(id, base + (own !== 0 && g < -1 ? order * (S / 2 + 20) : own));
    }
    settle(rows.get(g)!, hint);
  }
  for (let g = 1; g <= maxG; g++) {
    const hint = new Map<string, number>();
    for (const id of rows.get(g)!) {
      const ps = parentsOf(data, id).filter((p) => x.has(p.id));
      hint.set(id, ps.length ? ps.reduce((t, p) => t + x.get(p.id)!, 0) / ps.length : 0);
    }
    settle(rows.get(g)!, hint);
  }

  const nodes: Placed[] = [...gen.entries()].map(([id, g]) => ({
    id,
    gen: g,
    side: side.get(id) ?? 0,
    rel: rel.get(id) ?? "",
    x: x.get(id) ?? 0,
    // A little unevenness makes it read like a hung gallery wall, not a chart.
    y: g * ROW_Y + (id === focusId ? 0 : (hash(id) % 50) - 25),
  }));

  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const bounds = {
    minX: Math.min(...xs) - CARD_W / 2,
    maxX: Math.max(...xs) + CARD_W / 2,
    minY: Math.min(...ys) - CARD_H / 2,
    maxY: Math.max(...ys) + CARD_H / 2 + 50,
  };

  const lineageName = (id: string) => data.lineages.find((l) => l.id === id)?.name;
  const parentsPlaced = nodes.filter((n) => focusParents.has(n.id));
  const left = parentsPlaced.find((n) => n.side < 0);
  const right = parentsPlaced.find((n) => n.side > 0);
  return {
    nodes,
    bounds,
    leftLabel: left ? lineageName(byId.get(left.id)!.lineageIds[0]) : undefined,
    rightLabel: right ? lineageName(byId.get(right.id)!.lineageIds[0]) : undefined,
  };
}
