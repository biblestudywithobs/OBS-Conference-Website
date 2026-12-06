"use client";
// "I have registered" share card: verse (bible-api.com) + optional photo → 1080×1920 image
// for WhatsApp status / Instagram stories. Everything is drawn in the browser; the photo never
// leaves the device.
import { useEffect, useMemo, useRef, useState } from "react";

const BOOKS = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"];
const TRANSLATIONS = [["kjv", "KJV"], ["web", "WEB"], ["bbe", "BBE"]];
const SITE = "conference.biblestudywithobs.com";
const C = { forest: "#0b1f14", green: "#1f4a2e", greenText: "#1f6b3a", red: "#c8372d", gold: "#e9b949", sand: "#f2e3c3", paper: "#fffdf7", details: "#f6ecd6", ink: "#1b1b1b", muted: "#5c5c52" };
const W = 1080, H = 1920;
const REF_RE = /^\s*((?:[123]\s?)?[a-z][a-z ]*?)\s*(\d+)\s*:\s*(\d+)(?:\s*-\s*(\d+))?\s*$/i;

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

function wrap(ctx, text, maxW) {
  const words = text.split(/\s+/), lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

async function draw(canvas, { name, verse, reference, photo }) {
  await Promise.all([
    document.fonts.load('400 100px "Bebas Neue"'),
    document.fonts.load('700 30px Montserrat'),
    document.fonts.load('400 30px Montserrat'),
    document.fonts.load('italic 500 30px Montserrat'),
    document.fonts.load('500 30px Montserrat'),
  ]).catch(() => {});
  const [logo, envelope] = await Promise.all([loadImage("/assets/obs-logo-gold.png"), loadImage("/email/envelope.png")]).catch(() => []);
  const ctx = canvas.getContext("2d");
  const DISPLAY = '"Bebas Neue", Impact, sans-serif', BODY = "Montserrat, Arial, sans-serif";
  ctx.textBaseline = "alphabetic";

  // background + header
  ctx.fillStyle = C.forest; ctx.fillRect(0, 0, W, H);
  if (logo) { const lh = 54, lw = (logo.width / logo.height) * lh; ctx.drawImage(logo, 70, 70, lw, lh); }
  ctx.fillStyle = C.paper; ctx.font = `700 34px ${BODY}`; ctx.fillText("Conference ’27", 70 + 120, 111);
  ctx.fillStyle = C.gold; ctx.font = `600 24px ${BODY}`; ctx.textAlign = "right";
  ctx.letterSpacing = "4px"; ctx.fillText("I’M REGISTERED", W - 70, 108); ctx.textAlign = "left";

  // hero panel: title, then photo (or envelope) + name
  const px = 50, pw = W - 100;
  ctx.fillStyle = C.sand; ctx.fillRect(px, 180, pw, 800);
  ctx.fillStyle = C.greenText; ctx.font = `700 26px ${BODY}`; ctx.letterSpacing = "5px";
  ctx.fillText("SEE YOU AT OBS CONFERENCE ’27", px + 60, 260);
  ctx.letterSpacing = "0px";
  ctx.font = `400 168px ${DISPLAY}`;
  ctx.fillStyle = C.green; ctx.fillText("I HAVE", px + 60, 420);
  ctx.fillStyle = C.red; ctx.fillText("REGISTERED.", px + 60, 570);

  const bx = px + 60, by = 620, bw = 280, bh = 310;
  if (photo) {
    const s = Math.max(bw / photo.width, bh / photo.height), sw = bw / s, sh = bh / s;
    ctx.save(); rr(ctx, bx, by, bw, bh, 24); ctx.clip();
    ctx.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, bx, by, bw, bh);
    ctx.restore();
    ctx.strokeStyle = C.gold; ctx.lineWidth = 8; rr(ctx, bx, by, bw, bh, 24); ctx.stroke();
  } else if (envelope) {
    const eh = (envelope.height / envelope.width) * bw;
    ctx.drawImage(envelope, bx, by + (bh - eh) / 2, bw, eh);
  }
  const nx = bx + bw + 50, nw = px + pw - 60 - nx;
  if (name) {
    let ns = 96; ctx.font = `400 ${ns}px ${DISPLAY}`;
    while (ctx.measureText(name.toUpperCase()).width > nw && ns > 48) { ns -= 4; ctx.font = `400 ${ns}px ${DISPLAY}`; }
    ctx.fillStyle = C.green; ctx.fillText(name.toUpperCase(), nx, by + 150);
  }
  ctx.fillStyle = C.ink; ctx.font = `500 30px ${BODY}`;
  wrap(ctx, name ? "is coming to OBS Conference ’27. Will you join me?" : "I’m coming to OBS Conference ’27. Will you join me?", nw)
    .forEach((l, i) => ctx.fillText(l, nx, by + (name ? 210 : 120) + i * 44));

  // verse panel
  let y = 980;
  ctx.fillStyle = C.paper; ctx.fillRect(px, y, pw, 520);
  ctx.fillStyle = C.greenText; ctx.font = `700 24px ${BODY}`; ctx.letterSpacing = "5px";
  ctx.fillText("A WORD I’M HOLDING ON TO", px + 60, y + 80); ctx.letterSpacing = "0px";
  const text = verse ? `“${verse.trim()}”` : "“Thy word is a lamp unto my feet, and a light unto my path.”";
  const ref = verse ? reference : "Psalm 119:105 (KJV)";
  let size = 46, lines;
  do { ctx.font = `italic 500 ${size}px ${BODY}`; lines = wrap(ctx, text, pw - 120); size -= 2; }
  while (lines.length * size * 1.4 > 300 && size > 22);
  size += 2;
  const lh = size * 1.4;
  ctx.fillStyle = C.ink;
  lines.forEach((l, i) => ctx.fillText(l, px + 60, y + 140 + i * lh + size * 0.4));
  ctx.fillStyle = C.green; ctx.font = `700 32px ${BODY}`;
  ctx.fillText(ref, px + 60, Math.min(y + 140 + lines.length * lh + 40, y + 480));

  // event details
  y = 1500;
  ctx.fillStyle = C.details; ctx.fillRect(px, y, pw, 230);
  const col = (label, value, x, yy) => {
    ctx.fillStyle = C.muted; ctx.font = `400 24px ${BODY}`; ctx.fillText(label, x, yy);
    ctx.fillStyle = C.green; ctx.font = `700 32px ${BODY}`; ctx.fillText(value, x, yy + 44);
  };
  col("Date", "January 9, 2027", px + 60, y + 70);
  col("Time", "9 AM–5 PM WAT", px + 540, y + 70);
  ctx.fillStyle = C.muted; ctx.font = `400 24px ${BODY}`; ctx.fillText("Where", px + 60, y + 170);
  ctx.fillStyle = C.green; ctx.font = `700 28px ${BODY}`;
  ctx.fillText("Scripture Union House, Samonda, Ibadan", px + 160, y + 170, pw - 200);

  // footer
  ctx.fillStyle = C.paper; ctx.font = `700 34px ${BODY}`;
  ctx.fillText("Register free →", 70, 1820);
  ctx.fillStyle = C.gold; ctx.font = `600 30px ${BODY}`; ctx.fillText(SITE, 70, 1866);
  ctx.textAlign = "right"; ctx.fillStyle = "#cfc8b6"; ctx.font = `400 24px ${BODY}`;
  ctx.fillText("Bring your Bible.", W - 70, 1806); ctx.fillText("Bring your questions.", W - 70, 1840);
  ctx.fillStyle = C.gold; ctx.font = `700 24px ${BODY}`; ctx.fillText("Come as you are.", W - 70, 1874);
  ctx.textAlign = "left";
}

