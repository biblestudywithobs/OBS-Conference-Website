"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const STOPS = {
  daily: "Resend’s daily limit has been reached. It resets at 1 AM Lagos time. Come back then and press Send again; it carries on where it stopped.",
  monthly: "Resend’s monthly limit has been reached. Upgrade the Resend plan, then press Send again.",
  busy: "Resend is busy. Wait a minute, then press Send again.",
  network: "The connection to Resend dropped. Press Send again; nobody will get two.",
  database: "We couldn’t reach the database. Press Send again in a minute.",
  locked: "Sending is locked.",
  setup: "Something isn’t set up yet. See the list above.",
  "signed-out": "You’re signed out. Reload the page and sign in.",
};
const explain = (r) => (r.stop === "rejected" ? `Resend refused the email: ${r.message || "no reason given"}` : r.person ? `Resend refused that address: ${r.person}` : STOPS[r.stop] ?? "Something went wrong. Try again.");

async function post(url, body) {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
    return await res.json();
  } catch { return { sent: 0, stop: "network" }; }
}

export default function Tickets() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [test, setTest] = useState(null);
  const [testing, setTesting] = useState(false);
  const [howMany, setHowMany] = useState("50");
  const [word, setWord] = useState("");
  const [run, setRun] = useState(null); // { sent, target, active, note, bad }
  const stop = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/tickets", { cache: "no-store" });
      if (res.status === 401) return window.location.reload();
      if (!res.ok) throw new Error();
      setData(await res.json()); setError("");
    } catch { setError("We couldn’t load the ticket numbers. Reload to try again."); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function sendTest(e) {
    e.preventDefault();
    setTesting(true); setTest(null);
    const r = await post("/api/tickets/test", { email });
    setTest(r.ok ? { text: `Test sent to ${email}. Open it on a phone, then scan it on the Scan page.` } : { bad: true, text: explain(r) });
    setTesting(false);
  }

  async function sendAll(e) {
    e.preventDefault();
    stop.current = false;
    const target = Math.min(Math.max(1, Math.floor(Number(howMany)) || 1), data.waiting);
    let sent = 0, tries = 0, note = "", bad = false;
    setWord("");
    setRun({ sent, target, active: true });
    while (sent < target && !stop.current) {
      const r = await post("/api/tickets/send", { confirm: "SEND", limit: Math.min(10, target - sent) });
      sent += r.sent || 0;
      setRun({ sent, target, active: true });
      if (r.done) break;
      if ((r.stop === "busy" || r.stop === "network") && tries++ < 3) { await new Promise((ok) => setTimeout(ok, 4000)); continue; }
      if (r.stop) { note = explain(r); bad = true; break; }
      tries = 0;
    }
    if (stop.current && !bad) note = "Stopped. Press Send to carry on.";
    setRun({ sent, target, active: false, note, bad });
    load();
  }

  const s = data?.setup;
  const missing = s ? [
    !s.columns && <>Run <code>supabase/checkin_and_tickets.sql</code> in the Supabase SQL editor.</>,
    !s.secret && <>Add <code>TICKET_SECRET</code> (at least 32 random characters) to this site’s hosting settings.</>,
    !s.resend && <>Add <code>RESEND_API_KEY</code> and <code>RESEND_FROM</code> to this site’s hosting settings.</>,
  ].filter(Boolean) : [];

  return (
    <main className="page">
      <header className="page-head"><h1>Ticket emails</h1><a href="/">Dashboard</a></header>
      {error && <p className="note bad" role="alert">{error}</p>}
      {!data && !error && <p className="muted">Loading…</p>}
      {data && <>
        {missing.length > 0 && <section className="card"><h2>Finish setting up</h2>{missing.map((m, i) => <p key={i} className="note bad">{m}</p>)}<p className="muted">Hosting settings take effect after the site is redeployed.</p></section>}

        <section className="card">
          <dl className="counts">
            <div><dt>Registered</dt><dd>{data.total}</dd></div>
            <div><dt>Ticket sent</dt><dd>{data.sent}</dd></div>
            <div><dt>Waiting</dt><dd>{data.waiting}</dd></div>
          </dl>
        </section>

        <section className="card">
          <h2>1. Send yourself a test</h2>
          <p className="muted">It goes to this address only. Its QR code scans as a test and checks nobody in.</p>
          <form className="row" onSubmit={sendTest}>
            <label>Your email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
            <button className="btn ghost" disabled={testing || !s.secret || !s.resend}>{testing ? "Sending…" : "Send test"}</button>
          </form>
          {test && <p className={`note ${test.bad ? "bad" : "good"}`} role="status">{test.text}</p>}
        </section>

        <section className="card">
          <h2>2. Send to registered people</h2>
          {!s.unlocked && <p className="note"><b>Sending is locked.</b> Nobody can email registrants from here until <code>TICKET_SENDING</code> is set to <code>on</code> in the hosting settings and the site is redeployed.</p>}
          <p className="muted">Each person gets one ticket. You can stop and carry on later. On Resend’s free plan the limit is 100 emails a day, shared with registration emails, so leave some room.</p>
          {s.unlocked && data.waiting > 0 && !run?.active && (
            <form className="row" onSubmit={sendAll}>
              <label>How many now ({data.waiting} waiting)<input type="number" min="1" max={data.waiting} value={howMany} onChange={(e) => setHowMany(e.target.value)} required /></label>
              <label>Type SEND to confirm<input value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" required /></label>
              <button className="btn" disabled={word !== "SEND" || missing.length > 0}>Send tickets</button>
            </form>
          )}
          {s.unlocked && data.waiting === 0 && !run?.active && <p className="note good">Nobody is waiting for a ticket.</p>}
          {run && <p className={`note ${run.bad ? "bad" : "good"}`} role="status">{run.active ? "Sending… keep this page open. " : ""}{run.sent} of {run.target} sent. {run.note}</p>}
          {run?.active && <button className="btn ghost" onClick={() => { stop.current = true; }}>Stop</button>}
        </section>

        {data.failed.length > 0 && (
          <section className="card">
            <h2>Couldn’t be sent ({data.failed.length})</h2>
            <p className="muted">Correct the address in Supabase, then put them back in the queue. They can still check in by name.</p>
            <ul className="people">{data.failed.map((f) => <li key={f.seat}><div><b>{f.name}</b><small>{f.seat} · {f.email}</small><small>{f.ticket_error}</small></div></li>)}</ul>
            <button className="btn ghost" onClick={async () => { await post("/api/tickets"); load(); }}>Put back in the queue</button>
          </section>
        )}
      </>}
    </main>
  );
}
