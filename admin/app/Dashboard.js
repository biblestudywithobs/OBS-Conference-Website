"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Snow, { Star } from "./Snow";
import Tree from "./Tree";

const POLL_MS = 5000;
const smooth = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const CONFERENCE = new Date("2027-01-09T09:00:00+01:00");
const lagos = { timeZone: "Africa/Lagos" };
const dayKey = (d) => new Date(d).toLocaleDateString("en-CA", lagos);
const fmtTime = (d) => new Date(d).toLocaleString("en-GB", { ...lagos, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const cityOf = (r) => (r.city === "Other" && r.other_city ? r.other_city : r.city || "—").trim();
const tidy = (s) => (s || "").trim().replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function countBy(rows, fn) {
  const m = new Map();
  for (const r of rows) { const k = fn(r); if (k) m.set(k, (m.get(k) || 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function toCSV(rows) {
  const cols = ["seat", "name", "email", "phone", "city", "org", "first_time", "accommodation", "merch", "created_at"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(c === "city" ? cityOf(r) : r[c])).join(","))].join("\n");
}

export default function Dashboard() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(null);
  const [status, setStatus] = useState("connecting"); // live | offline | connecting
  const [lastAt, setLastAt] = useState(null);
  const [fresh, setFresh] = useState(new Set());
  const [toast, setToast] = useState(null);
  const [query, setQuery] = useState("");
  const [, tick] = useState(0);
  const [snow, setSnow] = useState(true);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { setScrolled(window.scrollY > 600); ticking = false; });
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  function jumpTo(seatNo) {
    setQuery("");
    setToast(null);
    requestAnimationFrame(() => {
      document.getElementById(`seat-${seatNo}`)?.scrollIntoView({ behavior: smooth(), block: "center", inline: "start" });
    });
  }
  const maxSeat = useRef(0);
  const loaded = useRef(false);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  useEffect(() => {
    let stop = false, timer;
    async function poll(full = false) {
      try {
        const res = await fetch(`/api/registrations?after=${full ? 0 : maxSeat.current}`, { cache: "no-store" });
        if (res.status === 401) return window.location.reload();
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (stop) return;
        if (full) { setRows(data.rows); }
        else if (data.rows.length) {
          setRows((prev) => [...prev, ...data.rows]);
          if (loaded.current) {
            const ids = data.rows.map((r) => r.seat_no);
            setFresh((s) => new Set([...s, ...ids]));
            setTimeout(() => setFresh((s) => { const n = new Set(s); ids.forEach((i) => n.delete(i)); return n; }), 12000);
            const last = data.rows[data.rows.length - 1];
            setToast({ text: data.rows.length === 1 ? `${last.name} just registered · ${last.seat}` : `${data.rows.length} new registrations`, seat: last.seat_no });
            setTimeout(() => setToast(null), 8000);
          }
        }
        if (data.rows.length) maxSeat.current = Math.max(maxSeat.current, ...data.rows.map((r) => r.seat_no));
        setTotal(data.total);
        setLastAt(Date.now());
        setStatus("live");
        loaded.current = true;
        // A registration was removed in Supabase: reload everything so the list matches.
        if (!full && data.total < (rowsRef.current.length + data.rows.length)) return poll(true);
      } catch { if (!stop) setStatus("offline"); }
      if (!stop) timer = setTimeout(() => poll(), POLL_MS);
    }
    poll(true);
    const clock = setInterval(() => tick((t) => t + 1), 1000);
    const wake = () => { if (document.visibilityState === "visible") { clearTimeout(timer); poll(); } };
    document.addEventListener("visibilitychange", wake);
    return () => { stop = true; clearTimeout(timer); clearInterval(clock); document.removeEventListener("visibilitychange", wake); };
  }, []);

  useEffect(() => { setSnow(localStorage.getItem("obs-snow") !== "off"); }, []);
  const toggleSnow = () => setSnow((v) => { localStorage.setItem("obs-snow", v ? "off" : "on"); return !v; });

  useEffect(() => { document.title = total == null ? "OBS ’27 Admin" : `(${total}) OBS ’27 Admin`; }, [total]);

  const stats = useMemo(() => {
    const today = dayKey(Date.now());
    const merch = countBy(rows, (r) => (r.merch || "").replace(/\s*\(.*\)$/, ""));
    const sizes = countBy(rows, (r) => (r.merch || "").match(/\((.+)\)$/)?.[1]);
    return {
      today: rows.filter((r) => dayKey(r.created_at) === today).length,
      accommodation: rows.filter((r) => r.accommodation === "Yes").length,
      firstTime: rows.filter((r) => r.first_time === "Yes").length,
      cities: countBy(rows, (r) => tidy(cityOf(r))).slice(0, 8),
      merch, sizes,
      days: Array.from({ length: 14 }, (_, i) => {
        const k = dayKey(Date.now() - (13 - i) * 86400000);
        return { k, n: rows.filter((r) => dayKey(r.created_at) === k).length };
      }),
    };
  }, [rows]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...rows].sort((a, b) => b.seat_no - a.seat_no);
    if (!q) return sorted;
    return sorted.filter((r) => [r.seat, r.name, r.email, r.phone, cityOf(r), r.org].some((v) => (v || "").toLowerCase().includes(q)));
  }, [rows, query]);

  function download() {
    const blob = new Blob([toCSV([...rows].sort((a, b) => a.seat_no - b.seat_no))], { type: "text/csv" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `obs27-registrations-${dayKey(Date.now())}.csv` });
    a.click(); URL.revokeObjectURL(a.href);
  }

  async function logout() { await fetch("/api/logout", { method: "POST" }); window.location.reload(); }

  const ago = lastAt ? Math.max(0, Math.round((Date.now() - lastAt) / 1000)) : null;
  const maxCity = stats.cities[0]?.[1] || 1;

  const share = (n) => (rows.length ? Math.round((n / rows.length) * 100) : 0);

  return (
    <div className="app">
      <Snow on={snow} />
      <header className="bar">
        <div className="bar-in">
          <div className="brand">
            <span className="brand-mark"><Star size={14} /></span>
            <div><b>OBS Conference ’27</b><small>Admin</small></div>
          </div>
          <div className="bar-actions">
            <span className={`live ${status}`} title={lastAt ? `Updated ${ago}s ago` : ""}>
              <i />{status === "live" ? <>Live<span className="hide-sm"> · {ago}s ago</span></> : status === "offline" ? "Reconnecting…" : "Connecting…"}
            </span>
            <button className="btn ghost sq" onClick={toggleSnow} aria-pressed={snow} title={snow ? "Turn snow off" : "Turn snow on"}>
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" /></svg>
              <span className="sr-only">Snow</span>
            </button>
            <button className="btn ghost" onClick={logout}>Sign out</button>
          </div>
        </div>
      </header>

      <main className="dash">
        <section className="intro">
          <p className="kicker">Saturday 9 January 2027 · Ibadan</p>
          <h1>Registrations</h1>
          <p className="greeting">Merry Christmas to the OBS team. Here’s who’s coming.</p>
          <div className="intro-links">
            <a className="btn" href="/scan">Scan tickets</a>
            <a className="btn ghost" href="/tickets">Ticket emails</a>
          </div>
        </section>

        <section className="hero card">
          <div className="hero-copy">
            <p className="label">People registered</p>
            <p className="big" aria-live="polite">{total ?? "—"}</p>
            <div className="hero-pills">
              <span className="pill up">{stats.today > 0 ? `+${stats.today} today` : "None yet today"}</span>
              <span className="pill">{stats.days.reduce((a, d) => a + d.n, 0)} in the last 14 days</span>
            </div>
          </div>
          <Tree className="hero-tree" />
        </section>

        <section className="row-2">
          <Countdown />
          <Spark days={stats.days} />
        </section>

        <section className="tiles">
          <Tile icon="today" tone="green" label="Registered today" value={stats.today} />
          <Tile icon="bed" tone="red" label="Need accommodation" value={stats.accommodation} pct={share(stats.accommodation)} />
          <Tile icon="star" tone="gold" label="First time at OBS" value={stats.firstTime} pct={share(stats.firstTime)} />
        </section>

        <section className="row-2 wide-left">
          <div className="card">
            <h2>Top cities</h2>
            {stats.cities.length === 0 && <p className="muted">No registrations yet.</p>}
            <ul className="bars">
              {stats.cities.map(([c, n]) => (
                <li key={c}>
                  <div className="bar-label"><span>{c}</span><b>{n}</b></div>
                  <div className="track"><i style={{ width: `${(n / maxCity) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h2>Merchandise</h2>
            <ul className="pairs">
              {stats.merch.map(([m, n]) => <li key={m}><span>{m}</span><b>{n}</b></li>)}
            </ul>
            {stats.sizes.length > 0 && <>
              <h3>T-shirt sizes</h3>
              <ul className="chips">{stats.sizes.map(([s, n]) => <li key={s}>{s}<b>{n}</b></li>)}</ul>
            </>}
          </div>
        </section>

        <section className="card table-card">
          <div className="table-head">
            <div><h2>All registrations</h2><p className="muted sub">{query ? `${list.length} of ${rows.length} shown` : `${rows.length} people, newest first`}</p></div>
            <div className="table-tools">
              <label className="search">
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" fill="none" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                <input type="search" placeholder="Search name, email, phone, city" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search registrations" />
              </label>
              <button className="btn" onClick={download} disabled={!rows.length}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" stroke="currentColor" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                CSV
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead><tr><th>Seat</th><th>Name</th><th>Contact</th><th>City</th><th>Details</th><th>Merch</th><th className="right">Registered</th></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.seat_no} id={`seat-${r.seat_no}`} className={fresh.has(r.seat_no) ? "fresh" : ""}>
                    <td><span className="seat" title={r.seat}><span className="seat-pre">{r.seat.replace(/\d+$/, "")}</span>{r.seat.match(/\d+$/)?.[0]}</span></td>
                    <td className="name"><b>{r.name}</b>{r.org && <small>{r.org}</small>}</td>
                    <td className="contact"><a href={`mailto:${r.email}`}>{r.email}</a><a href={`tel:${r.phone}`}>{r.phone}</a></td>
                    <td>{cityOf(r)}</td>
                    <td className="tags">
                      {r.first_time === "Yes" && <span className="t-gold">First time</span>}
                      {r.accommodation === "Yes" && <span className="t-red">Accommodation</span>}
                      {r.first_time !== "Yes" && r.accommodation !== "Yes" && <span className="muted">—</span>}
                    </td>
                    <td className="merch">{r.merch}</td>
                    <td className="when right">{fmtTime(r.created_at)}</td>
                  </tr>
                ))}
                {!list.length && <tr><td colSpan={7} className="muted empty">{rows.length ? "No matches." : "No registrations yet."}</td></tr>}
              </tbody>
            </table>
          </div>

        </section>

        <footer className="foot"><Star size={12} /> Joy to the world · OBS Conference ’27</footer>
      </main>

      {toast && (
        <button className="toast" role="status" onClick={() => jumpTo(toast.seat)}>
          <span className="toast-star"><Star size={14} /></span>{toast.text}<span className="toast-go">View</span>
        </button>
      )}
      <button className={`to-top ${scrolled ? "show" : ""}`} onClick={() => window.scrollTo({ top: 0, behavior: smooth() })} aria-label="Back to top" tabIndex={scrolled ? 0 : -1}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m0 0l-6 6m6-6l6 6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </div>
  );
}

const ICONS = {
  today: <path d="M4 6.5A1.5 1.5 0 015.5 5h13A1.5 1.5 0 0120 6.5v12a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 18.5zM4 10h16M8 3v4M16 3v4" />,
  bed: <path d="M3 18V7M3 14h18v4M21 14v-3a3 3 0 00-3-3h-7v6M7 11.5a1.5 1.5 0 100-.01" />,
  star: <path d="M12 3l2.5 6 6.5.5-5 4.2 1.6 6.3L12 16.6 6.4 20l1.6-6.3-5-4.2 6.5-.5z" />,
};

function Tile({ icon, tone, label, value, pct }) {
  return (
    <div className={`card tile ${tone}`}>
      <div className="tile-top">
        <span className="tile-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{ICONS[icon]}</svg></span>
        <p className="label">{label}</p>
      </div>
      <p className="num">{value}</p>
      {pct != null
        ? <><div className="meter"><i style={{ width: `${pct}%` }} /></div><p className="tile-note">{pct}% of everyone registered</p></>
        : <p className="tile-note">Since midnight, Lagos time</p>}
    </div>
  );
}

function Countdown() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const ms = mounted ? Math.max(0, CONFERENCE - Date.now()) : 1;
  const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  const unit = (n, l) => <div className="cd-unit"><b>{mounted ? String(n).padStart(2, "0") : "––"}</b><span>{l}</span></div>;
  return (
    <div className="card countdown">
      <h2>{ms ? "Countdown to conference day" : "Conference day is here"}</h2>
      <div className="cd-row">{unit(d, "Days")}{unit(h, "Hours")}{unit(m, "Minutes")}{unit(s, "Seconds")}</div>
    </div>
  );
}

function Spark({ days }) {
  const max = Math.max(1, ...days.map((d) => d.n));
  return (
    <div className="card spark">
      <div className="spark-head"><h2>Last 14 days</h2><span className="muted sub">Daily sign-ups</span></div>
      <div className="spark-bars">
        {days.map((d, i) => (
          <div key={d.k} className={`sb ${i === days.length - 1 ? "now" : ""}`} title={`${d.k}: ${d.n}`}>
            <em>{d.n || ""}</em>
            <i style={{ height: `${Math.max(d.n ? 6 : 2, (d.n / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="spark-axis"><span>{new Date(days[0].k).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span><span>Today</span></div>
    </div>
  );
}

const Yn = ({ v }) => <span className={`yn ${v === "Yes" ? "yes" : ""}`}>{v || "—"}</span>;
