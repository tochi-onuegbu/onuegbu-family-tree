import { redirect } from "next/navigation";
import { canEditAll, getFamily, getViewer } from "@/lib/store";
import { supabaseServer } from "@/lib/supabase/server";
import { V2Nav } from "@/components/atlas/V2Nav";
import { Figure, assignPalettes } from "@/components/atlas/Figure";
import { first } from "@/components/atlas/util";
import { sortByAge } from "@/lib/family";
import { InviteRow } from "./InviteRow";
import { removeInvite } from "./actions";
import "@/components/atlas/atlas.css";

export const dynamic = "force-dynamic";

// Owner screen: attach each person's email to their card so signing in
// links them to it.
export default async function MembersPage() {
  const viewer = await getViewer();
  if (!canEditAll(viewer)) redirect("/");
  const sb = await supabaseServer();
  const [data, { data: invites }, { data: members }] = await Promise.all([
    getFamily(),
    sb.from("invite").select("email, role, person_id"),
    sb.from("member").select("person_id"),
  ]);
  const joined = new Set((members ?? []).map((m) => m.person_id));
  const people = sortByAge(data.people);
  assignPalettes(data.people.map((p) => p.id));
  return (
    <div className="v2 v2-page members">
      <V2Nav active="members" signedIn admin />
      <header className="photos-head">
        <div className="eyebrow-t">Family members</div>
        <h1 className="v2-title">
          Who can <i>sign in</i>
        </h1>
        <p className="v2-lead">
          Add the email each person signs in with. When they sign in, the site opens on their own card and labels everyone
          from their side of the family.
        </p>
      </header>
      <ul className="m-list">
        {people.map((p) => {
          const inv = (invites ?? []).find((i) => i.person_id === p.id);
          return (
            <li key={p.id} className="m-row">
              <span className="m-thumb"><Figure person={p} /></span>
              <div className="m-who">
                <b>{first(p)}</b>
                <small>{p.displayName}</small>
                {joined.has(p.id) ? <span className="m-tag on">Signed in</span> : inv ? <span className="m-tag">Invited</span> : null}
              </div>
              {viewer?.personId === p.id ? (
                <span className="m-you">You <i>·</i> {viewer.role === "owner" ? "Owner" : "Admin"}, full access</span>
              ) : joined.has(p.id) && !inv ? (
                <span className="m-msg">Linked to their account</span>
              ) : (
                <InviteRow personId={p.id} email={inv?.email} role={inv?.role} />
              )}
              {inv && !joined.has(p.id) && viewer?.personId !== p.id && (
                <form action={removeInvite}>
                  <input type="hidden" name="email" value={inv.email} />
                  <button className="m-remove" aria-label={`Remove ${first(p)}'s email`}>Remove</button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
