import { NextResponse } from "next/server";
import { isAdmin, registrationsAfter } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(req) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Signed out" }, { status: 401 });
  const after = Number(new URL(req.url).searchParams.get("after")) || 0;
  try {
    const data = await registrationsAfter(after);
    return NextResponse.json({ ...data, at: new Date().toISOString() });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not reach the database" }, { status: 502 });
  }
}
