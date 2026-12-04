import Link from "next/link";
import type { Person } from "@/lib/types";
import { formatDate } from "@/lib/family";
import { Portrait } from "./Portrait";

export function PersonCard({ person, note }: { person: Person; note?: string }) {
  const native = person.names.find((n) => n.type === "native")?.value;
  const first = person.displayName.split(" ")[0];
  return (
    <Link href={`/people/${person.id}`} className="person-card">
      <Portrait person={person} />
      <div className="pc-name">{person.displayName}</div>
      {native && native !== first && <div className="pc-sub">{native}</div>}
      <div className="pc-sub">{note ?? `Born ${formatDate(person.birth)}`}</div>
    </Link>
  );
}
