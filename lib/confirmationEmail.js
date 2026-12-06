// Seat confirmation email (design: Figma "OBS Conference '27 · Seat confirmation").
// Table layout + inline styles so it renders in Gmail, Outlook and Apple Mail.

export const EVENT = {
  name: "OBS Conference",
  date: "January 9, 2027",
  time: "9 AM–5 PM WAT",
  city: "Scripture Union House, Samonda, Ibadan, Oyo State, Nigeria",
};

// Images must be absolute URLs in email. They are served from /public/email on the live site.
const ASSETS = (process.env.EMAIL_ASSET_BASE || "https://conference.biblestudywithobs.com").replace(/\/$/, "") + "/email";

const C = {
  forest: "#0b1f14",
  green: "#1f4a2e",
  greenText: "#1f6b3a",
  red: "#c8372d",
  gold: "#e9b949",
  sand: "#f2e3c3",
  paper: "#fffdf7",
  seatBg: "#e9efe5",
  seatBorder: "#8fae95",
  details: "#f6ecd6",
  ink: "#1b1b1b",
  muted: "#5c5c52",
};
const DISPLAY = "'Bebas Neue','Oswald',Impact,'Arial Narrow Bold',sans-serif";
const BODY = "'Montserrat',Arial,Helvetica,sans-serif";

const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const label = (t, color = C.greenText) =>
  `<div style="font:700 10px/1.2 ${BODY};letter-spacing:1.6px;text-transform:uppercase;color:${color}">${t}</div>`;

