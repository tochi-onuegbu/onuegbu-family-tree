import * as THREE from "three";
import type { FamilyData, Person } from "@/lib/types";

export type Placed = { person: Person; pos: THREE.Vector3; gen: number };

function generations(data: FamilyData) {
  const gen = new Map<string, number>();
  const parentsOf = (id: string) => data.parentLinks.filter((l) => l.childId === id).map((l) => l.parentId);
  const visit = (id: string, seen = new Set<string>()): number => {
    if (gen.has(id)) return gen.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const ps = parentsOf(id);
    const g = ps.length ? Math.max(...ps.map((p) => visit(p, seen))) + 1 : 0;
    gen.set(id, g);
    return g;
  };
  data.people.forEach((p) => visit(p.id));
  // partners share a generation
  data.unions.forEach((u) => {
    const g = Math.max(gen.get(u.partnerIds[0]) ?? 0, gen.get(u.partnerIds[1]) ?? 0);
    u.partnerIds.forEach((id) => gen.set(id, g));
  });
  return gen;
}

export function layout(data: FamilyData): Placed[] {
  const gen = generations(data);
  const byGen = new Map<number, Person[]>();
  data.people.forEach((p) => {
    const g = gen.get(p.id) ?? 0;
    byGen.set(g, [...(byGen.get(g) ?? []), p]);
  });
  const out: Placed[] = [];
  for (const [g, people] of byGen) {
    const sorted = [...people].sort((a, b) => (a.birth.value ?? "").localeCompare(b.birth.value ?? ""));
    sorted.forEach((person, i) => {
      if (g === 0) {
        // roots: spread on the ground, lineages on opposite sides
        const side = person.lineageIds.includes("onuegbu") ? -1 : 1;
        const sameSide = sorted.filter((p) => (p.lineageIds.includes("onuegbu") ? -1 : 1) === side);
        const k = sameSide.indexOf(person);
        out.push({ person, gen: g, pos: new THREE.Vector3(side * (6 + k * 3), 0.8, k * 2 - (sameSide.length - 1)) });
      } else {
        const r = 4 + g * 2.2;
        const a = (i / sorted.length) * Math.PI * 2 + g * 0.6;
        out.push({ person, gen: g, pos: new THREE.Vector3(Math.cos(a) * r, 5 + g * 5.5 + (i % 2) * 1.2, Math.sin(a) * r) });
      }
    });
  }
  return out;
}

