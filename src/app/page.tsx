import Link from "next/link";
import { loadForPage } from "@/lib/store";
import { NotInvited } from "@/components/NotInvited";
import { FamilyTree } from "@/components/FamilyTree";
import { TreeSwitcher } from "@/components/tree3d/TreeSwitcher";
import { UliMotif } from "@/components/Uli";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { viewer, data } = await loadForPage();
  if (!data) return viewer ? <NotInvited email={viewer.email} /> : null;
  const count = (lineageId: string) => data.people.filter((p) => p.lineageIds.includes(lineageId)).length;
  return (
    <>
      <section className="hero">
        <UliMotif className="hero-motif" />
        <div className="wrap">
          <div className="eyebrow">The Obi · Entrance hall</div>
          <h1>Nnọọ. Welcome home.</h1>
          <p className="lead">
            This is the Onuegbu family house: a living exhibit of Dad&apos;s line and Mum&apos;s line,
            told through the people, pictures and stories that made us. Step into any room to begin.
          </p>
        </div>
      </section>

      <section className="section" id="tree">
        <div className="wrap">
          <h2>Our family</h2>
          <p className="section-intro">
            Martin and Ebere, and their children. Tap anyone to step into their room. More generations
            on both sides will appear here as the family adds them.
          </p>
          <TreeSwitcher data={data} flat={<FamilyTree data={data} />} />
        </div>
      </section>

      <section className="section alt">
        <div className="wrap">
          <h2>Two lineages, one family</h2>
          <p className="section-intro">
            Descent and the umunna follow Dad&apos;s line, and Mum&apos;s people are just as much ours.
            Both lines meet in this household.
          </p>
          <div className="grid-2">
            {data.lineages.map((l) => (
              <div className="panel" key={l.id}>
                <h3>{l.name}</h3>
                <p className="muted">{l.description}</p>
                <span className="tag">{count(l.id)} people so far</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid-2">
          <Link href="/timeline" className="panel" style={{ textDecoration: "none" }}>
            <h3>Timeline of history →</h3>
            <p className="muted">Our births, milestones and photos laid against the history of Nigeria.</p>
          </Link>
          <Link href="/photos" className="panel" style={{ textDecoration: "none" }}>
            <h3>Photo gallery →</h3>
            <p className="muted">
              {data.media.length === 0
                ? "No photos yet. Be the first to add one."
                : `${data.media.length} photo${data.media.length === 1 ? "" : "s"} so far. Add yours.`}
            </p>
          </Link>
        </div>
      </section>
    </>
  );
}
