import type { Person } from "@/lib/types";

// What the family calls them: their nickname (Oma, Nwaeze) if they have one.
export const first = (p: Person) =>
  p.names.find((n) => n.type === "nickname")?.value ?? p.displayName.split(" ")[0];

export function ageOf(p: Person, now = new Date()) {
  if (!p.isLiving || !p.birth.value || p.birth.precision === "unknown") return null;
  const [y, m, d] = p.birth.value.split("-").map(Number);
  let age = now.getFullYear() - y;
  if (p.birth.precision === "exact" && (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d))) age--;
  return age;
}

export function igboWord(rel: string) {
  if (rel === "Mother") return "Nne";
  if (rel === "Father") return "Nna";
  if (rel === "Sister" || rel === "Brother" || rel === "Sibling") return "Nwanne";
  return "";
}

