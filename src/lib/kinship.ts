import type { FamilyData, Person } from "./types";
import { parentsOf, partnersOf } from "./family";

// How is `toId` related to `fromId`? Works for anyone in the graph, so the
// whole wall can be labelled from whoever is signed in: "Sister", "Cousin",
// "Aunt", "Grandmother", "Sister-in-law"...

type G = Person["gender"];
const pick = (g: G, f: string, m: string, n: string) => (g === "female" ? f : g === "male" ? m : n);
const greats = (n: number) => (n <= 0 ? "" : n === 1 ? "Great-" : `${n}× great-`);
const ORD = ["", "", "Second", "Third", "Fourth", "Fifth", "Sixth"];
const TIMES = ["", "once", "twice", "three times", "four times"];

/** Every ancestor with its distance (1 = parent), plus the person at 0. */
function ancestors(data: FamilyData, id: string) {
  const out = new Map<string, number>([[id, 0]]);
  const queue = [id];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const p of parentsOf(data, cur)) {
      if (out.has(p.id)) continue;
      out.set(p.id, out.get(cur)! + 1);
      queue.push(p.id);
    }
  }
  return out;
}

/** Blood relationship word, or null if they share no ancestor. */
function blood(data: FamilyData, fromId: string, to: Person): string | null {
  const a = ancestors(data, fromId);
  const b = ancestors(data, to.id);
  let up = Infinity;
  let down = Infinity;
  for (const [id, da] of a) {
    const db = b.get(id);
    if (db !== undefined && da + db < up + down) [up, down] = [da, db];
  }
  if (!Number.isFinite(up)) return null;
  const g = to.gender;
  if (up === 0 && down === 0) return "";
  if (down === 0) {
    // They are my ancestor.
    if (up === 1) return pick(g, "Mother", "Father", "Parent");
    return greats(up - 2) + (greats(up - 2) ? pick(g, "grandmother", "grandfather", "grandparent") : pick(g, "Grandmother", "Grandfather", "Grandparent"));
  }
  if (up === 0) {
    // They descend from me.
    if (down === 1) return pick(g, "Daughter", "Son", "Child");
    return greats(down - 2) + (greats(down - 2) ? pick(g, "granddaughter", "grandson", "grandchild") : pick(g, "Granddaughter", "Grandson", "Grandchild"));
  }
  if (up === 1 && down === 1) return pick(g, "Sister", "Brother", "Sibling");
  if (up === 1) {
    const pre = greats(down - 2);
    return pre + (pre ? pick(g, "niece", "nephew", "niece or nephew") : pick(g, "Niece", "Nephew", "Niece or nephew"));
  }
  if (down === 1) {
    const pre = greats(up - 2);
    return pre + (pre ? pick(g, "aunt", "uncle", "aunt or uncle") : pick(g, "Aunt", "Uncle", "Aunt or uncle"));
  }
  const degree = Math.min(up, down) - 1;
  const removed = Math.abs(up - down);
  const base = degree === 1 ? "Cousin" : `${ORD[degree] ?? `${degree}th`} cousin`;
  return removed ? `${base}, ${TIMES[removed] ?? `${removed} times`} removed` : base;
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function kinship(data: FamilyData, fromId: string, toId: string): string {
  if (fromId === toId) return "";
  const byId = new Map(data.people.map((p) => [p.id, p]));
  const to = byId.get(toId);
  if (!to) return "";
  const g = to.gender;

  if (partnersOf(data, fromId).some((p) => p.id === toId)) return pick(g, "Wife", "Husband", "Partner");

  const direct = blood(data, fromId, to);
  if (direct !== null) return direct;

  // Married to one of my blood relatives.
  for (const partner of partnersOf(data, toId)) {
    const via = blood(data, fromId, partner);
    if (via === null || via === "") continue;
    if (/^(Mother|Father|Parent)$/.test(via)) return pick(g, "Stepmother", "Stepfather", "Stepparent");
    if (/^(Sister|Brother|Sibling)$/.test(via)) return pick(g, "Sister-in-law", "Brother-in-law", "Sibling-in-law");
    if (/^(Daughter|Son|Child)$/.test(via)) return pick(g, "Daughter-in-law", "Son-in-law", "Child-in-law");
    if (/aunt|uncle/i.test(via)) return via.replace(/Aunt or uncle|Aunt|Uncle/i, pick(g, "Aunt", "Uncle", "Aunt or uncle")) + " (by marriage)";
    return `${via} (by marriage)`;
  }

  // Blood relative of my partner.
  for (const mine of partnersOf(data, fromId)) {
    const via = blood(data, mine.id, to);
    if (via === null || via === "") continue;
    if (/^(Mother|Father|Parent)$/.test(via)) return pick(g, "Mother-in-law", "Father-in-law", "Parent-in-law");
    if (/^(Sister|Brother|Sibling)$/.test(via)) return pick(g, "Sister-in-law", "Brother-in-law", "Sibling-in-law");
    return `${via} by marriage`;
  }

  return "Relative";
}

/** "Your sister", "Your cousin", for sentences. */
export const yourKin = (word: string) => (word ? `Your ${lower(word)}` : "");
