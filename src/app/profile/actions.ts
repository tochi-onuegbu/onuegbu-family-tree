"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/store";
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