export default function ShareCard({ defaultName = "" }) {
  const [name, setName] = useState(defaultName.split(" ")[0] || "");
  const [refText, setRefText] = useState("");
  const [translation, setTranslation] = useState("kjv");
  const [verse, setVerse] = useState({ text: "", reference: "" });
  const [verseState, setVerseState] = useState("idle"); // idle | loading | ok | notfound | error
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [showBooks, setShowBooks] = useState(false);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef(null);

  // book-name suggestions while the user is still typing the book
  const suggestions = useMemo(() => {
    const q = refText.trim().toLowerCase();
    if (!q || /\d+\s*:/.test(q) || /[a-z]\s+\d/.test(q)) return [];
    return BOOKS.filter((b) => b.toLowerCase().startsWith(q) || b.toLowerCase().replace(/^\d /, "").startsWith(q)).slice(0, 6);
  }, [refText]);

  // fetch the verse once a full reference is typed
  useEffect(() => {
    const m = refText.match(REF_RE);
    if (!m) { setVerseState("idle"); setVerse({ text: "", reference: "" }); return; }
    const [, book, ch, v1, v2] = m;
    if (v2 && Number(v2) - Number(v1) > 4) { setVerseState("toolong"); return; }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setVerseState("loading");
      try {
        const q = encodeURIComponent(`${book.trim()} ${ch}:${v1}${v2 ? "-" + v2 : ""}`);
        const r = await fetch(`https://bible-api.com/${q}?translation=${translation}`, { signal: ctl.signal });
        if (r.status === 404) { setVerseState("notfound"); return; }
        if (!r.ok) throw new Error(String(r.status));
        const d = await r.json();
        const text = (d.verses || []).map((x) => x.text.trim()).join(" ").replace(/\s+/g, " ");
        setVerse({ text, reference: `${d.reference} (${translation.toUpperCase()})` });
        setVerseState("ok");
      } catch (e) { if (e.name !== "AbortError") setVerseState("error"); }
    }, 500);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [refText, translation]);

  // redraw the card whenever anything changes
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const c = canvasRef.current; if (!c) return;
      await draw(c, { name: name.trim(), verse: verseState === "ok" ? verse.text : "", reference: verse.reference, photo });
      if (!cancelled) setPreview(c.toDataURL("image/jpeg", 0.8));
    })();
    return () => { cancelled = true; };
  }, [name, verse, verseState, photo]);

  const onPhoto = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    try { setPhoto(await loadImage(url)); } catch { /* not an image */ }
  };

  const blob = () => new Promise((res) => canvasRef.current.toBlob(res, "image/jpeg", 0.92));
  const download = async () => {
    const b = await blob(); const a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = "obs-conference-27.jpg"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const share = async () => {
    setBusy(true);
    try {
      const file = new File([await blob()], "obs-conference-27.jpg", { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `I’ve registered for OBS Conference ’27! Register free: https://${SITE}` });
      } else await download();
    } catch (e) { if (e?.name !== "AbortError") await download(); }
    finally { setBusy(false); }
  };

  const hint = { loading: "Finding the verse…", notfound: "We couldn’t find that verse. Check the book, chapter and verse.", error: "Couldn’t reach the Bible service. Try again in a moment.", toolong: "Pick up to 5 verses so it fits on the card." }[verseState];

  return (
    <section className="share-card" aria-labelledby="share-heading">
      <h4 id="share-heading">Tell your friends you’re coming</h4>
      <p className="share-intro">Make an “I have registered” card for your WhatsApp status or Instagram story.</p>

      <div className="share-grid">
        <div className="share-fields">
          <label>
            <span>Your name on the card</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={28} />
          </label>

          <div className="share-verse">
            <label htmlFor="share-ref"><span>Your verse</span></label>
            <div className="share-ref-row">
              <div className="share-ref-wrap">
                <input id="share-ref" value={refText} placeholder="e.g. Psalm 119:105" autoComplete="off"
                  role="combobox" aria-expanded={showBooks && suggestions.length > 0} aria-controls="share-books"
                  onChange={(e) => { setRefText(e.target.value); setShowBooks(true); }}
                  onBlur={() => setTimeout(() => setShowBooks(false), 150)} />
                {showBooks && suggestions.length > 0 && (
                  <ul id="share-books" role="listbox" className="share-books">
                    {suggestions.map((b) => (
                      <li key={b} role="option" aria-selected="false"
                        onMouseDown={(e) => { e.preventDefault(); setRefText(b + " "); setShowBooks(false); document.getElementById("share-ref")?.focus(); }}>
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <select value={translation} onChange={(e) => setTranslation(e.target.value)} aria-label="Bible translation">
                {TRANSLATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <p className="share-hint" aria-live="polite">
              {verseState === "ok" ? <><em>“{verse.text}”</em> — {verse.reference}</> : hint || "Type a book, then chapter:verse."}
            </p>
          </div>

          <label className="share-photo">
            <span>Your photo (optional)</span>
            <input type="file" accept="image/*" onChange={onPhoto} />
          </label>
          <p className="share-note">Your photo stays on your phone. It isn’t uploaded anywhere.</p>

          <div className="share-actions">
            <button type="button" className="primary-action" onClick={share} disabled={busy || !preview}>Share to status</button>
            <button type="button" className="share-download" onClick={download} disabled={!preview}>Download image</button>
          </div>
        </div>

        <div className="share-preview">
          {preview ? <img src={preview} alt="Preview of your I have registered card" /> : <div className="share-preview-empty" />}
        </div>
      </div>
      <canvas ref={canvasRef} width={W} height={H} hidden />
    </section>
  );
}
