// Server-only: sends ticket emails through Resend, each person once, and can be stopped and continued at any time.
import "server-only";
import { missingColumn, table } from "./server";
import { TEST_SEAT, ticketsConfigured } from "./tickets";
import { ticketEmail } from "./ticketEmail";

const KEY = process.env.RESEND_API_KEY || "";
const FROM = process.env.RESEND_FROM || "";
const API = process.env.RESEND_API_URL || "https://api.resend.com/emails";
const STALE_MS = 10 * 60_000; // a claim this old belongs to a run that died half way
const RUN_MS = 20_000;        // stay well inside the host's time limit; the page asks again for the next batch
const GAP_MS = 250;           // Resend allows 10 requests a second for the whole team, website included

/** Nothing goes to registrants unless this is "on" in the hosting settings, whoever is signed in. */
const unlocked = () => process.env.TICKET_SENDING === "on";
const emailReady = () => Boolean(KEY && FROM) && ticketsConfigured();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const count = async (filter) => (await table(`select=seat_no&limit=1${filter}`, { count: true })).total;

export async function ticketStatus() {
  const setup = { secret: ticketsConfigured(), resend: Boolean(KEY && FROM), unlocked: unlocked(), columns: true };
  try {
    const [total, sent, failed] = await Promise.all([
      count(""), count("&ticket_sent_at=not.is.null"),
      table("select=seat,name,email,ticket_error&ticket_error=not.is.null&ticket_sent_at=is.null&order=seat_no.asc&limit=200"),
    ]);
    return { setup, total, sent, failed, waiting: Math.max(0, total - sent - failed.length) };
  } catch (err) {
    if (!missingColumn(err)) throw err;
    return { setup: { ...setup, columns: false }, total: await count(""), sent: 0, failed: [], waiting: 0 };
  }
}

/** Sends one email. `key` stops Resend sending the same ticket twice within 24 hours, even if its answer never reached us. */
async function send(to, person, { key, subject } = {}) {
  const mail = await ticketEmail(person);
  let res;
  try {
    res = await fetch(API, {
      method: "POST", signal: AbortSignal.timeout(12_000),
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...(key && { "Idempotency-Key": key }) },
      body: JSON.stringify({ from: FROM, to: [to], ...mail, ...(subject && { subject }) }),
    });
  } catch { return { stop: "network" }; }
  if (res.ok) return { ok: true };
  const { name = "", message = "" } = await res.json().catch(() => ({}));
  console.error("[tickets] Resend", res.status, name, message);
  if (name === "invalid_idempotent_request") return { ok: true }; // already accepted under this key
  if (name === "daily_quota_exceeded") return { stop: "daily" };
  if (name === "monthly_quota_exceeded") return { stop: "monthly" };
  if (res.status === 429 || res.status === 409) return { stop: "busy" };
  if (res.status >= 500) return { stop: "network" };
  // A bad address is that person's problem; anything else (key, sender, domain) would fail for everyone.
  if ((res.status === 422 || res.status === 400) && /[`'"]to[`'"]|recipient/i.test(message)) return { person: message.slice(0, 200) };
  return { stop: "rejected", message: message.slice(0, 200) };
}

export async function sendTest(email) {
  if (!emailReady()) return { stop: "setup" };
  return send(email, { name: "Test Guest", seat: TEST_SEAT }, { subject: "[Test] Your check-in ticket for OBS Conference ’27" });
}

const update = (seatNo, body, extra = "") => table(`seat_no=eq.${seatNo}${extra}&select=seat_no,seat,name,email`, { method: "PATCH", body });

/** Sends up to `limit` tickets to people who haven't had one, lowest seat first. */
export async function sendTickets(limit) {
  if (!emailReady()) return { sent: 0, stop: "setup" };
  if (!unlocked()) return { sent: 0, stop: "locked" };
  const started = Date.now();
  const free = `&ticket_sent_at=is.null&ticket_error=is.null&or=(ticket_claimed_at.is.null,ticket_claimed_at.lt.${new Date(started - STALE_MS).toISOString()})`;
  const queue = await table(`select=seat_no${free}&order=seat_no.asc&limit=${limit}`);
  let sent = 0;
  for (const { seat_no } of queue) {
    if (Date.now() - started > RUN_MS) break;
    const [person] = await update(seat_no, { ticket_claimed_at: new Date().toISOString() }, free);
    if (!person) continue; // someone else is sending this one
    const result = await send(person.email, person, { key: `obs27-ticket/${person.seat}` });
    if (result.ok) {
      await update(seat_no, { ticket_sent_at: new Date().toISOString(), ticket_claimed_at: null });
      sent++;
    } else if (result.person) {
      await update(seat_no, { ticket_error: result.person, ticket_claimed_at: null });
    } else {
      await update(seat_no, { ticket_claimed_at: null });
      return { sent, stop: result.stop, message: result.message };
    }
    await pause(GAP_MS);
  }
  return { sent, done: queue.length === 0 };
}

/** Puts people whose email failed back in the queue, after their address has been corrected in Supabase. */
export const retryFailed = () => table("ticket_error=not.is.null&ticket_sent_at=is.null&select=seat_no", { method: "PATCH", body: { ticket_error: null } });
