// Server-only: the signed code inside each ticket's QR code, and check-in.
import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { missingColumn, table } from "./server";

// The QR code holds "<seat>.<signature>". Seat numbers run in order, so a seat number alone would be easy to forge;
// the signature can only be made with TICKET_SECRET. Changing TICKET_SECRET makes every ticket already sent invalid.
const SECRET = process.env.TICKET_SECRET || "";
export const TEST_SEAT = "OBS27-TEST"; // for test emails: scans fine, checks nobody in
export const ticketsConfigured = () => SECRET.length >= 32;

const sign = (seat) => createHmac("sha256", SECRET).update(`obs27-ticket:${seat}`).digest().subarray(0, 16).toString("base64url");
export const ticketCode = (seat) => `${seat}.${sign(seat)}`;

/** The seat number in a scanned code, or null if we didn't make it. */
export function seatFromCode(code) {
  const m = /^(OBS27-(?:\d{4,}|TEST))\.([\w-]{22})$/.exec(String(code).trim());
  if (!m || !ticketsConfigured()) return null;
  return timingSafeEqual(Buffer.from(m[2]), Buffer.from(sign(m[1]))) ? m[1] : null;
}

const PERSON = "seat,name,checked_in,checked_in_at";
const isSeat = (s) => /^OBS27-\d{4,}$/.test(String(s));

/** Checks someone in. Safe if two ushers do it at once: only one of them gets "in". */
export async function checkIn({ code, seat }) {
  if (code !== undefined) {
    if (!ticketsConfigured()) return { kind: "setup" };
    seat = seatFromCode(code);
    if (seat === TEST_SEAT) return { kind: "test" };
  }
  if (!isSeat(seat)) return { kind: "invalid" };
  try {
    const [saved] = await table(`seat=eq.${seat}&checked_in=is.false&select=${PERSON}`, { method: "PATCH", body: { checked_in: true } });
    if (saved) return { kind: "in", person: saved };
    const [found] = await table(`seat=eq.${seat}&select=${PERSON}`);
    return found ? { kind: "already", person: found } : { kind: "invalid" }; // invalid: the registration was removed
  } catch (err) {
    if (missingColumn(err)) return { kind: "setup" };
    throw err;
  }
}

export async function undoCheckIn(seat) {
  if (!isSeat(seat)) return false;
  return (await table(`seat=eq.${seat}&select=seat`, { method: "PATCH", body: { checked_in: false } })).length === 1;
}

/** People matching a name, seat number, email or phone. "0803…", "+234 803…" and "803…" find the same person. */
export async function findPeople(query) {
  const q = String(query).trim().toLowerCase();
  if (q.length < 2) return [];
  const digits = /^[\d\s()+.-]+$/.test(q) ? q.replace(/\D/g, "").replace(/^(234|0+)/, "") : "";
  const found = [];
  for (let after = 0; ;) {
    const page = await table(`select=seat_no,${PERSON},email,phone,org&seat_no=gt.${after}&order=seat_no.asc&limit=1000`);
    for (const r of page) {
      const seatNo = r.seat.replace(/\D*\d*-0*/, "");
      if ([r.name, r.email, r.seat].some((v) => (v || "").toLowerCase().includes(q)) || (digits && digits === seatNo)
        || (digits.length >= 4 && (r.phone || "").replace(/\D/g, "").includes(digits))) found.push(r);
    }
    if (page.length < 1000) break;
    after = page.at(-1).seat_no;
  }
  return found.slice(0, 20).map(({ seat, name, org, checked_in, checked_in_at }) => ({ seat, name, org, checked_in, checked_in_at }));
}
