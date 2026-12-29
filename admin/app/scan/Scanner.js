"use client";
import { useRef, useState } from "react";
import { useQrCamera } from "./useQrCamera";

const time = (iso) => new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit" });

const CAMERA_HELP = {
  blocked: ["Camera is blocked", "Allow the camera for this site in your browser’s settings, then try again."],
  missing: ["No camera found", "Open this page on a phone, or find the person by name below."],
  busy: ["Camera stopped", "Another app may be using it. Close that app, then try again."],
  insecure: ["Camera needs a secure address", "Open this page at its https:// address."],
};
const MESSAGES = {
  test: ["Test ticket works", "The code and the scanner are fine. Nobody was checked in."],
  invalid: ["Not a valid ticket", "This isn’t one of our QR codes. Find the person by name below."],
  setup: ["Not set up yet", "Nobody was checked in. Open Ticket emails to see what’s missing."],
  "signed-out": ["You’re signed out", "Nobody was checked in. Sign in again, then scan once more."],
  failed: ["Not saved", "Check your connection, then try again. If it says already checked in, the first try went through."],
};
const PATHS = { ok: "m8 12 3 3 5-6", warn: "M12 7v6m0 4h.01", no: "m9 9 6 6m0-6-6 6" };
const Mark = ({ kind }) => (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" /><path d={PATHS[kind === "in" || kind === "test" || kind === "undone" ? "ok" : kind === "invalid" ? "no" : "warn"]} />
  </svg>
);

async function call(method, body) {
  try {
    const res = await fetch("/api/checkin", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    return await res.json();
  } catch { return { kind: "failed" }; }
}

export default function Scanner() {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [undoFailed, setUndoFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState(null);
  const [searchError, setSearchError] = useState("");
  const working = useRef(false);
  const last = useRef(null);

  // One request at a time, so a second code can't replace the first person's result while it's still saving.
  async function run(task) {
    if (working.current) return;
    working.current = true; setBusy(true); setUndoFailed(false);
    try { await task(); } finally { working.current = false; setBusy(false); }
  }
  const mark = (person) => setPeople((list) => list?.map((p) => (p.seat === person.seat ? { ...p, ...person } : p)) ?? null);

  const checkIn = (what) => run(async () => {
    last.current = what;
    setResult(null);
    const next = await call("POST", what);
    setResult(next);
    if (next.person) mark(next.person);
    navigator.vibrate?.(next.kind === "in" ? 80 : [80, 80, 80]); // phones that can't vibrate ignore this
  });
  const undo = (person) => run(async () => {
    if (!(await call("DELETE", { seat: person.seat })).undone) return setUndoFailed(true);
    setResult({ kind: "undone", person });
    mark({ seat: person.seat, checked_in: false, checked_in_at: null });
  });

  async function search(e) {
    e.preventDefault();
    setSearchError("");
    try {
      const res = await fetch(`/api/checkin?q=${encodeURIComponent(query)}`, { cache: "no-store", signal: AbortSignal.timeout(20000) });
      if (res.status === 401) return window.location.reload();
      const data = await res.json();
      if (!data.people) throw new Error();
      setPeople(data.people);
    } catch { setPeople(null); setSearchError("Search didn’t work. Check your connection and try again."); }
  }

  const { video, state, start } = useQrCamera((code) => checkIn({ code }));
  const help = CAMERA_HELP[state];

  return (
    <main className="page">
      <header className="page-head"><h1>Scan tickets</h1><a href="/">Dashboard</a></header>

      <div className="view">
        <video ref={video} muted playsInline aria-label="Camera view" className={state === "on" ? "" : "off"} />
        {state === "on" ? (
          <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M2 20V8a6 6 0 0 1 6-6h12M80 2h12a6 6 0 0 1 6 6v12M98 80v12a6 6 0 0 1-6 6H80M20 98H8a6 6 0 0 1-6-6V80" />
          </svg>
        ) : (
          <div className="view-msg" role={help ? "alert" : undefined}>
            <b>{help?.[0] ?? "Point the camera at a ticket’s QR code"}</b>
            <span>{help?.[1] ?? "Each valid ticket is checked in as soon as it’s read."}</span>
            <button className="btn" onClick={start} disabled={state === "starting"}>{state === "starting" ? "Starting camera…" : help ? "Try again" : "Start camera"}</button>
          </div>
        )}
      </div>

      <div role="status" aria-atomic="true">
        {!result ? <div className="result idle">{busy ? "Checking…" : state === "on" ? "Hold a QR code inside the frame." : "Results show here."}</div>
          : <Result result={result} busy={busy} undoFailed={undoFailed} onUndo={undo} onRetry={() => checkIn(last.current)} />}
      </div>

      <section className="card">
        <h2>No QR code?</h2>
        <form className="row" onSubmit={search}>
          <label>Name, seat number, phone or email
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} minLength={2} required autoComplete="off" />
          </label>
          <button className="btn ghost">Find</button>
        </form>
        {searchError && <p className="error" role="alert">{searchError}</p>}
        {people && (people.length ? (
          <ul className="people">
            {people.map((p) => (
              <li key={p.seat}>
                <div><b>{p.name}</b><small>{p.seat}{p.org ? ` · ${p.org}` : ""}</small></div>
                {p.checked_in ? <span className="in-at">In{p.checked_in_at ? ` at ${time(p.checked_in_at)}` : ""}</span>
                  : <button className="btn" disabled={busy} onClick={() => checkIn({ seat: p.seat })} aria-label={`Check in ${p.name}`}>Check in</button>}
              </li>
            ))}
          </ul>
        ) : <p className="muted">Nobody matches. Try part of the name, or the phone number.</p>)}
      </section>
    </main>
  );
}

function Result({ result, busy, undoFailed, onUndo, onRetry }) {
  const { kind, person } = result;
  if (kind === "undone") return <div className="result"><Mark kind={kind} /><div>Check-in undone for<b>{person.name}</b></div></div>;
  if (kind === "in" || kind === "already") return (
    <div className={`result ${kind}`}>
      <Mark kind={kind} />
      <div>
        {kind === "in" ? "Checked in" : `Already checked in${person.checked_in_at ? ` at ${time(person.checked_in_at)}` : ""}`}
        <b>{person.name}</b>{person.seat}
        {kind === "in" && <div><button onClick={() => onUndo(person)} disabled={busy}>{busy ? "Undoing…" : "Undo"}</button></div>}
        {undoFailed && <p>Undo wasn’t saved. Check your connection and try again.</p>}
      </div>
    </div>
  );
  const [title, text] = MESSAGES[kind] ?? MESSAGES.failed;
  return (
    <div className={`result ${kind}`} >
      <Mark kind={kind} />
      <div>
        <b>{title}</b>{text}
        {kind === "failed" && <div><button onClick={onRetry} disabled={busy}>Try again</button></div>}
        {kind === "signed-out" && <div><button onClick={() => window.location.reload()}>Sign in</button></div>}
      </div>
    </div>
  );
}
