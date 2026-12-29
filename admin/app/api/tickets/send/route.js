import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/server";
import { sendTickets } from "@/lib/ticketSending";

export const maxDuration = 60;

export async function POST(req) {
  if (!(await isAdmin())) return NextResponse.json({ sent: 0, stop: "signed-out" }, { status: 401 });
  const { confirm, limit } = await req.json().catch(() => ({}));
  if (confirm !== "SEND") return NextResponse.json({ sent: 0, stop: "unconfirmed" }, { status: 400 });
  try {
    return NextResponse.json(await sendTickets(Math.min(Math.max(1, Math.floor(Number(limit)) || 1), 20)));
  } catch (err) {
    console.error("[tickets]", err);
    return NextResponse.json({ sent: 0, stop: "database" }, { status: 502 });
  }
}
