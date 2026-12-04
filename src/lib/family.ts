import type { FamilyData, FuzzyDate, Person } from "./types";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

export function formatDate(d: FuzzyDate | undefined): string {
  if (!d || !d.value || d.precision === "unknown") return "Date unknown";
  const [y, m, day] = d.value.split("-").map(Number);
  const prefix = d.qualifier === "on" ? "" : `${d.qualifier} `;
  if (d.precision === "exact") return `${prefix}${day} ${MONTHS[m - 1]} ${y}`;
  if (d.precision === "month") return `${prefix}${MONTHS[m - 1]} ${y}`;
  if (d.precision === "decade") return `${prefix}the ${Math.floor(y / 10) * 10}s`;
  return `${prefix}${y}`;
}

export function birthYear(p: Person): number | null {
  return p.birth.value ? Number(p.birth.value.slice(0, 4)) : null;
}

export function nameOf(p: Person, type: string) {
  return p.names.filter((n) => n.type === type).map((n) => n.value);
}

export function parentsOf(data: FamilyData, id: string) {
  const ids = data.parentLinks.filter((l) => l.childId === id).map((l) => l.parentId);
  return data.people.filter((p) => ids.includes(p.id));
}

export function childrenOf(data: FamilyData, id: string) {
  const ids = new Set(data.parentLinks.filter((l) => l.parentId === id).map((l) => l.childId));
  return sortByAge(data.people.filter((p) => ids.has(p.id)));
}

export function partnersOf(data: FamilyData, id: string) {
  const ids = data.unions
    .filter((u) => u.partnerIds.includes(id))
    .map((u) => u.partnerIds.find((x) => x !== id)!);
  return data.people.filter((p) => ids.includes(p.id));
}

/** Full siblings share both parents; this handles half siblings too. */
export function siblingsOf(data: FamilyData, id: string) {
  const mine = new Set(parentsOf(data, id).map((p) => p.id));
  if (mine.size === 0) return [];
  const sibs = data.people.filter((p) => {
    if (p.id === id) return false;
    return parentsOf(data, p.id).some((pp) => mine.has(pp.id));
  });
  return sortByAge(sibs);
}

export function sortByAge(people: Person[]) {
  return [...people].sort((a, b) => (a.birth.value ?? "9999").localeCompare(b.birth.value ?? "9999"));
}

export function initials(p: Person) {
  const parts = p.displayName.split(" ");
  return (parts[0][0] + (parts.at(-1)?.[0] ?? "")).toUpperCase();
}
