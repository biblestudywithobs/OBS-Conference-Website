"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const EVERY_MS = 120;     // about 8 looks a second
const SIZE = 480;         // pixels decoded: enough for a phone screen held at arm's length, light enough for old phones
const SAME_CODE_MS = 2500; // a code still in view isn't a second scan

/** Runs the back camera in `video` and calls `onCode` once each time a QR code is shown to it. */
export function useQrCamera(onCode) {
  const video = useRef(null);
  const [state, setState] = useState("off"); // off | starting | on | blocked | missing | busy | insecure
  const stopRef = useRef(() => {});
  const handler = useRef(onCode);
  useEffect(() => { handler.current = onCode; });

  const start = useCallback(async () => {
    stopRef.current();
    if (!navigator.mediaDevices?.getUserMedia) return setState("insecure"); // browsers hide the camera without https
    let stopped = false;
    let stream, timer, lock;
    stopRef.current = () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      lock?.release().catch(() => {});
    };
    setState("starting");
    try {
      const [{ default: jsQR }, media] = await Promise.all([
        import("jsqr"),
        navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } })
          .then((m) => { stream = m; return m; }),
      ]);
      const el = video.current;
      if (stopped || !el) return media.getTracks().forEach((t) => t.stop());
      media.getVideoTracks()[0].addEventListener("ended", () => { if (!stopped) { stopRef.current(); setState("busy"); } });
      el.srcObject = media;
      await el.play();
      if (stopped) return;
      setState("on");
      navigator.wakeLock?.request("screen").then((l) => { if (stopped) l.release(); else lock = l; }).catch(() => {});

      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SIZE;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      let last = "", seenAt = 0;
      const look = () => {
        if (stopped) return;
        const side = Math.min(el.videoWidth, el.videoHeight); // the same centre square the usher sees
        if (side && el.readyState >= 2) {
          ctx.drawImage(el, (el.videoWidth - side) / 2, (el.videoHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
          const text = jsQR(ctx.getImageData(0, 0, SIZE, SIZE).data, SIZE, SIZE)?.data;
          if (text) {
            const now = Date.now();
            const again = text === last && now - seenAt < SAME_CODE_MS;
            last = text;
            seenAt = now;
            if (!again) handler.current(text);
          }
        }
        timer = setTimeout(look, EVERY_MS);
      };
      look();
    } catch (err) {
      if (stopped) return;
      stopRef.current();
      const name = err.name;
      setState(name === "NotAllowedError" ? "blocked" : name === "NotFoundError" || name === "OverconstrainedError" ? "missing" : "busy");
    }
  }, []);

  // Phones freeze the picture when the browser goes to the background, so stop there and start again on return.
  useEffect(() => {
    let resume = false;
    const change = () => {
      if (document.visibilityState === "hidden") {
        resume = !!video.current?.srcObject && video.current.srcObject.active;
        if (resume) { stopRef.current(); setState("off"); }
      } else if (resume) { resume = false; start(); }
    };
    document.addEventListener("visibilitychange", change);
    return () => { document.removeEventListener("visibilitychange", change); stopRef.current(); };
  }, [start]);

  return { video, state, start };
}
