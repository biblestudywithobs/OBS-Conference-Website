import { NextResponse } from "next/server";
import { COOKIE, SESSION_DAYS, configured, passwordMatches, sessionToken, tooManyLogins } from "@/lib/server";

export async function POST(req) {
  if (!configured()) return NextResponse.json({ error: "The portal is not set up yet." }, { status: 503 });
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (await tooManyLogins(ip)) return NextResponse.json({ error: "Too many tries. Wait 15 minutes and try again." }, { status: 429 });
  const { password } = await req.json().catch(() => ({}));
  if (!passwordMatches(password || "")) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "That password is not right." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, sessionToken(), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SESSION_DAYS * 86400,
  });
  return res;
}
