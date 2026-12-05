import { setSide } from "./actions";

// Which sides of the family this person sees. Auto follows their bloodline;
// a click cycles Auto → Always show → Hide.
const NEXT = { auto: "show", show: "hide", hide: "auto" } as const;
const HINT = {
  auto: "Follows their bloodline",
  show: "Always shown to them",
  hide: "Hidden from them",
};

export function SideChips({
  personId,
  lineages,
  access,
}: {
  personId: string;
  lineages: { id: string; name: string }[];
  access: Record<string, "show" | "hide">;
}) {
  return (
    <div className="m-sides">
      <span className="m-sides-label">Sees</span>
      {lineages.map((l) => {
        const a = (access[l.id] as "show" | "hide" | undefined) ?? "auto";
        return (
          <form key={l.id} action={setSide}>
            <input type="hidden" name="personId" value={personId} />
            <input type="hidden" name="lineageId" value={l.id} />
            <input type="hidden" name="access" value={NEXT[a]} />
            <button className={`m-side ${a}`} title={`${HINT[a]}. Click to change.`}>
              <span aria-hidden="true">{a === "show" ? "✓" : a === "hide" ? "✕" : "•"}</span>
              {l.name}
              <small>{a === "auto" ? "Auto" : a === "show" ? "Shown" : "Hidden"}</small>
            </button>
          </form>
        );
      })}
    </div>
  );
}
