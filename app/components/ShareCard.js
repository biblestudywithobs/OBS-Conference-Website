"use client";
// "I have registered" share card → 1080×1920 image for WhatsApp status / Instagram stories.
// Verse search: Qwen 3 suggests references (/api/verse-suggest); the verse text itself always
// comes from bible-api.com. The photo is drawn in the browser and never leaves the device.
import { useEffect, useRef, useState } from "react";

const TRANSLATIONS = [["kjv", "KJV"], ["web", "WEB"], ["bbe", "BBE"]];
const C = { forest: "#0b1f14", green: "#1f4a2e", red: "#c8372d", gold: "#e9b949", sand: "#f2e3c3", ink: "#1b1b1b" };
const W = 1080, H = 1920;
const REF_RE = /^\s*((?:[123]\s?)?[a-z][a-z ]*?)\s*(\d{1,3})\s*:\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*$/i;
const DEFAULT_VERSE = { text: "Thy word is a lamp unto my feet, and a light unto my path.", reference: "Psalm 119:105" };

const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function wrap(ctx, text, maxW) {
  const lines = []; let line = "";
  for (const w of text.split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

async function draw(canvas, { name, verse, photo }) {
  await Promise.all(['400 100px "Bebas Neue"', "italic 500 40px Montserrat", "700 30px Montserrat"].map((f) => document.fonts.load(f))).catch(() => {});
  const envelope = await loadImage("/email/envelope.png").catch(() => null);
  const ctx = canvas.getContext("2d");
  const DISPLAY = '"Bebas Neue", Impact, sans-serif', BODY = "Montserrat, Arial, sans-serif";
  ctx.textAlign = "center"; ctx.letterSpacing = "0px";

  ctx.fillStyle = C.sand; ctx.fillRect(0, 0, W, H);

  // headline
  const fit = (t, max, w) => { let fs = max; ctx.font = `400 ${fs}px ${DISPLAY}`; while (ctx.measureText(t).width > w && fs > 40) { fs -= 4; ctx.font = `400 ${fs}px ${DISPLAY}`; } };
  fit("I HAVE REGISTERED", 160, W - 140); ctx.fillStyle = C.green; ctx.fillText("I HAVE REGISTERED", W / 2, 230);
  fit("FOR THE OBS CONFERENCE 2027", 120, W - 140); ctx.fillStyle = C.red; ctx.fillText("FOR THE OBS CONFERENCE 2027", W / 2, 385);

  // photo — the hero of the card
  const bx = 90, by = 470, bw = W - 180, bh = 960, r = 40;
  ctx.save(); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, r); ctx.clip();
  if (photo) {
    const s = Math.max(bw / photo.width, bh / photo.height), sw = bw / s, sh = bh / s;
    ctx.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, bx, by, bw, bh);
  } else {
    ctx.fillStyle = C.forest; ctx.fillRect(bx, by, bw, bh);
    if (envelope) { const ew = 520, eh = (envelope.height / envelope.width) * ew; ctx.drawImage(envelope, (W - ew) / 2, by + (bh - eh) / 2, ew, eh); }
  }
  ctx.restore();
  ctx.lineWidth = 10; ctx.strokeStyle = C.forest; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, r); ctx.stroke();

  // name
  let y = by + bh + 120;
  if (name) {
    let ns = 120; ctx.font = `400 ${ns}px ${DISPLAY}`;
    while (ctx.measureText(name.toUpperCase()).width > W - 160 && ns > 60) { ns -= 6; ctx.font = `400 ${ns}px ${DISPLAY}`; }
    ctx.fillStyle = C.green; ctx.fillText(name.toUpperCase(), W / 2, y);
    y += 70;
  } else y -= 30;

  // verse
  const v = verse || DEFAULT_VERSE;
  const room = H - 90 - y - 50;
  let size = 40, lines;
  do { ctx.font = `italic 500 ${size}px ${BODY}`; lines = wrap(ctx, `“${v.text}”`, W - 200); size -= 2; }
  while (lines.length * size * 1.35 > room && size > 22);
  size += 2;
  ctx.fillStyle = C.ink;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y + size + i * size * 1.35));
  ctx.fillStyle = C.red; ctx.font = `700 32px ${BODY}`;
  ctx.fillText(v.reference.toUpperCase(), W / 2, Math.min(y + size + lines.length * size * 1.35 + 30, H - 60));
  ctx.textAlign = "left";
}

