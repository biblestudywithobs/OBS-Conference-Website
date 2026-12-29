import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/server";
import { sendTest } from "@/lib/ticketSending";

export const maxDuration = 30;

export async function POST(req) {
  if (!(await isAdmin())) return NextResponse.json({ stop: "signed-out" }, { status: 401 });
  const { email } = await req.json().catch(() => ({}));
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(email || "")) return NextResponse.json({ person: "That isn’t a valid email address." });
  return NextResponse.json(await sendTest(email));
}
