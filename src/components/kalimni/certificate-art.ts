// The Kalimni certificate, drawn as one SVG document.
//
// One function builds the whole card, and the same string is used for the screen
// and for the PNG export (the exporter only adds base64 @font-face rules so the
// picture is self-contained). Change the art here and both follow.

export type CertArt = {
  name: string;          // the learner's name in Latin letters
  level: string;         // "A0"
  levelName: string;     // "BEGINNER"
  desc: string[];        // two short lines about the level
  number: string;        // "KLM-A0-2026-0421"
  course: string;        // "English Language Fundamentals — Level A0"
  cefr: string;          // "Pre-A1"
  hours: string;         // "12.5 h" or "≈ 6.8 h"
  assessment: string;    // "87% · 24/30 homework passed"
  issued: string;        // "21 Dec 2026"
  outcomes: string[];    // four short lines for this level
  qr: { n: number; d: string } | null; // verification QR, drawn as a path
  signature: string;     // data URI of the founder's signature
  studentSignature?: string | null; // data URI uploaded by the learner
  studentName?: string;             // fallback: the learner's name in script
};

const W = 1200;
const H = 850;

// palette sampled from the reference card
const NAVY_0 = '#142138';
const NAVY_1 = '#1d3149';
const NAVY_2 = '#2b4460';
const PAPER_1 = '#f4f1eb';
const GOLD_0 = '#f6e8c2';
const GOLD_1 = '#d9b878';
const GOLD_2 = '#b18c46';
const GOLD_3 = '#7d5f28';
const INK = '#1c2434';
const INK_SOFT = '#4d5464';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The paper edge: a wave that enters at the left, lifts to the right and flattens
// near the top. Break points are explicit so the navy panel and the gold swash
// can share them.
const WAVE: [number, number][] = [
  [0, 472],
  [121, 444],
  [331, 347],
  [430, 303],
  [880, 156],
  [1200, 152],
];
const WAVE_C: [number, number][][] = [
  [[48, 466], [88, 452], [121, 444]],
  [[200, 425], [262, 390], [331, 347]],
  [[370, 330], [398, 316], [430, 303]],
  [[560, 229], [700, 186], [880, 156]],
  [[1010, 134], [1120, 137], [1200, 152]],
];

function waveForward(from = 0, to = WAVE.length - 1): string {
  let d = '';
  for (let i = from; i < to; i++) {
    const c = WAVE_C[i];
    d += `C${c[0][0]},${c[0][1]} ${c[1][0]},${c[1][1]} ${WAVE[i + 1][0]},${WAVE[i + 1][1]}`;
  }
  return d;
}

const PAPER_PATH = `M0,${WAVE[0][1]} ` + waveForward() + ` L${W} ${H} L0 ${H} Z`;

const BAND_L = 121;
const BAND_R = 331;

