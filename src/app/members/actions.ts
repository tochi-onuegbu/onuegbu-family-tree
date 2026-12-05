"use server";

import { revalidatePath } from "next/cache";
import { canEditAll, getViewer } from "@/lib/store";
import { supabaseServer } from "@/lib/supabase/server";

export interface InviteState {
  ok?: string;
  error?: string;
}

const ROLES = ["contributor", "admin", "viewer"];

// Attach an email to someone's card. When they sign in with it, the site
// knows that card is them.
export async function saveInvite(_: InviteState, form: FormData): Promise<InviteState> {
  const viewer = await getViewer();
  if (!canEditAll(viewer)) return { error: "Only the family admins can do this." };
  const personId = String(form.get("personId") ?? "");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const role = ROLES.includes(String(form.get("role"))) ? String(form.get("role")) : "contributor";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email doesn't look right." };
  const sb = await supabaseServer();
  await sb.from("invite").delete().eq("person_id", personId).neq("email", email);
  const { error } = await sb.from("invite").upsert({ email, person_id: personId, role });
  if (error) return { error: error.message };
  revalidatePath("/members");
  return { ok: "Saved. They can sign in with this email now." };
}

export async function removeInvite(form: FormData) {
  const viewer = await getViewer();
  if (!canEditAll(viewer)) return;
  const sb = await supabaseServer();
  await sb.from("invite").delete().eq("email", String(form.get("email") ?? ""));
  revalidatePath("/members");
}
