"use client";

import { useEffect, useState } from "react";

const links = [
  { label: "The experience", href: "#experience" },
  { label: "Facilitators", href: "#facilitators" },
  { label: "Plan your visit", href: "#visit" },
];

// Mobile menu: one entry per section, in page order (as on obsconference.netlify.app)
const mobileLinks = [
  { label: "Come With Questions. Leave With a Deeper Understanding.", href: "#invitation" },
  { label: "Conference Overview", href: "#overview" },
  { label: "What to Expect at OBS Conference", href: "#experience" },
  { label: "In Good Company", href: "#facilitators" },
  { label: "Growing in the Word Begins Here", href: "#visit" },
];

function Icon({ open }: { open: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {open ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
    </svg>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);

  // Close on Escape, and if the screen grows to desktop width
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const mq = window.matchMedia("(min-width: 768px)");
    const onWide = () => mq.matches && setOpen(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-green/15 bg-cream/95 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <a
          href="#"
          className="flex items-center gap-3 font-display text-2xl uppercase leading-none tracking-wide text-green sm:text-3xl"
          aria-label="Open Bible School — Bible Conference ’27, back to top"
          onClick={() => setOpen(false)}
        >
          <img src="/images/obs-logo-green.png" alt="" className="h-7 w-auto sm:h-8" />
          <span>Bible Conference ’27</span>
        </a>

        <ul className="hidden items-center gap-8 text-sm text-green md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="transition hover:text-red">
                {link.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href="#visit"
              className="rounded-sm border border-green/30 px-5 py-2 transition hover:bg-green hover:text-cream"
            >
              Save my seat ↗
            </a>
          </li>
        </ul>

        <button
          type="button"
          className="-mr-2 p-2 text-green md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          <Icon open={open} />
        </button>
      </nav>

      {open && (
        <ul id="mobile-menu" className="border-t border-green/15 px-6 pb-6 md:hidden">
          {mobileLinks.map((link) => (
            <li key={link.href} className="border-b border-green/20">
              <a
                href={link.href}
                className="block py-4 text-[15px] text-green transition hover:text-red"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
