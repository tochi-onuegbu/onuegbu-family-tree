import "server-only";
import { supabaseServer } from "./supabase/server";
import type { DatePrecision, DateQualifier, FamilyData, FuzzyDate, Media, NameType, Person } from "./types";

// All reads and writes go through here, as the signed-in member, so the
// database's row-level security decides what each person can see and change.

const BUCKET = "family-media";
const SIGNED_URL_SECONDS = 60 * 60;

export type Role = "owner" | "admin" | "contributor" | "viewer";
export interface Viewer {
  userId: string;
  email: string;
  role: Role | null;
  personId: string | null;
}

export async function getViewer(): Promise<Viewer | null> {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getClaims();
  if (!data?.claims) return null;
  const userId = data.claims.sub;
  const { data: m } = await sb.from("member").select("role, person_id").eq("user_id", userId).maybeSingle();
  return {
    userId,
    email: String(data.claims.email ?? ""),
    role: (m?.role as Role) ?? null,
    personId: m?.person_id ?? null,
  };
}

export const canEditAll = (v: Viewer | null) => v?.role === "owner" || v?.role === "admin";

/** Whose pages this viewer may edit: everyone for admins, else themselves and their children. */
export function editableIds(v: Viewer | null, data: FamilyData): string[] {
  if (!v?.role) return [];
  if (canEditAll(v)) return data.people.map((p) => p.id);
  if (!v.personId) return [];
  const kids = data.parentLinks.filter((l) => l.parentId === v.personId).map((l) => l.childId);
  return [v.personId, ...kids];
}
export const canUpload = (v: Viewer | null) => canEditAll(v) || v?.role === "contributor";

const fuzzy = (value: string | null, precision: string | null, qualifier: string | null): FuzzyDate => ({
  value,
  precision: (value ? precision ?? "exact" : "unknown") as DatePrecision,
  qualifier: (qualifier ?? "on") as DateQualifier,
});

async function signedUrls(paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return new Map<string, string>();
  const sb = await supabaseServer();
  const { data } = await sb.storage.from(BUCKET).createSignedUrls(unique, SIGNED_URL_SECONDS);
  return new Map<string, string>((data ?? []).filter((d) => d.signedUrl && d.path).map((d) => [d.path as string, d.signedUrl as string]));
}

export async function getFamily(): Promise<FamilyData> {
  const sb = await supabaseServer();
  const [people, names, lineages, unions, links, media, tags, stories, storyPeople, eras] = await Promise.all([
    sb.from("person").select("*"),
    sb.from("person_name").select("*").order("sort_order"),
    sb.from("lineage").select("*"),
    sb.from("family_union").select("*"),
    sb.from("parent_link").select("*"),
    sb.from("media").select("*").order("created_at", { ascending: false }),
    sb.from("media_person").select("*"),
    sb.from("story").select("*"),
    sb.from("story_person").select("*"),
    sb.from("historical_era").select("*").order("start_date"),
  ]);
  const memberships = await sb.from("person_lineage").select("*");
  const lifeEvents = await sb.from("life_event").select("*").order("event_date");
  const notes = await sb.from("note").select("*").order("created_at", { ascending: false });
  const places = await sb.from("place").select("id, name");
  const placeName = (id: string | null) => (places.data ?? []).find((x) => x.id === id)?.name ?? undefined;

  const urls = await signedUrls([
    ...(people.data ?? []).map((p) => p.portrait_path).filter(Boolean),
    ...(people.data ?? []).map((p) => p.story_photo_path).filter(Boolean),
    ...(media.data ?? []).map((m) => m.storage_path),
  ]);

  return {
    lineages: (lineages.data ?? []).map((l) => ({ id: l.id, name: l.name, description: l.description ?? "" })),
    people: (people.data ?? []).map(
      (p): Person => ({
        id: p.id,
        displayName: p.display_name,
        names: (names.data ?? [])
          .filter((n) => n.person_id === p.id)
          .map((n) => ({ id: n.id, type: n.type as NameType, value: n.value, meaning: n.meaning ?? undefined })),
        birth: fuzzy(p.birth_date, p.birth_precision, p.birth_qualifier),
        death: p.death_date ? fuzzy(p.death_date, p.death_precision, p.death_qualifier) : undefined,
        isLiving: p.is_living,
        gender: p.gender === "female" || p.gender === "male" ? p.gender : undefined,
        lineageIds: (memberships.data ?? []).filter((m) => m.person_id === p.id).map((m) => m.lineage_id),
        bio: p.bio ?? undefined,
        birthplace: placeName(p.birthplace_id),
        hometown: placeName(p.hometown_id),
        portrait: p.portrait_path ? urls.get(p.portrait_path) ?? undefined : undefined,
        storyPhoto: p.story_photo_path ? urls.get(p.story_photo_path) ?? undefined : undefined,
      }),
    ),
    unions: (unions.data ?? []).map((u) => ({
      id: u.id,
      partnerIds: [u.partner_a, u.partner_b] as [string, string],
      types: u.types,
      start: u.start_date ? fuzzy(u.start_date, u.start_precision, "on") : undefined,
      order: u.wife_order ?? undefined,
      story: u.story ?? undefined,
    })),
    parentLinks: (links.data ?? []).map((l) => ({
      childId: l.child_id,
      parentId: l.parent_id,
      unionId: l.union_id ?? undefined,
      type: l.type,
    })),
    media: (media.data ?? [])
      .filter((m) => urls.has(m.storage_path))
      .map(
        (m): Media => ({
          id: m.id,
          url: urls.get(m.storage_path)!,
          caption: m.caption ?? "",
          date: m.date ? fuzzy(m.date, m.date_precision, "about") : undefined,
          personIds: (tags.data ?? []).filter((t) => t.media_id === m.id).map((t) => t.person_id),
          uploadedBy: m.uploaded_by ?? undefined,
          uploadedAt: m.created_at,
          approved: m.approved,
        }),
      ),
    stories: (stories.data ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      body: s.body,
      toldBy: s.told_by ?? undefined,
      personIds: (storyPeople.data ?? []).filter((x) => x.story_id === s.id).map((x) => x.person_id),
      authorId: s.author ?? undefined,
    })),
    lifeEvents: (lifeEvents.data ?? []).map((e) => ({
      id: e.id,
      personId: e.person_id,
      date: fuzzy(e.event_date, e.precision, "on"),
      title: e.title,
      note: e.note ?? undefined,
    })),
    notes: (notes.data ?? []).map((n) => ({
      id: n.id,
      personId: n.person_id,
      topic: n.topic,
      body: n.body,
      authorId: n.author ?? undefined,
      authorName: n.author_name ?? undefined,
      status: n.status,
      createdAt: n.created_at,
    })),
    eras: (eras.data ?? []).map((e) => ({
      id: e.id,
      name: e.name,
      start: e.start_date,
      end: e.end_date,
      note: e.note ?? "",
    })),
  };
}

