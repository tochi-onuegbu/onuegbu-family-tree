import { canEditAll, getViewer } from "@/lib/store";
import { V2Nav } from "@/components/atlas/V2Nav";
import { Figure } from "@/components/atlas/Figure";
import "@/components/atlas/atlas.css";

export const dynamic = "force-dynamic";

// Placeholder for the family photo archive. The real gallery comes next.
const FRAMES = [
  { w: 3, h: 4, label: "Mum and Dad's wedding", archive: true },
  { w: 4, h: 3, label: "A family gathering" },
  { w: 3, h: 4, label: "Grandparents", archive: true },
  { w: 1, h: 1, label: "Christmas at home" },
  { w: 4, h: 3, label: "The village", archive: true },
  { w: 3, h: 4, label: "First day of school" },
  { w: 4, h: 3, label: "Graduation" },
  { w: 3, h: 4, label: "An old portrait", archive: true },
  { w: 1, h: 1, label: "Sunday best" },
];

export default async function PhotosPage() {
  const viewer = await getViewer();
  return (
    <div className="v2 v2-page photos">
      <V2Nav active="photos" signedIn={!!viewer} admin={canEditAll(viewer)} />
      <header className="photos-head">
        <div className="eyebrow-t">The archive</div>
        <h1 className="v2-title">
          Family <i>photos</i>
        </h1>
        <p className="v2-lead">
          Every family photo will live here: old prints from the village, weddings, birthdays and everyday moments, each one
          linked to the people in it. Coming soon.
        </p>
      </header>
      <div className="photos-wall">
        {FRAMES.map((f, i) => (
          <figure key={i} className="photos-frame" style={{ aspectRatio: `${f.w} / ${f.h}`, animationDelay: `${i * 70}ms` }}>
            <Figure archive={f.archive} label={f.label} />
          </figure>
        ))}
      </div>
    </div>
  );
}
