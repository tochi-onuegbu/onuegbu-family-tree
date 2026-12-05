import type { FamilyData } from "@/lib/types";
import { CARD_H, CARD_W, type Placed } from "./layout";

// Hairline links between people: a fine line joins a couple, and from its
// midpoint soft curves fall to each of their children. The lines draw
// themselves in as the camera pulls back, and light up around whoever you hover.

interface Link {
  key: string;
  d: string;
  ids: string[];
  kind: "couple" | "child";
}

export function familyLinks(data: FamilyData, nodes: Placed[]) {
  const at = new Map(nodes.map((n) => [n.id, n]));
  const groups = new Map<string, { parents: Placed[]; kids: Placed[] }>();
  for (const n of nodes) {
    const ps = data.parentLinks
      .filter((l) => l.childId === n.id && at.has(l.parentId))
      .map((l) => at.get(l.parentId)!)
      .sort((a, b) => a.x - b.x);
    if (!ps.length) continue;
    const key = ps.map((p) => p.id).join("+");
    const g = groups.get(key) ?? { parents: ps, kids: [] };
    g.kids.push(n);
    groups.set(key, g);
  }
  // Couples with no children here still get their line.
  for (const u of data.unions) {
    const [a, b] = u.partnerIds.map((id) => at.get(id));
    if (!a || !b) continue;
    const ps = [a, b].sort((x, y) => x.x - y.x);
    const key = ps.map((p) => p.id).join("+");
    if (!groups.has(key)) groups.set(key, { parents: ps, kids: [] });
  }

  const links: Link[] = [];
  const joints: { key: string; x: number; y: number; ids: string[] }[] = [];
  const ends: { key: string; x: number; y: number; ids: string[] }[] = [];
  for (const [key, { parents, kids }] of groups) {
    const ids = [...parents.map((p) => p.id), ...kids.map((k) => k.id)];
    let jx: number;
    let jy: number;
    if (parents.length >= 2) {
      const [a, b] = parents;
      const x1 = a.x + CARD_W / 2 + 6;
      const x2 = b.x - CARD_W / 2 - 6;
      links.push({ key: `c-${key}`, d: `M ${x1} ${a.y} L ${x2} ${b.y}`, ids: parents.map((p) => p.id), kind: "couple" });
      jx = (x1 + x2) / 2;
      jy = (a.y + b.y) / 2;
    } else {
      jx = parents[0].x;
      jy = parents[0].y + CARD_H / 2 + 44;
    }
    if (kids.length || parents.length >= 2) joints.push({ key, x: jx, y: jy, ids });
    if (!kids.length) continue;
    // A short stem drops between the parents to just below their names, then
    // the line fans out to each child, so nothing crosses a face or a name.
    // Clean right angles with soft corners: a stem drops from the couple to a
    // rail just below their names, and from the rail one line drops to each child.
    const busY = Math.max(...parents.map((p) => p.y)) + CARD_H / 2 + 62;
    const R = 18;
    links.push({ key: `s-${key}`, d: `M ${jx} ${jy} V ${busY}`, ids, kind: "child" });
    for (const k of kids) {
      const ky = k.y - CARD_H / 2 - 16;
      const dx = k.x - jx;
      const r = Math.min(R, Math.abs(dx) / 2, (ky - busY) / 2);
      const d =
        Math.abs(dx) < 1
          ? `M ${jx} ${busY} V ${ky}`
          : `M ${jx} ${busY} H ${k.x - Math.sign(dx) * r} Q ${k.x} ${busY} ${k.x} ${busY + r} V ${ky}`;
      links.push({ key: `k-${key}-${k.id}`, d, ids: [...parents.map((p) => p.id), k.id], kind: "child" });
      ends.push({ key: `e-${key}-${k.id}`, x: k.x, y: ky, ids: [...parents.map((p) => p.id), k.id] });
    }
  }
  return { links, joints, ends };
}

export function Links({ data, nodes, hovered }: { data: FamilyData; nodes: Placed[]; hovered: string | null }) {
  const { links, joints, ends } = familyLinks(data, nodes);
  const on = (ids: string[]) => (hovered && ids.includes(hovered) ? " on" : hovered ? " off" : "");
  return (
    <svg className="links" width="1" height="1" aria-hidden>
      {links.map((l) => (
        <path key={l.key} d={l.d} pathLength={1} className={`${l.kind}${on(l.ids)}`} />
      ))}
      {joints.map((j) => (
        <circle key={j.key} cx={j.x} cy={j.y} r={4} className={`joint${on(j.ids)}`} />
      ))}
      {ends.map((e) => (
        <circle key={e.key} cx={e.x} cy={e.y} r={2.5} className={`end${on(e.ids)}`} />
      ))}
    </svg>
  );
}
