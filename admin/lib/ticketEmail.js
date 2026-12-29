// The ticket email. Same look as the website's seat confirmation email. Table layout and inline styles, so it
// renders in Gmail, Outlook and Apple Mail. The QR code is attached and shown inline: Gmail blocks data: images.
import "server-only";
import QRCode from "qrcode";
import { ticketCode } from "./tickets";

// Keep in step with the public website.
export const EVENT = {
  date: "Saturday, January 9, 2027",
  time: "9 AM–5 PM WAT",
  place: "Scripture Union House, Samonda, Ibadan, Oyo State, Nigeria",
};
const LOGO = "https://conference.biblestudywithobs.com/email/obs-logo-gold.png";
const DISPLAY = "'Bebas Neue','Oswald',Impact,'Arial Narrow Bold',sans-serif";
const BODY = "'Montserrat',Arial,Helvetica,sans-serif";
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const detail = (k, v) => `<p style="margin:0 0 12px"><span style="font-size:12px;color:#5c5c52">${k}</span><br><strong style="color:#1f4a2e">${v}</strong></p>`;

export async function ticketEmail({ name, seat }) {
  const png = await QRCode.toBuffer(ticketCode(seat), { errorCorrectionLevel: "M", margin: 4, scale: 10, color: { dark: "#0b1f14", light: "#ffffff" } });
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>Your check-in ticket</title></head>
<body style="margin:0;padding:0;background:#ece6d8">
<div style="display:none;max-height:0;overflow:hidden">Show this QR code at the door. Your seat number is ${esc(seat)}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ece6d8"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:#0b1f14">
  <tr><td style="padding:18px 24px;font:700 14px ${BODY};color:#fffdf7">
    <img src="${LOGO}" width="34" height="16" alt="OBS" style="vertical-align:middle;border:0;margin-right:10px">Conference ’27
  </td></tr>
  <tr><td style="padding:0 12px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fffdf7"><tr><td style="padding:28px 24px;font:400 15px/1.55 ${BODY};color:#1b1b1b">
      <h1 style="margin:0 0 16px;font:400 46px/1 ${DISPLAY};text-transform:uppercase;color:#1f4a2e">Your check-in ticket</h1>
      <p style="margin:0 0 8px">Hi ${esc(name)},</p>
      <p style="margin:0 0 20px">Show this QR code at the door and we’ll check you in. It’s worth taking a screenshot in case the network is slow on the day.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9efe5;border:1.5px dashed #8fae95;border-radius:6px"><tr><td align="center" style="padding:22px 16px">
        <img src="cid:ticket-qr" width="240" height="240" alt="Your check-in QR code. If you can’t see it, give your seat number at the door." style="display:block;border:0;width:240px;height:240px;background:#ffffff">
        <p style="margin:16px 0 2px;font-size:12px;color:#3f5a47">Seat number</p>
        <p style="margin:0;font:400 38px/1 ${DISPLAY};letter-spacing:1px;color:#1f4a2e">${esc(seat)}</p>
      </td></tr></table>
      <p style="margin:12px 0 24px;font-size:13px;color:#5c5c52">This ticket is for you only, so please don’t share it. If the code doesn’t show, your name or seat number works too.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6ecd6;border-radius:6px"><tr><td style="padding:18px 20px 8px;font:400 15px/1.45 ${BODY}">
        ${detail("Date", EVENT.date)}${detail("Time", EVENT.time)}${detail("Where", EVENT.place)}
      </td></tr></table>
      <p style="margin:24px 0 0">See you there,<br><strong style="color:#1f4a2e">The OBS Team</strong></p>
    </td></tr></table>
  </td></tr>
</table></td></tr></table></body></html>`;
  const text = [`Hi ${name},`, "", "Your check-in ticket for OBS Conference ’27 is attached as a QR code. Show it at the door and we'll check you in.",
    "", `Seat number: ${seat}`, "If the code doesn't show, your name or seat number works too. This ticket is for you only, so please don't share it.",
    "", `Date: ${EVENT.date}`, `Time: ${EVENT.time}`, `Where: ${EVENT.place}`, "", "See you there,", "The OBS Team"].join("\n");
  return {
    subject: "Your check-in ticket for OBS Conference ’27", html, text,
    attachments: [{ filename: "obs-conference-ticket.png", content: png.toString("base64"), content_type: "image/png", content_id: "ticket-qr" }],
  };
}