export function confirmationEmail(name, seat) {
  const n = esc(name);
  const s = esc(seat);

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>Your seat is saved</title>
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Montserrat:wght@400;600;700&display=swap" rel="stylesheet">
<style>
  @media (max-width:620px){
    .px{padding-left:22px!important;padding-right:22px!important}
    .hero-art{display:none!important}
    .hero-title{font-size:52px!important;line-height:48px!important}
    .stack{display:block!important;width:100%!important}
    .stack-r{text-align:left!important;padding-top:14px!important}
    .seat{font-size:32px!important}
    .hdr-r{font-size:8px!important;letter-spacing:1px!important;white-space:normal!important;width:90px!important}
    .seat-td{padding:12px 14px!important}
    .outer{padding:0!important}
    .panel{padding:0 8px!important}
  }
</style></head>
<body style="margin:0;padding:0;background:#ece6d8">
<div style="display:none;max-height:0;overflow:hidden">Your seat number is ${s}. Keep this email for check-in.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ece6d8">
<tr><td class="outer" align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${C.forest}">

  <!-- header -->
  <tr><td class="px" style="padding:18px 28px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td valign="middle" style="white-space:nowrap;font:700 14px ${BODY};color:${C.paper}">
        <img src="${ASSETS}/obs-logo-gold.png" width="34" height="16" alt="OBS" style="vertical-align:middle;border:0;margin-right:10px">Conference ’27
      </td>
      <td class="hdr-r" align="right" valign="middle" style="white-space:nowrap;padding-left:12px;font:600 9px ${BODY};letter-spacing:1.6px;text-transform:uppercase;color:${C.gold}">Registration confirmed</td>
    </tr></table>
  </td></tr>

  <!-- hero -->
  <tr><td class="panel" style="padding:0 18px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sand}"><tr>
      <td class="px" valign="middle" style="padding:30px 0 30px 28px">
        ${label("Welcome to OBS Conference ’27")}
        <div class="hero-title" style="margin-top:12px;font-family:${DISPLAY};font-weight:400;font-size:64px;line-height:58px;mso-line-height-rule:exactly;text-transform:uppercase;margin:0;padding:0;color:${C.green}">Your seat</div>
        <div class="hero-title" style="font-family:${DISPLAY};font-weight:400;font-size:64px;line-height:58px;mso-line-height-rule:exactly;text-transform:uppercase;margin:0;padding:0;color:${C.red}">is saved.</div>
      </td>
      <td class="hero-art" align="right" valign="middle" width="210" style="padding:20px 24px 20px 0">
        <img src="${ASSETS}/envelope.png" width="186" height="135" alt="" style="display:block;border:0">
      </td>
    </tr></table>
  </td></tr>

  <!-- body -->
  <tr><td class="panel" style="padding:0 18px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper}"><tr><td class="px" style="padding:28px 28px 30px;font:400 14px/1.55 ${BODY};color:${C.ink}">
      <p style="margin:0 0 6px">Hi ${n},</p>
      <p style="margin:0 0 20px">Your seat at <strong>${EVENT.name}</strong> is saved.</p>

      <!-- seat -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.seatBg};border:1.5px dashed ${C.seatBorder};border-radius:6px"><tr>
        <td class="seat-td" style="padding:14px 18px">
          ${label("Seat number")}
          <div class="seat" style="margin-top:4px;font:400 38px/1 ${DISPLAY};letter-spacing:1px;color:${C.green};white-space:nowrap">${s}</div>
        </td>
        <td class="seat-td" align="right" valign="middle" style="padding:14px 18px">
          <span style="display:inline-block;white-space:nowrap;padding:5px 11px;border-radius:999px;background:#d6e2d3;font:700 9px ${BODY};letter-spacing:1.2px;text-transform:uppercase;color:${C.green}">&#10003;&nbsp; Check-in</span>
        </td>
      </tr></table>
      <p style="margin:12px 0 20px;font-size:12px;color:${C.muted}">Please keep this email; you’ll be asked for your seat number at check-in.</p>

      <!-- event details -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.details};border-radius:6px"><tr><td style="padding:18px 20px">
        ${label("Event details", C.ink)}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px"><tr>
          <td class="stack" width="50%" valign="top">
            <div style="font:400 11px ${BODY};color:${C.muted}">Date</div>
            <div style="margin-top:3px;font:700 14px ${BODY};color:${C.green}">${EVENT.date}</div>
          </td>
          <td class="stack stack-r" width="50%" valign="top">
            <div style="font:400 11px ${BODY};color:${C.muted}">Time</div>
            <div style="margin-top:3px;font:700 14px ${BODY};color:${C.green}">${EVENT.time}</div>
          </td>
        </tr></table>
        <div style="height:1px;background:#dfcfa9;margin:14px 0"></div>
        <div style="font:400 11px ${BODY};color:${C.muted}">Where</div>
        <div style="margin-top:3px;font:700 14px ${BODY};color:${C.green}">${EVENT.city}</div>
      </td></tr></table>

      <p style="margin:24px 0 0">See you there,<br><strong style="color:${C.green}">The OBS Team</strong></p>
    </td></tr></table>
  </td></tr>

  <!-- footer -->
  <tr><td class="px" style="padding:20px 28px 22px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td class="stack" valign="middle">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td valign="middle" style="padding-right:10px"><img src="${ASSETS}/obs-logo-gold.png" width="34" height="16" alt="OBS" style="display:block;border:0"></td>
          <td valign="middle">
            <div style="font:700 12px ${BODY};color:${C.paper}">OBS Conference ’27</div>
            <div style="margin-top:2px;font:600 8px ${BODY};letter-spacing:1.4px;text-transform:uppercase;color:${C.gold}">Ibadan, Nigeria</div>
          </td>
        </tr></table>
      </td>
      <td class="stack stack-r" align="right" valign="middle" style="font:400 10px/1.6 ${BODY};color:#cfc8b6">
        Bring your Bible. Bring your questions.<br><span style="font-weight:700;color:${C.gold}">Come as you are.</span>
      </td>
    </tr></table>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;

  const text = [
    `Hi ${name},`,
    "",
    `Your seat at ${EVENT.name} is saved.`,
    "",
    `Seat number: ${seat}`,
    "Please keep this email; you'll be asked for your seat number at check-in.",
    "",
    `Date: ${EVENT.date}`,
    `Time: ${EVENT.time}`,
    `Where: ${EVENT.city}`,
    "",
    "See you there,",
    "The OBS Team",
  ].join("\n");

  return { subject: `You're registered for ${EVENT.name}`, text, html };
}