// scalloped rosette edge
function rosette(cx: number, cy: number, r: number, n: number, lift: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    const am = (a0 + a1) / 2;
    const p0 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r];
    const p1 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
    const pm = [cx + Math.cos(am) * r * lift, cy + Math.sin(am) * r * lift];
    if (i === 0) d += `M${p0[0].toFixed(1)},${p0[1].toFixed(1)}`;
    d += `Q${pm[0].toFixed(1)},${pm[1].toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
  }
  return d + 'Z';
}

function rays(cx: number, cy: number, r0: number, r1: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    d += `M${(cx + Math.cos(a) * r0).toFixed(1)},${(cy + Math.sin(a) * r0).toFixed(1)}` +
      `L${(cx + Math.cos(a) * r1).toFixed(1)},${(cy + Math.sin(a) * r1).toFixed(1)}`;
  }
  return d;
}

// a laurel branch: leaves marching up one side of an ellipse, each one along the arc
function laurel(cx: number, cy: number, rx: number, ry: number, n: number, side: number): string {
  let g = '';
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = 0.18 + t * 1.72;                       // 0 = bottom, grows towards the top
    const x = cx + side * rx * Math.sin(a);
    const y = cy + ry * Math.cos(a);
    const rot = (Math.atan2(-ry * Math.sin(a), side * rx * Math.cos(a)) * 180) / Math.PI;
    g += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7.2" ry="2.9" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return g;
}

export function certificateSvg(o: CertArt): string {
  const who = esc(o.name.trim() || 'KALIMNI LEARNER');
  const nameSize = who.length > 21 ? 58 : who.length > 17 ? 68 : who.length > 13 ? 78 : 88;
  const d1 = esc((o.desc[0] || '').toUpperCase());
  const d2 = esc((o.desc[1] || '').toUpperCase());

  const MX = 221, MY = 578, MR = 108;
  const RX = 1120; // right margin of the text block

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Kalimni certificate">
<defs>
  <clipPath id="card"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath>
  <clipPath id="paperClip"><path d="${PAPER_PATH}"/></clipPath>
  <linearGradient id="navy" x1="0" y1="0" x2="1" y2="0.8">
    <stop offset="0" stop-color="${NAVY_0}"/><stop offset="0.5" stop-color="${NAVY_1}"/><stop offset="1" stop-color="${NAVY_2}"/>
  </linearGradient>
  <linearGradient id="navyLight" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#22374f"/><stop offset="1" stop-color="#2e4864"/>
  </linearGradient>
  <linearGradient id="paperFill" x1="1" y1="0" x2="0.1" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#fdfcfa"/><stop offset="1" stop-color="${PAPER_1}"/>
  </linearGradient>
  <linearGradient id="goldText" x1="0.1" y1="0" x2="0.2" y2="1">
    <stop offset="0" stop-color="${GOLD_0}"/><stop offset="0.38" stop-color="${GOLD_1}"/><stop offset="0.72" stop-color="${GOLD_2}"/><stop offset="1" stop-color="${GOLD_3}"/>
  </linearGradient>
  <linearGradient id="goldSwash" x1="0.05" y1="0" x2="0.9" y2="1">
    <stop offset="0" stop-color="#f8e8bb"/><stop offset="0.26" stop-color="#e2bb6b"/><stop offset="0.66" stop-color="#c08c36"/><stop offset="1" stop-color="#9d6a1c"/>
  </linearGradient>
  <radialGradient id="medalOuter" cx="0.36" cy="0.26" r="0.9">
    <stop offset="0" stop-color="#fbeec6"/><stop offset="0.42" stop-color="#e7cc8c"/><stop offset="0.78" stop-color="#c8a356"/><stop offset="1" stop-color="#a17d34"/>
  </radialGradient>
  <radialGradient id="medalInner" cx="0.38" cy="0.3" r="0.82">
    <stop offset="0" stop-color="#fdf4d7"/><stop offset="0.55" stop-color="#f0dba6"/><stop offset="1" stop-color="#dcc07f"/>
  </radialGradient>
  <linearGradient id="ribbon" x1="0" y1="0" x2="0.25" y2="1">
    <stop offset="0" stop-color="#f2d99f"/><stop offset="0.42" stop-color="#d8ae63"/><stop offset="1" stop-color="#a1752a"/>
  </linearGradient>
  <linearGradient id="band" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#1a2941"/><stop offset="0.45" stop-color="#263a52"/><stop offset="1" stop-color="#192940"/>
  </linearGradient>
  <linearGradient id="pin" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#8a6a2c"/><stop offset="0.35" stop-color="#e6cc8e"/><stop offset="0.62" stop-color="#c3a057"/><stop offset="1" stop-color="#87682a"/>
  </linearGradient>
  <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.75" stop-color="#ffffff" stop-opacity="0.55"/>
  </linearGradient>
</defs>

<g clip-path="url(#card)">
  <!-- navy ground -->
  <rect x="0" y="0" width="${W}" height="${H}" fill="url(#navy)"/>
  <!-- second, lighter navy wave in the top right corner -->
  <path d="M772,158 C900,128 1060,58 1200,-30 L1200,176 L772,168 Z" fill="url(#navyLight)"/>
  <path d="M772,158 C900,128 1060,58 1200,-30" fill="none" stroke="#101c30" stroke-opacity="0.5" stroke-width="3"/>
  <!-- soft shadow under the paper edge -->
  <path d="M0,${WAVE[0][1]} ${waveForward()}" fill="none" stroke="#0b1322" stroke-opacity="0.45" stroke-width="9"/>
  <!-- the paper -->
  <path d="${PAPER_PATH}" fill="url(#paperFill)"/>
  <!-- fine ripple texture, paper only -->
  <g clip-path="url(#paperClip)" opacity="0.5">
    ${Array.from({ length: 190 }, (_, i) => `<circle cx="-60" cy="470" r="${130 + i * 6.6}" fill="none" stroke="#e6e1d7" stroke-width="1"/>`).join('')}
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#fade)"/>
  </g>
  <!-- the vertical navy band with its gold pinstripes -->
  <g clip-path="url(#paperClip)">
    <rect x="${BAND_L}" y="300" width="${BAND_R - BAND_L}" height="${H - 300}" fill="url(#band)"/>
    <rect x="${BAND_L - 2}" y="300" width="3.4" height="${H - 300}" fill="url(#pin)"/>
    <rect x="${BAND_R - 1.4}" y="300" width="3.4" height="${H - 300}" fill="url(#pin)"/>
  </g>
  <!-- the gold swash riding the paper edge -->
  <path d="M752,186 C830,168 930,156 1040,152 C1120,150 1170,152 1200,156 L1200,250 C1120,212 1040,193 950,184 C880,178 812,180 752,186 Z" fill="url(#goldSwash)"/>
  <path d="M752,186 C830,168 930,156 1040,152 C1120,150 1170,152 1200,156" fill="none" stroke="#fdf2d4" stroke-opacity="0.55" stroke-width="1.6"/>
  <path d="M1200,250 C1120,212 1040,193 950,184 C880,178 812,180 752,186" fill="none" stroke="#7d5314" stroke-opacity="0.3" stroke-width="1.4"/>

  <!-- ================= medal ================= -->
  <g>
    <!-- the ribbon behind the rosette: two notched tails hanging from behind it -->
    <g fill="url(#ribbon)" stroke="#8f6521" stroke-opacity="0.28" stroke-width="1">
      <polygon points="${[[210, 556], [118, 560], [88, 700], [98, 764], [126, 732], [148, 778], [172, 700], [208, 620]]
        .map(([x, y]) => `${x},${y}`).join(' ')}"/>
      <polygon points="${[[232, 556], [324, 560], [354, 700], [344, 764], [316, 732], [294, 778], [270, 700], [234, 620]]
        .map(([x, y]) => `${x},${y}`).join(' ')}"/>
    </g>
    <path d="${rosette(MX, MY, MR, 44, 1.04)}" fill="url(#medalOuter)" stroke="#a37f36" stroke-width="1"/>
    <circle cx="${MX}" cy="${MY}" r="${MR * 0.86}" fill="#c19c50"/>
    <circle cx="${MX}" cy="${MY}" r="${MR * 0.83}" fill="url(#medalInner)"/>
    <path d="${rays(MX, MY, MR * 0.3, MR * 0.8, 60)}" stroke="#c9a55c" stroke-width="1.1" opacity="0.45" fill="none"/>
    <circle cx="${MX}" cy="${MY}" r="${MR * 0.83}" fill="none" stroke="#9a7631" stroke-width="2.4"/>
    <circle cx="${MX}" cy="${MY}" r="${MR * 0.75}" fill="none" stroke="#8f6c2c" stroke-width="1.2" opacity="0.7"/>
    <text x="${MX}" y="${MY - 12}" text-anchor="middle" font-family="CertScript" font-size="44" fill="#2a2418" stroke="#2a2418" stroke-width="1.1">Kalimni</text>
    <text x="${MX}" y="${MY + 24}" text-anchor="middle" font-family="CertCond" font-weight="600" font-size="34" letter-spacing="-0.2" fill="#241f14">CERTIFIED</text>
    <text x="${MX}" y="${MY + 52}" text-anchor="middle" font-family="CertCond" font-weight="500" font-size="21" letter-spacing="1.4" fill="#2a2418">LEVEL ${esc(o.level)}</text>
  </g>

  <!-- ================= wordmark ================= -->
  <g font-family="CertSerif" font-weight="600" fill="url(#goldText)">
    <text x="73" y="131" font-size="86" fill="#0d1420" opacity="0.45">C</text>
    <text x="139" y="131" font-size="76" letter-spacing="-0.5" fill="#0d1420" opacity="0.45">ERTIFICATE</text>
    <text x="69" y="127" font-size="86">C</text>
    <text x="135" y="127" font-size="76" letter-spacing="-0.5">ERTIFICATE</text>
  </g>
  <path d="M128,80 C152,68 176,62 200,60 L201,64 C178,66 154,72 130,86 Z" fill="url(#goldText)"/>
  <text x="70" y="167" font-family="CertSans" font-weight="500" font-size="25" letter-spacing="2.6" fill="#f4f5f8" opacity="0.94">OF ACHIEVEMENT</text>

  <!-- ================= the presentation block ================= -->
  <g font-family="CertSans" font-weight="600" fill="${INK}" text-anchor="end">
    <text x="${RX}" y="286" font-size="22" letter-spacing="1.6">THIS CERTIFICATE</text>
    <text x="${RX}" y="318" font-size="22" letter-spacing="1.6">IS PROUDLY PRESENTED</text>
    <text x="${RX}" y="350" font-size="22" letter-spacing="1.6">FOR HONORABLE ACHIEVEMENT TO</text>
  </g>

  <!-- name -->
  <text x="${RX}" y="452" text-anchor="end" font-family="CertScript" font-size="${nameSize}" fill="#1d2433">${who}</text>
  <line x1="432" y1="476" x2="${RX + 3}" y2="476" stroke="#3a4152" stroke-width="1.5"/>
  <line x1="432" y1="479" x2="${RX + 3}" y2="479" stroke="#3a4152" stroke-width="0.7" opacity="0.4"/>

  <!-- title + description -->
  <text x="${RX}" y="518" text-anchor="end" font-family="CertSans" font-weight="600" font-size="24" letter-spacing="2.8" fill="${INK}">LEVEL ${esc(o.level)} · ${esc(o.levelName.toUpperCase())} · CEFR ${esc(o.cefr.toUpperCase())}</text>
  <g font-family="CertSans" font-weight="600" fill="${INK_SOFT}" text-anchor="end" font-size="12.5" letter-spacing="0.7">
    <text x="${RX}" y="545">${d1}</text>
    <text x="${RX}" y="565">${d2}</text>
  </g>

  <!-- ================= academic strip ================= -->
  <line x1="380" y1="578" x2="${RX}" y2="578" stroke="#c9a961" stroke-opacity="0.45" stroke-width="0.9"/>
  <g font-family="CertSans" font-weight="600" fill="#8b90a0" font-size="6" letter-spacing="1.1">
    <text x="380" y="592">COURSE TITLE</text>
    <text x="800" y="592">CEFR LEVEL</text>
    <text x="950" y="592">LEARNING HOURS</text>
    <text x="380" y="618">ASSESSMENT</text>
    <text x="800" y="618">ISSUED</text>
    <text x="950" y="618">CERTIFICATE ID</text>
  </g>
  <g font-family="CertSans" font-weight="600" fill="#2b3345" font-size="9.6">
    <text x="380" y="605">${esc(o.course)}</text>
    <text x="800" y="605">${esc(o.cefr)}</text>
    <text x="950" y="605">${esc(o.hours)}</text>
    <text x="380" y="631">${esc(o.assessment)}</text>
    <text x="800" y="631">${esc(o.issued)}</text>
    <text x="950" y="631">${esc(o.number)}</text>
  </g>

  <!-- ================= learning outcomes ================= -->
  <text x="380" y="650" font-family="CertSans" font-weight="600" font-size="6.4" letter-spacing="1.4" fill="#8b6d33">LEARNING OUTCOMES</text>
  ${o.outcomes.slice(0, 4).map((t, i) => `<g>
    <circle cx="383.5" cy="${661 + i * 12}" r="1.5" fill="#b9924a"/>
    <text x="392" y="${664.5 + i * 12}" font-family="CertSans" font-weight="500" font-size="9.2" fill="#333a4a">${esc(t)}</text>
  </g>`).join('')}

  <!-- ================= verification QR ================= -->
  ${o.qr ? `<g>
    <rect x="1064" y="642" width="68" height="68" fill="#ffffff" stroke="#dfe3ec" stroke-width="0.8"/>
    <g transform="translate(1069,647) scale(${58 / o.qr.n})"><path d="${o.qr.d}" fill="#16233a"/></g>
    <text x="1098" y="718" text-anchor="middle" font-family="CertSans" font-weight="600" font-size="5.4" letter-spacing="0.7" fill="#8b90a0">SCAN TO VERIFY</text>
  </g>` : ''}

  <!-- ================= signature row ================= -->
  <line x1="439" y1="766" x2="624" y2="766" stroke="#3a4152" stroke-width="1.3"/>
  <line x1="931" y1="766" x2="1116" y2="766" stroke="#3a4152" stroke-width="1.3"/>
  <image href="${o.signature}" x="486" y="706" width="92" height="56" preserveAspectRatio="xMidYMax meet"/>
  <g transform="translate(532,732) scale(0.84)" opacity="0.42">
    <circle r="39" fill="none" stroke="#9c2b25" stroke-width="2.4"/>
    <circle r="33" fill="none" stroke="#9c2b25" stroke-width="0.9"/>
    <circle r="39" fill="none" stroke="#9c2b25" stroke-width="1" stroke-dasharray="1 3.2"/>
    <text y="-6" text-anchor="middle" font-family="CertSerif" font-size="13.5" letter-spacing="0.8" fill="#9c2b25">KALIMNI</text>
    <text y="7" text-anchor="middle" font-family="CertSans" font-weight="600" font-size="6" letter-spacing="1.6" fill="#9c2b25">CERTIFIED</text>
    <text y="19" text-anchor="middle" font-family="CertSans" font-weight="600" font-size="6.5" letter-spacing="1.1" fill="#9c2b25">LEVEL ${esc(o.level)}</text>
  </g>
  ${o.studentSignature
    ? `<image href="${o.studentSignature}" x="963" y="706" width="92" height="56" preserveAspectRatio="xMidYMax meet"/>`
    : `<text x="1023" y="752" text-anchor="middle" font-family="CertScript" font-size="27" fill="#20283a">${esc(o.studentName || o.name)}</text>`}
  <g font-family="CertSans" font-weight="600" font-size="11" letter-spacing="2.1" fill="#3a4152" text-anchor="middle">
    <text x="532" y="788">DIRECTOR&#8217;S SIGNATURE</text>
    <text x="1023" y="788">STUDENT SIGNATURE</text>
  </g>

  <!-- ================= foot ================= -->
  <text x="600" y="816" text-anchor="middle" font-family="CertSans" font-weight="600" font-size="11.5" letter-spacing="0.5" fill="#8d94a1">Issued by the Kalimni platform · kalimni.github.io</text>
  <text x="40" y="816" font-family="CertSans" font-weight="600" font-size="10" letter-spacing="0.8" fill="#a7adb8">No. ${esc(o.number)}</text>
  

  <!-- hairline frame -->
  <rect x="5" y="5" width="${W - 10}" height="${H - 10}" fill="none" stroke="#c9a961" stroke-opacity="0.3" stroke-width="1.3"/>
</g>
</svg>`;
}
