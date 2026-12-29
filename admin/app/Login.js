"use client";
import { useState } from "react";
import Snow, { Star } from "./Snow";
import Tree from "./Tree";

export default function Login({ ready }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(ready ? "" : "The portal is not set up yet.");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    if (res.ok) return window.location.reload();
    setError((await res.json().catch(() => ({}))).error || "Something went wrong.");
    setBusy(false);
  }

  return (
    <main className="login">
      <Snow />
      <form onSubmit={submit} className="login-card">
        <Tree className="login-tree" />
        <p className="kicker"><Star size={11} /> OBS Conference ’27</p>
        <h1>Admin portal</h1>
        <p className="greeting">Merry Christmas. Sign in to see who’s coming.</p>
        <label htmlFor="pw">Password</label>
        <input id="pw" type="password" autoComplete="current-password" autoFocus value={password}
          onChange={(e) => setPassword(e.target.value)} required disabled={!ready} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" type="submit" disabled={busy || !ready}>{busy ? "Checking…" : "Open the portal"}</button>
      </form>
    </main>
  );
}
