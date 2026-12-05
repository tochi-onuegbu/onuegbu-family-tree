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
          : "Too many sign-in emails went out in the last hour. Use the most recent code in your inbox, or try again later.",
      };
    }
    return { error: "We couldn't send the code just now. Please try again in a minute." };
  }
  return { sent: email };
}

export interface CodeState {
  error?: string;
}

// The email carries a short code as well as the link. Typing the code works on
// any device, and email apps that open links early can't use it up.
export async function verifyCode(_: CodeState, form: FormData): Promise<CodeState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const token = String(form.get("code") ?? "").replace(/\D/g, "");
  if (token.length < 6) return { error: "Enter the code from your email." };
  const sb = await supabaseServer();
  const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    if (error.status === 429) return { error: "Too many tries. Wait a minute and try again." };
    return { error: "That code didn't work. It may have expired, so check for a newer email or ask for a new code." };
  }
  redirect("/");
}

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/login");
}
