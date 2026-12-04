import Link from "next/link";
import { notFound } from "next/navigation";
import { canEditAll, canUpload, loadForPage } from "@/lib/store";
import { NotInvited } from "@/components/NotInvited";
import { childrenOf, formatDate, parentsOf, partnersOf, siblingsOf } from "@/lib/family";
import type { NameType, Person } from "@/lib/types";
import { Portrait } from "@/components/Portrait";
import { PhotoForm, PortraitForm } from "@/components/UploadForms";

export const dynamic = "force-dynamic";

const NAME_LABELS: Record<NameType, string> = {
  native: "Igbo name",
  christian: "Christian name",
  title: "Title",
  nickname: "Known as",
  birth_surname: "Family name at birth",
  married_surname: "Married name",
  surname: "Family name",
};

function RelGroup({ title, igbo, people }: { title: string; igbo: string; people: Person[] }) {
  if (people.length === 0) return null;
  return (
    <div className="rel-group">
      <h4>{title} · <span className="igbo">{igbo}</span></h4>
      <div className="rel-list">
        {people.map((p) => (
          <Link key={p.id} href={`/people/${p.id}`} className="rel-item">
            <Portrait person={p} size={40} />
            <span>{p.displayName}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default async function PersonRoom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { viewer, data } = await loadForPage();
  if (!data) return viewer ? <NotInvited email={viewer.email} /> : null;
  const person = data.people.find((p) => p.id === id);
  if (!person) notFound();

  const first = person.displayName.split(" ")[0];
  const photos = data.media.filter((m) => m.personIds.includes(person.id));
  const stories = data.stories.filter((s) => s.personIds.includes(person.id));
  const lineages = data.lineages.filter((l) => person.lineageIds.includes(l.id));
  const kids = childrenOf(data, person.id);

  return (
    <>
      <section className="room-hero">
        <div className="wrap">
          <Portrait person={person} size={160} />
          <div>
            <div className="eyebrow">A room in the family house</div>
            <h1>{person.displayName}</h1>
            <div className="names-line">Born {formatDate(person.birth)}</div>
            <div style={{ marginTop: 10 }}>
              {lineages.map((l) => <span className="tag" key={l.id}>{l.name} line</span>)}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap room-grid">
          <div>
            <h2>Names</h2>
            <table className="names-table">
              <tbody>
                {person.names.map((n, i) => (
                  <tr key={i}>
                    <td>{NAME_LABELS[n.type]}</td>
                    <td>
                      <div className="value">{n.value}</div>
                      {n.type === "native" && (
                        <div className={n.meaning ? "" : "empty"}>
                          {n.meaning ?? "Meaning not added yet"}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h2 style={{ marginTop: 40 }}>Life</h2>
            <div className="timeline">
              <div className="tl-item">
                <div className="tl-date">{formatDate(person.birth)}</div>
                <div className="tl-title">Born</div>
              </div>
              {kids.map((k) => (
                <div className="tl-item" key={k.id}>
                  <div className="tl-date">{formatDate(k.birth)}</div>
                  <div className="tl-title">{k.displayName.split(" ")[0]} is born</div>
                </div>
              ))}
              {photos.filter((m) => m.date).map((m) => (
                <div className="tl-item photo" key={m.id}>
                  <div className="tl-date">{formatDate(m.date)}</div>
                  <div className="tl-title">{m.caption || "A photo"}</div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="tl-thumb" src={m.url} alt={m.caption || "Family photo"} />
                </div>
              ))}
            </div>

            <h2 style={{ marginTop: 40 }}>Photos</h2>
            {photos.length === 0 ? (
              <p className="empty">No photos of {first} yet.</p>
            ) : (
              <div className="gallery">
                {photos.map((m) => (
                  <figure className="photo-card" key={m.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.url} alt={m.caption || "Family photo"} />
                    <figcaption>
                      {m.caption || "Untitled"}
                      {m.date && <div className="who">{formatDate(m.date)}</div>}
                      {m.approved === false && <div className="pending-tag">Waiting for approval</div>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}

            <h2 style={{ marginTop: 40 }}>Stories</h2>
            {stories.length === 0 ? (
              <p className="empty">
                No stories yet. Ask someone who knows {first} well for one: how they got their name,
                a favourite memory, a lesson they taught.
              </p>
            ) : (
              stories.map((s) => (
                <article className="panel" key={s.id} style={{ marginBottom: 16 }}>
                  <h3>{s.title}</h3>
                  {s.toldBy && <p className="muted">As told by {s.toldBy}</p>}
                  <p>{s.body}</p>
                </article>
              ))
            )}
          </div>

          <aside>
            <div className="panel" style={{ marginBottom: 20 }}>
              <RelGroup title="Parents" igbo="Nne na nna" people={parentsOf(data, person.id)} />
              <RelGroup title="Partner" igbo="Di na nwunye" people={partnersOf(data, person.id)} />
              <RelGroup title="Siblings" igbo="Ụmụnne" people={siblingsOf(data, person.id)} />
              <RelGroup title="Children" igbo="Ụmụaka" people={kids} />
            </div>
            {(canEditAll(viewer) || viewer?.personId === person.id) && (
              <div className="panel" style={{ marginBottom: 20 }}>
                <h3>{viewer?.personId === person.id ? "Your profile picture" : "Profile picture"}</h3>
                <PortraitForm personId={person.id} firstName={first} />
              </div>
            )}
            {canUpload(viewer) && (
              <div className="panel">
                <h3>Add photos of {first}</h3>
                <PhotoForm
                  people={data.people.map((p) => ({ id: p.id, name: p.displayName.split(" ")[0] }))}
                  defaultTagged={[person.id]}
                />
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
