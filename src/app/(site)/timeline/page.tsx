import Link from "next/link";
import { loadForPage } from "@/lib/store";
import { NotInvited } from "@/components/NotInvited";
import { formatDate } from "@/lib/family";
import type { FuzzyDate } from "@/lib/types";

export const dynamic = "force-dynamic";

type Entry = {
  key: string;
  sort: string;
  kind: "birth" | "era" | "photo";
  date: string;
  title: React.ReactNode;
  note?: string;
  img?: string;
};

const exact = (value: string): FuzzyDate => ({ value, precision: "exact", qualifier: "on" });

export default async function TimelinePage() {
  const { viewer, data } = await loadForPage();
  if (!data) return viewer ? <NotInvited email={viewer.email} /> : null;
  const entries: Entry[] = [
    ...data.eras.map((e) => ({
      key: e.id,
      sort: e.start,
      kind: "era" as const,
      date: e.start === e.end ? formatDate(exact(e.start)) : `${e.start.slice(0, 4)} to ${e.end.slice(0, 4)}`,
      title: e.name,
      note: e.note,
    })),
    ...data.people.filter((p) => p.birth.value).map((p) => ({
      key: `birth-${p.id}`,
      sort: p.birth.value!,
      kind: "birth" as const,
      date: formatDate(p.birth),
      title: <><Link href={`/people/${p.id}`}>{p.displayName}</Link> is born</>,
    })),
    ...data.media.filter((m) => m.date?.value).map((m) => ({
      key: m.id,
      sort: m.date!.value!,
      kind: "photo" as const,
      date: formatDate(m.date),
      title: m.caption || "A family photo",
      img: m.url,
    })),
  ].sort((a, b) => a.sort.localeCompare(b.sort));

  return (
    <section className="section">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <h1>Timeline of history</h1>
        <p className="section-intro">
          Our family&apos;s moments, set against the history of Nigeria. Diamonds mark history;
          circles mark our people; gold marks photos.
        </p>
        <div className="timeline">
          {entries.map((e) => (
            <div key={e.key} className={`tl-item ${e.kind === "birth" ? "" : e.kind}`}>
              <div className="tl-date">{e.date}</div>
              <div className="tl-title">{e.title}</div>
              {e.note && <div className="muted" style={{ color: "var(--muted)" }}>{e.note}</div>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {e.img && <img className="tl-thumb" src={e.img} alt="" />}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
