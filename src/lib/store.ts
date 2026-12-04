import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { seed } from "@/data/seed";
import type { FamilyData, Media, Person } from "./types";

// Phase 1 storage: the seed file plus a local JSON file for anything added in
// the app (portraits, photos). This keeps the app runnable with no accounts.
// Swapping to Supabase means re-implementing these functions against the
// tables in supabase/migrations; pages only call this module.

const LOCAL_FILE = path.join(process.cwd(), "data", "local.json");
export const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

interface LocalChanges {
  portraits: Record<string, string>;
  media: Media[];
}

async function readLocal(): Promise<LocalChanges> {
  try {
    return JSON.parse(await fs.readFile(LOCAL_FILE, "utf8")) as LocalChanges;
  } catch {
    return { portraits: {}, media: [] };
  }
}

async function writeLocal(changes: LocalChanges) {
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, JSON.stringify(changes, null, 2));
}

export async function getFamily(): Promise<FamilyData> {
  const local = await readLocal();
  return {
    ...seed,
    people: seed.people.map((p) => ({ ...p, portrait: local.portraits[p.id] ?? p.portrait })),
    media: [...seed.media, ...local.media],
  };
}

export async function getPerson(id: string): Promise<Person | undefined> {
  return (await getFamily()).people.find((p) => p.id === id);
}

const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

async function saveFile(file: File): Promise<string> {
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new Error("Please upload a JPG, PNG, WebP or GIF image.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Images must be 20 MB or smaller.");
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return `/media/${name}`;
}

export async function setPortrait(personId: string, file: File) {
  if (!seed.people.some((p) => p.id === personId)) throw new Error("Unknown person.");
  const url = await saveFile(file);
  const local = await readLocal();
  local.portraits[personId] = url;
  await writeLocal(local);
  return url;
}

export async function addPhoto(input: {
  file: File;
  caption: string;
  year?: string;
  personIds: string[];
}) {
  const known = new Set(seed.people.map((p) => p.id));
  const personIds = input.personIds.filter((id) => known.has(id));
  const url = await saveFile(input.file);
  const year = input.year && /^\d{4}$/.test(input.year) ? input.year : undefined;
  const media: Media = {
    id: crypto.randomUUID(),
    url,
    caption: input.caption.slice(0, 500),
    date: year
      ? { value: `${year}-01-01`, precision: "year", qualifier: "about" }
      : undefined,
    personIds,
    uploadedAt: new Date().toISOString(),
  };
  const local = await readLocal();
  local.media.push(media);
  await writeLocal(local);
  return media;
}
