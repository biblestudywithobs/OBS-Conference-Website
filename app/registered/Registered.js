"use client";
// Phone-only confirmation page shown after registering. The name and seat come from
// sessionStorage (set by RegisterForm), so nothing personal is in the URL.
import { useEffect, useRef, useState } from "react";
import { SuccessPanel } from "../components/RegisterForm";

export default function Registered() {
  const [data, setData] = useState(undefined);
  const headingRef = useRef(null);

  useEffect(() => {
    let d = null;
    try { d = JSON.parse(sessionStorage.getItem("obs-registered") || "null"); } catch {}
    setData(d);
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => { if (data) headingRef.current?.focus(); }, [data]);

  return (
    <div className="registered-page">
      <header className="registered-top">
        <a href="/" aria-label="OBS Conference ’27 home"><img src="/assets/obs-logo-gold.png" alt="OBS" /></a>
        <span>Conference ’27</span>
      </header>
      <main className="registered-main">
        {data === undefined ? null : data ? (
          <SuccessPanel ok={!data.already} seat={data.seat} message={data.message} name={data.name} headingRef={headingRef} againHref="/#register" />
        ) : (
          <div className="registration-form success-state">
            <h3>REGISTER FOR OBS CONFERENCE ’27</h3>
            <p>It’s free. Save your seat in a minute.</p>
            <a className="primary-action" href="/#register">Go to registration</a>
          </div>
        )}
      </main>
    </div>
  );
}
