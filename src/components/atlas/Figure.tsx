import type { Person } from "@/lib/types";

// A portrait, or until one is uploaded, a soft-focus stand-in figure in a
// colour that belongs to that person.
const PALETTES: [string, string, string][] = [
  ["#E9B98A", "#7A3B26", "#E8E2D6"],
  ["#9DB4C9", "#2E5473", "#F0E6D2"],
  ["#F1C48E", "#AE3908", "#1F3D63"],
  ["#C9D6B2", "#5E7A4A", "#EDE3CF"],
  ["#B9C6E4", "#3B4E8C", "#F2C14E"],
  ["#F3D9A4", "#C98A2B", "#2F6F6A"],
  ["#E6C3B8", "#8C4A3C", "#F3EBDD"],
];

const assigned = new Map<string, number>();
/** Give everyone in the family their own colour, in a stable order. */
export function assignPalettes(ids: string[]) {
  [...ids].sort().forEach((id, i) => assigned.set(id, i % PALETTES.length));
}

export function paletteFor(id: string) {
  if (assigned.has(id)) return PALETTES[assigned.get(id)!];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return PALETTES[Math.abs(h) % PALETTES.length];
}

export function Figure({ person, archive, label }: { person?: Person; archive?: boolean; label?: string }) {
  if (person?.portrait) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="fig-img" src={person.portrait} alt={`Portrait of ${person.displayName}`} draggable={false} />;
  }
  const [a, b, cloth] = paletteFor(person?.id ?? label ?? "x");
  return (
    <div
      className={`fig-ph${archive ? " archive" : ""}`}
      style={{ background: `linear-gradient(165deg, ${a}, ${b})`, ["--cloth" as string]: cloth }}
      role="img"
      aria-label={person ? `No portrait of ${person.displayName} yet` : label ?? "Photo to come"}
    >
      <span className="fig-shape" />
      {label && <span className="fig-label">{label}</span>}
    </div>
  );
}
