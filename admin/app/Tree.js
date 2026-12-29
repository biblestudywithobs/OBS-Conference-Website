// A Christmas tree with twinkling lights. Pure SVG + CSS (the twinkle stops for reduced motion).
const LIGHTS = [
  [92, 70, "g"], [112, 84, "r"], [78, 96, "w"], [104, 110, "g"], [128, 120, "r"], [66, 128, "w"], [90, 140, "r"],
  [118, 150, "g"], [142, 160, "w"], [56, 164, "g"], [80, 176, "w"], [106, 186, "r"], [132, 196, "g"], [154, 204, "r"],
  [46, 202, "r"], [70, 214, "g"], [96, 222, "w"], [124, 230, "r"], [150, 236, "w"],
];
const BALLS = [[100, 92, "#e0454e"], [74, 150, "#e9b95a"], [134, 178, "#e0454e"], [60, 222, "#e9b95a"], [112, 208, "#c8d9ff"], [86, 196, "#e0454e"], [140, 226, "#e9b95a"]];

export default function Tree({ className = "" }) {
  return (
    <svg className={`tree ${className}`} viewBox="0 0 200 290" role="img" aria-label="Christmas tree">
      <defs>
        <linearGradient id="tg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2f9a5c" /><stop offset="1" stopColor="#15532f" /></linearGradient>
        <linearGradient id="tg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#27874f" /><stop offset="1" stopColor="#104427" /></linearGradient>
        <radialGradient id="glow"><stop offset="0" stopColor="#ffe9a8" stopOpacity=".9" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="100" cy="270" rx="78" ry="9" fill="#000" opacity=".28" />
      <rect x="88" y="244" width="24" height="26" rx="3" fill="#6b3f22" />
      <path d="M100 40 L150 118 L128 118 L170 186 L144 186 L188 252 L12 252 L56 186 L30 186 L72 118 L50 118 Z" fill="url(#tg1)" />
      <path d="M100 40 L150 118 L128 118 L170 186 L144 186 L188 252 L100 252 Z" fill="url(#tg2)" opacity=".55" />
      <path d="M62 112 Q100 128 140 108 M48 178 Q104 200 156 172 M34 242 Q104 262 170 236" stroke="#e9b95a" strokeWidth="2" fill="none" opacity=".8" strokeDasharray="1 5" strokeLinecap="round" />
      {BALLS.map(([x, y, c], i) => (
        <g key={i}><circle cx={x} cy={y} r="6.5" fill={c} /><circle cx={x - 2} cy={y - 2.2} r="1.8" fill="#fff" opacity=".6" /></g>
      ))}
      {LIGHTS.map(([x, y, c], i) => (
        <circle key={i} className={`light l-${c}`} cx={x} cy={y} r="2.6" style={{ animationDelay: `${(i * 0.37) % 2.2}s` }} />
      ))}
      <circle cx="100" cy="34" r="26" fill="url(#glow)" className="star-glow" />
      <path d="M100 16l5 11.6 12.6.9-9.6 8.2 3 12.3L100 42.4 89 49l3-12.3-9.6-8.2 12.6-.9z" fill="#f5cb6a" stroke="#fff3c9" strokeWidth=".8" />
      <rect x="40" y="256" width="30" height="20" rx="3" fill="#c8323a" /><rect x="53" y="256" width="4" height="20" fill="#f5cb6a" />
      <rect x="128" y="260" width="26" height="16" rx="3" fill="#e9b95a" /><rect x="139" y="260" width="4" height="16" fill="#c8323a" />
    </svg>
  );
}
