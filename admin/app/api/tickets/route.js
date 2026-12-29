import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/server";
import { retryFailed, ticketStatus } from "@/lib/ticketSending";

export const dynamic = "force-dynamic";

const guarded = (handler) => async () => {
  if (!(await isAdmin())) return NextResponse.json({ error: "Signed out" }, { status: 401 });
  try { return NextResponse.json(await handler()); }
  catch (err) { console.error("[tickets]", err); return NextResponse.json({ error: "Could not reach the database" }, { status: 502 }); }
};

export const GET = guarded(ticketStatus);
export const POST = guarded(async () => { await retryFailed(); return ticketStatus(); });
