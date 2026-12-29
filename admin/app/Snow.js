"use client";
import { useEffect, useRef } from "react";

// Light snowfall behind the page. Off when the user prefers reduced motion or turns it off.
export default function Snow({ on = true }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!on || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current, ctx = c.getContext("2d");
    let w, h, raf, flakes;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const vw = c.clientWidth || document.documentElement.clientWidth, vh = c.clientHeight || innerHeight;
      w = c.width = vw * dpr; h = c.height = vh * dpr;
      const n = Math.round(Math.min(90, vw / 14));
      flakes = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: (Math.random() * 1.8 + 0.6) * dpr,
        s: (Math.random() * 0.5 + 0.25) * dpr, d: Math.random() * Math.PI * 2, a: Math.random() * 0.5 + 0.35,
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s; f.d += 0.01; f.x += Math.sin(f.d) * 0.3 * dpr;
        if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
        ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fillStyle = "#fff8ea"; ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    resize(); draw();
    addEventListener("resize", resize);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", resize); ctx.clearRect(0, 0, w, h); };
  }, [on]);
  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}

export function Star({ size = 18, className = "" }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1.5l2.6 7.1 7.4.3-5.8 4.6 2 7.2L12 16.5l-6.2 4.2 2-7.2L2 8.9l7.4-.3z" fill="currentColor" />
    </svg>
  );
}

export function Holly({ className = "" }) {
  return (
    <svg className={className} width="54" height="30" viewBox="0 0 54 30" aria-hidden="true">
      <path d="M26 15C20 4 8 2 2 6c5 1 6 5 4 8 4-1 7 1 7 5 3-3 8-3 13-4z" fill="#1f7a46" />
      <path d="M28 15c6-11 18-13 24-9-5 1-6 5-4 8-4-1-7 1-7 5-3-3-8-3-13-4z" fill="#17603a" />
      <circle cx="24" cy="19" r="4" fill="#d0333d" /><circle cx="31" cy="20" r="4" fill="#b8262f" /><circle cx="27.5" cy="13.5" r="4" fill="#e0454e" />
      <circle cx="26.3" cy="12.3" r="1.1" fill="#fff" opacity=".55" />
    </svg>
  );
}
