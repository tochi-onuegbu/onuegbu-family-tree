import type { FamilyData } from "@/lib/types";
import { childrenOf } from "@/lib/family";
import { PersonCard } from "./PersonCard";

/**
 * Draws each union as a household: the two partners joined by a diamond,
 * with their children below. Fine for one or two generations; a dedicated
 * tree layout library takes over as the family grows (see the proposal).
 */
export function FamilyTree({ data }: { data: FamilyData }) {
  return (
    <div className="tree-scroll">
      {data.unions.map((u) => {
        const [a, b] = u.partnerIds.map((id) => data.people.find((p) => p.id === id)!);
        const kids = childrenOf(data, a.id).filter((k) =>
          data.parentLinks.some((l) => l.childId === k.id && l.unionId === u.id),
        );
        return (
          <div className="tree" key={u.id}>
            <div className="tree-couple">
              <PersonCard person={a} />
              <div className="tree-union" title="Union" />
              <PersonCard person={b} />
            </div>
            {kids.length > 0 && (
              <>
                <div className="tree-stem" />
                <div className="tree-children">
                  {kids.map((k) => (
                    <div className="tree-child" key={k.id}>
                      <PersonCard person={k} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
