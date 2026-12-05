import { canEditAll, canUpload, loadForPage } from "@/lib/store";
import { NotInvited } from "@/components/NotInvited";
import { Atlas } from "@/components/atlas/Atlas";
import "@/components/atlas/atlas.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { viewer, data } = await loadForPage();
  if (!data) return viewer ? <NotInvited email={viewer.email} /> : null;
  const ids = new Set(data.people.map((p) => p.id));
  // Start on whoever is signed in; while the preview is open, start on Tochi.
  const youId = viewer?.personId && ids.has(viewer.personId) ? viewer.personId : null;
  const startId = youId ?? (ids.has("tochi") ? "tochi" : data.people[0]?.id);
  if (!startId) return null;
  return <Atlas data={data} startId={startId} youId={youId} canUpload={canUpload(viewer)} signedIn={!!viewer} admin={canEditAll(viewer)} />;
}
