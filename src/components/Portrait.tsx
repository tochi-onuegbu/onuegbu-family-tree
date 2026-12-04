import type { Person } from "@/lib/types";
import { initials } from "@/lib/family";

export function Portrait({ person, size = 88 }: { person: Person; size?: number }) {
  return (
    <div className="portrait" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {person.portrait ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={person.portrait} alt={`Portrait of ${person.displayName}`} />
      ) : (
        <span aria-label={`No portrait yet for ${person.displayName}`}>{initials(person)}</span>
      )}
    </div>
  );
}