export default function ShareCard({ defaultName = "" }) {
  const [name, setName] = useState(defaultName.split(" ")[0] || "");
  const [query, setQuery] = useState("");
  const [translation, setTranslation] = useState("kjv");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [aiDown, setAiDown] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [picked, setPicked] = useState(""); // chosen reference
  const [verse, setVerse] = useState(null); // { text, reference }
  const [verseMsg, setVerseMsg] = useState("");
  const [photo, setPhoto] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef(null);

  // Qwen suggestions as the person types
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3 || q === picked) { setSuggestions([]); setSearching(false); return; }
    const local = q.match(REF_RE) ? [{ ref: q.replace(/\s+/g, " "), preview: "" }] : [];
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await fetch("/api/verse-suggest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q }), signal: ctl.signal });
        const d = await r.json();
        const list = [...local, ...(d.suggestions || []).filter((s) => !local.some((l) => l.ref.toLowerCase() === s.ref.toLowerCase()))].slice(0, 5);
        setAiDown(!!d.error && !local.length);
        setSuggestions(list); setActive(list.length ? 0 : -1); setOpen(true);
      } catch (e) { if (e.name !== "AbortError") { setSuggestions(local); setOpen(true); } }
      finally { if (!ctl.signal.aborted) setSearching(false); }
    }, 450);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [query, picked]);

  // exact verse text from bible-api.com
  useEffect(() => {
    if (!picked) return;
    const ctl = new AbortController();
    (async () => {
      setVerseMsg("Loading verse…");
      try {
        const r = await fetch(`https://bible-api.com/${encodeURIComponent(picked)}?translation=${translation}`, { signal: ctl.signal });
        if (!r.ok) { setVerse(null); setVerseMsg(r.status === 404 ? "We couldn’t find that verse. Try another." : "The Bible service is busy. Try again in a moment."); return; }
        const d = await r.json();
        const text = (d.verses || []).map((x) => x.text.trim()).join(" ").replace(/\s+/g, " ");
        setVerse({ text, reference: `${d.reference} · ${translation.toUpperCase()}` }); setVerseMsg("");
      } catch (e) { if (e.name !== "AbortError") setVerseMsg("The Bible service is busy. Try again in a moment."); }
    })();
    return () => ctl.abort();
  }, [picked, translation]);

  // redraw the card
  useEffect(() => {
    let off = false;
    (async () => {
      const c = canvasRef.current; if (!c) return;
      await draw(c, { name: name.trim(), verse, photo });
      if (!off) setPreview(c.toDataURL("image/jpeg", 0.8));
    })();
    return () => { off = true; };
  }, [name, verse, photo]);

  const choose = (s) => { setPicked(s.ref); setQuery(s.ref); setOpen(false); setSuggestions([]); };
  const onKey = (e) => {
    if (!open || !suggestions.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % suggestions.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + suggestions.length) % suggestions.length); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(suggestions[active]); }
    else if (e.key === "Escape") setOpen(false);
  };

  const onPhoto = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    const url = URL.createObjectURL(f);
    try { setPhoto(await loadImage(url)); if (photoUrl) URL.revokeObjectURL(photoUrl); setPhotoUrl(url); } catch { URL.revokeObjectURL(url); }
  };
  const clearPhoto = () => { if (photoUrl) URL.revokeObjectURL(photoUrl); setPhoto(null); setPhotoUrl(""); };

  const blob = () => new Promise((res) => canvasRef.current.toBlob(res, "image/jpeg", 0.92));
  const download = async () => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(await blob()); a.download = "obs-conference-27.jpg"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const share = async () => {
    setBusy(true);
    try {
      const file = new File([await blob()], "obs-conference-27.jpg", { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: "I’ve registered for the OBS Conference 2027! Register free: https://conference.biblestudywithobs.com" });
      else await download();
    } catch (e) { if (e?.name !== "AbortError") await download(); }
    finally { setBusy(false); }
  };

  return (
    <section className="share-card" aria-labelledby="share-heading">
      <h4 id="share-heading">Tell your friends you’re coming</h4>
      <p className="share-intro">Make a card for your WhatsApp status or Instagram story.</p>

      <div className="share-grid">
        <div className="share-preview">
          {preview ? <img src={preview} alt="Preview of your card" /> : <div className="share-preview-empty" />}
        </div>

        <div className="share-fields">
          <div className="sc-field">
            <label htmlFor="sc-name">Name</label>
            <input id="sc-name" className="sc-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Your first name" />
          </div>

          <div className="sc-field">
            <label htmlFor="sc-verse">Bible verse</label>
            <div className="sc-search">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input id="sc-verse" className="sc-input" value={query} autoComplete="off" spellCheck={false}
                placeholder="e.g. John 3:16"
                role="combobox" aria-expanded={open && suggestions.length > 0} aria-controls="sc-suggest" aria-autocomplete="list"
                aria-activedescendant={open && active >= 0 ? `sc-opt-${active}` : undefined}
                onChange={(e) => { setQuery(e.target.value); setPicked(""); }}
                onFocus={() => suggestions.length && setOpen(true)}
                onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={onKey} />
              {searching && <span className="sc-spin" aria-hidden="true" />}
              {open && suggestions.length > 0 && (
                <ul id="sc-suggest" role="listbox" className="sc-suggest">
                  {suggestions.map((s, i) => (
                    <li key={s.ref} id={`sc-opt-${i}`} role="option" aria-selected={i === active} className={i === active ? "on" : ""}
                      onMouseDown={(e) => { e.preventDefault(); choose(s); }} onMouseEnter={() => setActive(i)}>
                      <strong>{s.ref}</strong>{s.preview && <span>{s.preview}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="sc-pills" role="radiogroup" aria-label="Bible translation">
              {TRANSLATIONS.map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={translation === v} className={translation === v ? "on" : ""} onClick={() => setTranslation(v)}>{l}</button>
              ))}
            </div>
            <p className="sc-help" aria-live="polite">
              {verseMsg || (verse ? <>Added <strong>{verse.reference}</strong></> : searching ? "Finding verses…" : aiDown ? "Search is resting right now. Type a reference like “John 3:16”." : "e.g. “lamp unto my feet”, “peace”, or “John 3:16”")}
            </p>
          </div>

          <div className="sc-field">
            <span className="sc-label">Photo</span>
            {photoUrl ? (
              <div className="sc-photo-chosen">
                <img src={photoUrl} alt="" />
                <span>Looking good.</span>
                <label className="sc-link">Change<input type="file" accept="image/*" onChange={onPhoto} hidden /></label>
                <button type="button" className="sc-link" onClick={clearPhoto}>Remove</button>
              </div>
            ) : (
              <label className="sc-drop">
                <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="12" cy="12" r="3.2" /><path d="M8 5l1.5-2h5L16 5" /></svg>
                <span><strong>Add a photo</strong><small>Stays on your phone, never uploaded</small></span>
                <input type="file" accept="image/*" onChange={onPhoto} hidden />
              </label>
            )}
          </div>

          <div className="share-actions">
            <button type="button" className="sc-btn sc-primary" onClick={share} disabled={busy || !preview}>Share to status</button>
            <button type="button" className="sc-btn sc-ghost" onClick={download} disabled={!preview}>Download</button>
          </div>
        </div>
      </div>
      <canvas ref={canvasRef} width={W} height={H} hidden />
    </section>
  );
}
