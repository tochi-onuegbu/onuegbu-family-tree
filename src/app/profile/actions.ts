"use server";

import { revalidatePath } from "next/cache";
import { addPhoto, deletePhoto, getViewer, setPortrait, setStoryPhoto } from "@/lib/store";
import { supabaseServer } from "@/lib/supabase/server";

// Profile edits. The database's row-level security decides who may change
// what (themselves, their parents, or admins), so these stay thin.

export interface EditState {
  ok?: string;
  error?: string;
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = (ok: string): EditState => {
  revalidatePath("/");
  return { ok };
};
const fail = (e: { message: string } | null, fallback = "That didn't save. You may not have permission to edit this page.") =>
  ({ error: e?.message?.includes("row-level security") ? fallback : e?.message ?? fallback }) as EditState;

const NAME_TYPES = ["native", "christian", "nickname", "title", "surname", "birth_surname", "married_surname"];

/** A date from year / month / day fields, keeping how precise it is. */
function readDate(f: FormData) {
  const y = Number(str(f, "year"));
  const m = Number(str(f, "month") || 0);
  const d = Number(str(f, "day") || 0);
  if (!Number.isInteger(y) || y < 1700 || y > 2200) return null;
  const mm = m >= 1 && m <= 12 ? m : 0;
  const dd = mm && d >= 1 && d <= 31 ? d : 0;
  const pad = (n: number) => String(n || 1).padStart(2, "0");
  return { event_date: `${y}-${pad(mm)}-${pad(dd)}`, precision: dd ? "exact" : mm ? "month" : "year" };
}

export async function saveBio(_: EditState, f: FormData): Promise<EditState> {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("person").update({ bio: str(f, "bio") || null }).eq("id", str(f, "personId")).select("id");
  if (error || !data?.length) return fail(error);
  return done("Saved.");
}

export async function saveName(_: EditState, f: FormData): Promise<EditState> {
  const type = str(f, "type");
  const value = str(f, "value");
  if (!NAME_TYPES.includes(type)) return { error: "Pick what kind of name this is." };
  if (!value) return { error: "Type the name first." };
  const row = { person_id: str(f, "personId"), type, value, meaning: str(f, "meaning") || null };
  const sb = await supabaseServer();
  const id = str(f, "id");
  const { data, error } = id
    ? await sb.from("person_name").update(row).eq("id", id).select("id")
    : await sb.from("person_name").insert(row).select("id");
  if (error || !data?.length) return fail(error);
  return done("Saved.");
}

export async function deleteName(f: FormData) {
  const sb = await supabaseServer();
  await sb.from("person_name").delete().eq("id", str(f, "id"));
  revalidatePath("/");
}

export async function saveLifeEvent(_: EditState, f: FormData): Promise<EditState> {
  const date = readDate(f);
  if (!date) return { error: "Add the year (for example 2019)." };
  const title = str(f, "title");
  if (!title) return { error: "Give the moment a short title." };
  const row = { person_id: str(f, "personId"), ...date, title: title.slice(0, 140), note: str(f, "note").slice(0, 1000) || null };
  const sb = await supabaseServer();
  const id = str(f, "id");
  const { data, error } = id
    ? await sb.from("life_event").update(row).eq("id", id).select("id")
    : await sb.from("life_event").insert(row).select("id");
  if (error || !data?.length) return fail(error);
  return done(id ? "Updated." : "Added to the timeline.");
}

export async function deleteLifeEvent(f: FormData) {
  const sb = await supabaseServer();
  await sb.from("life_event").delete().eq("id", str(f, "id"));
  revalidatePath("/");
}

export async function saveStory(_: EditState, f: FormData): Promise<EditState> {
  const viewer = await getViewer();
  if (!viewer?.role) return { error: "Sign in to add a story." };
  const title = str(f, "title");
  const body = str(f, "body");
  if (!title || !body) return { error: "Add a title and the story itself." };
  const sb = await supabaseServer();
  const id = str(f, "id");
  if (id) {
    const { data, error } = await sb.from("story").update({ title, body, told_by: str(f, "toldBy") || null }).eq("id", id).select("id");
    if (error || !data?.length) return fail(error, "Only the person who wrote a story can change it.");
    return done("Updated.");
  }
  const { data, error } = await sb
    .from("story")
    .insert({ title, body, told_by: str(f, "toldBy") || null, author: viewer.userId, approved: true })
    .select("id")
    .single();
  if (error || !data) return fail(error, "You need to be signed in as a family member to add stories.");
  const { error: tagError } = await sb.from("story_person").insert({ story_id: data.id, person_id: str(f, "personId") });
  if (tagError) return fail(tagError);
  return done("Story added.");
}

export async function deleteStory(f: FormData) {
  const sb = await supabaseServer();
  await sb.from("story").delete().eq("id", str(f, "id"));
  revalidatePath("/");
}

/**
 * Everything on the "Edit your page" form in one go: about text, names
 * (added, changed or removed) and, if chosen, a new profile picture.
 */
export async function saveProfile(_: EditState, f: FormData): Promise<EditState> {
  const personId = str(f, "personId");
  const sb = await supabaseServer();
  const { data: ok, error } = await sb.from("person").update({ bio: str(f, "bio") || null }).eq("id", personId).select("id");
  if (error || !ok?.length) return fail(error);

  const rows = Number(str(f, "nameRows") || 0);
  for (let i = 0; i < rows; i++) {
    const id = str(f, `name.${i}.id`);
    const type = str(f, `name.${i}.type`);
    const value = str(f, `name.${i}.value`);
    const meaning = str(f, `name.${i}.meaning`) || null;
    const remove = str(f, `name.${i}.remove`) === "1";
    if (id && (remove || !value)) {
      await sb.from("person_name").delete().eq("id", id);
    } else if (value && NAME_TYPES.includes(type)) {
      const row = { person_id: personId, type, value, meaning };
      const { error: e } = id
        ? await sb.from("person_name").update(row).eq("id", id)
        : await sb.from("person_name").insert(row);
      if (e) return fail(e);
    }
  }

  const pic = f.get("portrait");
  if (pic instanceof File && pic.size > 0) {
    try {
      await setPortrait(personId, pic);
    } catch (e) {
      return { error: (e as Error).message };
    }
  }
  return done("Saved.");
}

/** Photos of a person, added from the bottom of their page. No captions here. */
export async function addPersonPhotos(_: EditState, f: FormData): Promise<EditState> {
  const files = f.getAll("files").filter((x): x is File => x instanceof File && x.size > 0);
  if (files.length === 0) return { error: "Choose at least one photo." };
  try {
    for (const file of files) await addPhoto({ file, caption: "", personIds: [str(f, "personId")] });
  } catch (e) {
    return { error: (e as Error).message };
  }
  return done(files.length === 1 ? "Photo added." : `${files.length} photos added.`);
}

/** The framed photo beside someone's story chapters. Saves as soon as it is chosen. */
export async function saveStoryPhoto(_: EditState, f: FormData): Promise<EditState> {
  const file = f.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo first." };
  try {
    await setStoryPhoto(str(f, "personId"), file);
  } catch (e) {
    return { error: (e as Error).message };
  }
  return done("Photo saved.");
}

export async function removePersonPhoto(_: EditState, f: FormData): Promise<EditState> {
  try {
    await deletePhoto(str(f, "id"));
  } catch (e) {
    return { error: (e as Error).message };
  }
  return done("Photo deleted.");
}

// ---- Family notes: "this might not be right" ------------------------------

const TOPICS = ["name", "date", "place", "story", "photo", "other"];

export async function addNote(_: EditState, f: FormData): Promise<EditState> {
  const viewer = await getViewer();
  if (!viewer?.role) return { error: "Sign in to leave a note." };
  const body = str(f, "body").slice(0, 2000);
  if (!body) return { error: "Write the note first." };
  const topic = TOPICS.includes(str(f, "topic")) ? str(f, "topic") : "other";
  const sb = await supabaseServer();
  const { error } = await sb
    .from("note")
    .insert({ person_id: str(f, "personId"), topic, body, author: viewer.userId, author_name: str(f, "authorName") || null });
  if (error) return fail(error, "You can't leave a note on this page.");
  return done("Note added. Thank you.");
}

export async function setNoteStatus(f: FormData) {
  const sb = await supabaseServer();
  await sb.from("note").update({ status: str(f, "status") === "fixed" ? "fixed" : "open" }).eq("id", str(f, "id"));
  revalidatePath("/");
}

export async function deleteNote(f: FormData) {
  const sb = await supabaseServer();
  await sb.from("note").delete().eq("id", str(f, "id"));
  revalidatePath("/");
}
