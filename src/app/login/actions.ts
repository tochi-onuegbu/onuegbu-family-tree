"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export interface LoginState {
  sent?: string;
  error?: string;
}

export async function sendMagicLink(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Please enter a valid email address." };
  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) {
    // Supabase caps how many sign-in emails go out; say so plainly.
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      const wait = /after (\d+) seconds/.exec(error.message)?.[1];
      return {
        error: wait
          ? `A link was just sent. Check your inbox, or ask again in ${wait} seconds.`
          : "Too many sign-in emails went out in the last hour. Use the most recent link in your inbox, or try again later.",
      };
    }
    return { error: "We couldn't send the link just now. Please try again in a minute." };
  }
  return { sent: email };
}

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/login");
}
