import { getFamily } from "@/lib/store";
import { formatDate } from "@/lib/family";
import { PhotoForm } from "@/components/UploadForms";

export const dynamic = "force-dynamic";

export default async function PhotosPage() {
  const data = await getFamily();
  const nameOf = (id: string) => data.people.find((p) => p.id === id)?.displayName.split(" ")[0];
  const photos = [...data.media].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  return (
    <section className="section">
      <div className="wrap room-grid">
        <div>
          <h1>Photo gallery</h1>
          <p className="section-intro">Every picture the family has added, newest first.</p>
          {photos.length === 0 ? (
            <p className="empty">No photos yet. Add the first one.</p>
          ) : (
            <div className="gallery">
              {photos.map((m) => (
                <figure className="photo-card" key={m.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.caption || "Family photo"} />
                  <figcaption>
                    {m.caption || "Untitled"}
                    <div className="who">
                      {[m.personIds.map(nameOf).filter(Boolean).join(", "), m.date && formatDate(m.date)]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
        <aside>
          <div className="panel">
            <h3>Add photos</h3>
            <PhotoForm people={data.people.map((p) => ({ id: p.id, name: p.displayName.split(" ")[0] }))} />
          </div>
        </aside>
      </div>
    </section>
  );
}
