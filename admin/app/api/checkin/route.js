import { NextResponse } from "next/server";
import { isAdmin, missingColumn } from "@/lib/server";
import { checkIn, findPeople, undoCheckIn } from "@/lib/tickets";

export const dynamic = "force-dynamic";

const guarded = (handler) => async (req) => {
  if (!(await isAdmin())) return NextResponse.json({ kind: "signed-out" }, { status: 401 });
  try {
    return NextResponse.json(await handler(req));
  } catch (err) {
    if (missingColumn(err)) return NextResponse.json({ kind: "setup" });
    console.error("[checkin]", err);
    return NextResponse.json({ kind: "failed" }, { status: 502 });
  }
};
const body = (req) => req.json().catch(() => ({}));

export const GET = guarded(async (req) => ({ people: await findPeople(new URL(req.url).searchParams.get("q") || "") }));
export const POST = guarded(async (req) => { const { code, seat } = await body(req); return checkIn({ code, seat }); });
export const DELETE = guarded(async (req) => ({ undone: await undoCheckIn((await body(req)).seat) }));