const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

async function uploadFile(folder: string, file: File): Promise<string> {
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new Error("Please upload a JPG, PNG, WebP or GIF image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Images must be 20 MB or smaller.");
  const sb = await supabaseServer();
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error("You don't have permission to upload here yet. Ask an admin.");
  return path;
}

export async function setPortrait(personId: string, file: File) {
  // Row-level security decides who may change it: themselves, their parents, or admins.
  const path = await uploadFile(`portraits/${personId}`, file);
  const sb = await supabaseServer();
  const { data, error } = await sb.from("person").update({ portrait_path: path }).eq("id", personId).select("id");
  if (error || !data?.length) throw new Error("You can only change your own picture, or your children's.");
}

/** The framed photo on someone's story page. Same rules as editing their page. */
export async function setStoryPhoto(personId: string, file: File) {
  const path = await uploadFile(`portraits/${personId}`, file);
  const sb = await supabaseServer();
  const { data, error } = await sb.from("person").update({ story_photo_path: path }).eq("id", personId).select("id");
  if (error || !data?.length) {
    await sb.storage.from(BUCKET).remove([path]);
    throw new Error("You can only change your own page, or your children's.");
  }
}

/** Delete a photo: its uploader, someone who may edit a person in it, or an admin. */
export async function deletePhoto(id: string) {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("media").delete().eq("id", id).select("storage_path");
  if (error || !data?.length) throw new Error("Only the person who added this photo (or the person in it) can delete it.");
  // Best effort: the file goes too where storage allows it.
  await sb.storage.from(BUCKET).remove(data.map((d) => d.storage_path));
}

export async function addPhoto(input: { file: File; caption: string; year?: string; personIds: string[] }) {
  const viewer = await getViewer();
  if (!viewer || !canUpload(viewer)) throw new Error("Viewers can't upload photos yet. Ask an admin.");
  const path = await uploadFile("photos", input.file);
  const year = input.year && /^\d{4}$/.test(input.year) ? input.year : null;
  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("media")
    .insert({
      storage_path: path,
      caption: input.caption.slice(0, 500) || null,
      date: year ? `${year}-01-01` : null,
      date_precision: year ? "year" : null,
      uploaded_by: viewer.userId,
      approved: true, // family-only site: photos show straight away
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("Couldn't save the photo. Please try again.");
  if (input.personIds.length > 0) {
    await sb.from("media_person").insert(input.personIds.map((person_id) => ({ media_id: data.id, person_id })));
  }
}

export async function approvePhoto(id: string) {
  const sb = await supabaseServer();
  const { data } = await sb.from("media").update({ approved: true }).eq("id", id).select("id");
  if (!data?.length) throw new Error("Only admins can approve photos.");
}

/** For pages: the viewer plus the family, or no family if not yet a member. */
export async function loadForPage() {
  const viewer = await getViewer();
  if (!viewer?.role && !(await isPublicPreview())) return { viewer, data: null };
  return { viewer, data: await getFamily() };
}

/** True while the house is open to anyone with the link (read-only). */
export async function isPublicPreview() {
  const sb = await supabaseServer();
  const { data } = await sb.rpc("site_is_public");
  return data === true;
}
