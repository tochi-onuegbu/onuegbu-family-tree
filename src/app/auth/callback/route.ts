import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// The magic link lands here with a one-time code, which becomes a session.
// Links often get opened twice (email apps preview them, or a double tap), and
// the second open finds the code already used. If that open already signed you
// in, just go home instead of showing an error.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const home = new URL("/", request.url);
  const sb = await supabaseServer();
  if (code) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(home);
  }
  const { data } = await sb.auth.getUser();
  if (data.user) return NextResponse.redirect(home);
  return NextResponse.redirect(new URL("/login?error=link", request.url));
}
