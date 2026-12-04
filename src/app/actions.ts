"use server";

import { revalidatePath } from "next/cache";
import { addPhoto, approvePhoto, setPortrait } from "@/lib/store";

export interface UploadState {
  ok?: string;
  error?: string;
}

export async function uploadPortrait(_: UploadState, form: FormData): Promise<UploadState> {
  const personId = String(form.get("personId") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a picture first." };
  try {
    await setPortrait(personId, file);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/", "layout");
  return { ok: "Profile picture updated." };
}

export async function uploadPhoto(_: UploadState, form: FormData): Promise<UploadState> {
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Choose at least one photo." };
  const caption = String(form.get("caption") ?? "").trim();
  const year = String(form.get("year") ?? "").trim();
  const personIds = form.getAll("personIds").map(String);
  try {
    for (const file of files) await addPhoto({ file, caption, year, personIds });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/", "layout");
  return { ok: files.length === 1 ? "Photo added to the exhibit." : `${files.length} photos added to the exhibit.` };
}

export async function approve(form: FormData) {
  await approvePhoto(String(form.get("id") ?? ""));
  revalidatePath("/", "layout");
}
