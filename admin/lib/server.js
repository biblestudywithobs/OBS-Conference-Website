// Server-only helpers: the admin session cookie and Supabase reads. Never import from a client component.
import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const SB_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const SB_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const PASSWORD = process.env.ADMIN_PASSWORD || "";
export const COOKIE = "obs_admin";
export const SESSION_DAYS = 14;

// The session token is derived from the password, so changing ADMIN_PASSWORD signs everyone out.
const token = () => createHmac("sha256", PASSWORD + "|" + SB_KEY).update("obs-conference-admin-v1").digest("hex");

const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

export const configured = () => Boolean(SB_URL && SB_KEY && PASSWORD);
export const passwordMatches = (p) => configured() && same(createHmac("sha256", "cmp").update(String(p)).digest("hex"),
  createHmac("sha256", "cmp").update(PASSWORD).digest("hex"));
export const sessionToken = () => token();

export async function isAdmin() {
  if (!configured()) return false;
  const c = (await cookies()).get(COOKIE)?.value;
  return Boolean(c) && same(c, token());
}

function headers(extra = {}) {
  const h = { apikey: SB_KEY, "Content-Type": "application/json", ...extra };
  if (SB_KEY.startsWith("eyJ")) h.Authorization = `Bearer ${SB_KEY}`; // legacy service_role JWT
  return h;
}

// Uses the website's own attempt counter (conference_registration_attempt) to slow down password guessing.
export async function tooManyLogins(ip) {
  try {
    const res = await fetch(`${SB_URL}/rest/v1/rpc/conference_registration_attempt`, {
      method: "POST", headers: headers(), cache: "no-store", signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ k: `admin-login:${ip}`, window_seconds: 900 }),
    });
    if (!res.ok) return false;
    return (await res.json()) > 10;
  } catch { return false; }
}

const COLUMNS = "seat_no,seat,name,email,phone,city,other_city,org,first_time,accommodation,merch,created_at";
const PAGE = 1000;

/** Registrations with seat_no > after (all of them when after = 0), oldest first, plus the exact total. */
export async function registrationsAfter(after = 0) {
  const rows = [];
  let total = 0;
  for (let from = 0; ; from += PAGE) {
    const url = `${SB_URL}/rest/v1/conference_registrations?select=${COLUMNS}&seat_no=gt.${Number(after) || 0}&order=seat_no.asc`;
    const res = await fetch(url, {
      headers: headers({ Prefer: "count=exact", Range: `${from}-${from + PAGE - 1}`, "Range-Unit": "items" }),
      cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (!res.ok && res.status !== 416) throw new Error(`Supabase ${res.status}`);
    const page = res.status === 416 ? [] : await res.json();
    rows.push(...page);
    if (page.length < PAGE) break;
  }
  // Exact total of all registrations (not only the new ones).
  const res = await fetch(`${SB_URL}/rest/v1/conference_registrations?select=seat_no`, {
    method: "HEAD", headers: headers({ Prefer: "count=exact", Range: "0-0" }), cache: "no-store", signal: AbortSignal.timeout(10000),
  });
  total = Number((res.headers.get("content-range") || "").split("/")[1]) || 0;
  return { total, rows };
}

/** One request to the registrations table. Throws an Error carrying Supabase's code, e.g. 42703 for a missing column. */
export async function table(query, { method = "GET", body, count = false } = {}) {
  const prefer = [method !== "GET" && "return=representation", count && "count=exact"].filter(Boolean).join(",");
  const res = await fetch(`${SB_URL}/rest/v1/conference_registrations?${query}`, {
    method, headers: headers(prefer ? { Prefer: prefer } : {}), body: body && JSON.stringify(body),
    cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(`Supabase ${res.status}: ${data?.message || "error"}`), { code: data?.code });
  return count ? { rows: data, total: Number((res.headers.get("content-range") || "").split("/")[1]) || 0 } : data;
}

/** The check-in and ticket columns come from supabase/checkin_and_tickets.sql. */
export const missingColumn = (err) => err?.code === "42703" || err?.code === "PGRST204";
