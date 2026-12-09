/* CI Game app skin: artwork. A picture for every Kaizen and Firefighting card (400 x 150, same style as the game's own
   art: thick ink outlines, flat colour), and the walk-on cast drawn to the same scale as the game's Auditor. */
(function () {
  "use strict";
  const ink = typeof INK !== "undefined" ? INK : "#141B3A";
  const o = (w = 4) => `stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const ff = `font-family="Bricolage Grotesque, Segoe UI, system-ui, sans-serif" font-weight="800"`;
  const fb = `font-family="Figtree, Segoe UI, system-ui, sans-serif" font-weight="700"`;
  let n = 0;
  const id = p => "sk" + p + (++n);
  const spark = (x, y, s, fill = "#fff", d = 0) => typeof sparkle === "function" ? sparkle(x, y, s, fill, d) : "";

  /* ---------- small parts ---------- */
  const frame = (kz, inner) => {
    const g = id("g");
    return `<svg viewBox="0 0 400 150"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${kz ? "#EEFAD8" : "#FFDDB5"}"/><stop offset="1" stop-color="${kz ? "#BFE38A" : "#F7955A"}"/></linearGradient></defs>
      <rect width="400" height="150" fill="url(#${g})"/>${inner}</svg>`;
  };
  const doc = (x, y, w, h, fill = "#fff", lines = 3, rot = 0) => `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><path d="M${x} ${y} h${w - 14} l14 14 v${h - 14} h${-w} z" fill="${fill}" ${o(3.5)}/><path d="M${x + w - 14} ${y} v14 h14" fill="#E3E7F2" ${o(3)}/>
    ${Array.from({ length: lines }, (_, i) => `<path d="M${x + 9} ${y + 24 + i * 11} h${w - 26 - (i % 2) * 12}" stroke="#AEB7DB" stroke-width="4" stroke-linecap="round"/>`).join("")}</g>`;
  const env = (x, y, s = 1, rot = 0, fill = "#fff") => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><rect x="-22" y="-15" width="44" height="30" rx="3" fill="${fill}" ${o(3.5)}/><path d="M-22 -13 L0 4 L22 -13" fill="none" ${o(3.5)}/></g>`;
  const clock = (x, y, r, hh, mm, face = "#fff") => {
    const a = d => (d - 90) * Math.PI / 180, hx = x + Math.cos(a(hh * 30 + mm / 2)) * r * .5, hy = y + Math.sin(a(hh * 30 + mm / 2)) * r * .5, mx = x + Math.cos(a(mm * 6)) * r * .78, my = y + Math.sin(a(mm * 6)) * r * .78;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${face}" ${o(4)}/>${[0, 3, 6, 9].map(k => { const t = a(k * 30); return `<circle cx="${(x + Math.cos(t) * r * .78).toFixed(1)}" cy="${(y + Math.sin(t) * r * .78).toFixed(1)}" r="2.2" fill="${ink}"/>`; }).join("")}
      <path d="M${x} ${y} L${hx.toFixed(1)} ${hy.toFixed(1)} M${x} ${y} L${mx.toFixed(1)} ${my.toFixed(1)}" ${o(4)}/><circle cx="${x}" cy="${y}" r="3" fill="${ink}"/>`;
  };
  const hourglass = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-20" y="-34" width="40" height="7" rx="3" fill="#8D6E63" ${o(3)}/><rect x="-20" y="27" width="40" height="7" rx="3" fill="#8D6E63" ${o(3)}/>
    <path d="M-14 -27 h28 q0 16 -11 27 q11 11 11 27 h-28 q0 -16 11 -27 q-11 -11 -11 -27z" fill="#E8F4FF" ${o(3)}/><path d="M-8 -18 h16 l-8 12z M-10 25 q10 -12 20 0z" fill="#F2B31B"/><path d="M0 -2 v20" stroke="#F2B31B" stroke-width="2" stroke-dasharray="2 3" class="sk-drip"/></g>`;
  const stamp = (x, y, t, col = "#E5484D", rot = -12, w = 120) => `<g transform="rotate(${rot} ${x} ${y})" class="sk-stamp" style="transform-origin:${x}px ${y}px"><rect x="${x - w / 2}" y="${y - 17}" width="${w}" height="34" rx="6" fill="none" stroke="${col}" stroke-width="5"/>
    <text x="${x}" y="${y + 8}" ${ff} font-size="21" text-anchor="middle" fill="${col}" letter-spacing="1.5">${t}</text></g>`;
  const bubble = (x, y, w, t, size = 15, tail = -1) => `<g><rect x="${x}" y="${y}" width="${w}" height="30" rx="12" fill="#fff" ${o(3)}/><path d="M${x + w / 2 - 8 * tail} ${y + 29} l${-8 * tail} 12 l${14 * tail} -12" fill="#fff" ${o(3)}/><rect x="${x + 3}" y="${y + 24}" width="${w - 6}" height="5" fill="#fff"/>
    <text x="${x + w / 2}" y="${y + 20}" ${ff} font-size="${size}" text-anchor="middle" fill="${ink}">${t}</text></g>`;
  const coin = (x, y, r = 11) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#FFD23F" ${o(3)}/><text x="${x}" y="${y + r * .45}" ${ff} font-size="${r * 1.2}" text-anchor="middle" fill="#B8860B">£</text></g>`;
  const flame = (x, w, h, k, base = 150) => {
    const f = (ww, hh, col) => `<path d="M${x - ww} ${base} C${x - ww} ${base - hh * .45} ${x - ww * .2} ${base - hh * .55} ${x} ${base - hh} C${x + ww * .3} ${base - hh * .6} ${x + ww} ${base - hh * .4} ${x + ww} ${base} Z" fill="${col}" ${col === "#E5302A" ? o(3.5) : ""}/>`;
    return `<g class="flame tb" style="transform-origin:${x}px ${base}px;--fl:${.38 + (k % 3) * .09}s;--fd:${(k * .13) % .4}s;--fs:${k % 2 ? 5 : -5}deg">${f(w, h, "#E5302A")}${f(w * .66, h * .7, "#FF8A1F")}${f(w * .36, h * .42, "#FFD23F")}</g>`;
  };
  const laptop = (x, y, w = 110) => `<g><rect x="${x}" y="${y}" width="${w}" height="${w * .62}" rx="7" fill="#3B4466" ${o(4)}/><rect x="${x + 7}" y="${y + 7}" width="${w - 14}" height="${w * .62 - 14}" rx="3" fill="#DDE6FF"/>
    <path d="M${x - 14} ${y + w * .62} h${w + 28} l-8 10 h${-w - 12} z" fill="#AEB7DB" ${o(4)}/></g>`;
  const gear = (x, y, r, teeth, fill, cls = "", sp = "6s") => typeof gearPath === "function" ? `<g class="spin ${cls} tb" style="transform-origin:${x}px ${y}px;--sp:${sp}"><path d="${gearPath(x, y, r, teeth)}" fill="${fill}" ${o(3.5)}/><circle cx="${x}" cy="${y}" r="${r * .3}" fill="#DDF2BC" ${o(3)}/></g>` : "";
  const tick = (x, y, s = 1, col = "#2BB673") => `<path d="M${x - 8 * s} ${y} l${6 * s} ${6 * s} l${11 * s} ${-12 * s}" fill="none" stroke="${col}" stroke-width="${5 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cross = (x, y, s = 1, col = "#E5484D") => `<path d="M${x - 7 * s} ${y - 7 * s} l${14 * s} ${14 * s} M${x + 7 * s} ${y - 7 * s} l${-14 * s} ${14 * s}" stroke="${col}" stroke-width="${5 * s}" stroke-linecap="round"/>`;
  const smoke = (x, y, d) => `<circle cx="${x}" cy="${y}" r="13" fill="#8C8FA3" opacity=".7" class="smoke" style="transform-origin:${x}px ${y}px;--fd:${d}s;--dx:${d * 8 - 6}px"/>`;

  /* ---------- Kaizen cards (in deck order) ---------- */
  const KAIZEN = [
    // 1 Your 5 Whys found the real root cause
    () => frame(true, `<path d="M200 70 q-30 40 -80 58 M200 70 q-8 46 -22 70 M200 70 q14 44 40 66 M200 70 q40 34 96 52" fill="none" stroke="#8D6E63" stroke-width="7" stroke-linecap="round"/>
      <rect x="196" y="14" width="10" height="58" rx="4" fill="#8D6E63" ${o(3)}/><circle cx="200" cy="22" r="26" fill="#7CB342" ${o(3.5)}/><circle cx="182" cy="36" r="16" fill="#9CCC65" ${o(3)}/><circle cx="220" cy="38" r="16" fill="#9CCC65" ${o(3)}/>
      ${["WHY?", "WHY?", "WHY?", "WHY?"].map((t, i) => `<text x="${40 + i * 18}" y="${30 + i * 22}" ${ff} font-size="${15 - i}" fill="${ink}" opacity="${1 - i * .15}">${t}</text>`).join("")}
      <g transform="translate(300 98)"><circle r="26" fill="#E8F4FF" fill-opacity=".7" ${o(5)}/><path d="M19 19 l22 22" ${o(9)}/><text y="8" ${ff} font-size="22" text-anchor="middle" fill="#2BB673">!</text></g>${spark(346, 40, 9)}`),
    // 2 Your idea gets rolled out site-wide
    () => frame(true, `${[60, 150, 250, 340].map((x, i) => `<g><rect x="${x - 30}" y="86" width="60" height="44" rx="4" fill="#fff" ${o(3.5)}/><path d="M${x - 36} 88 L${x} 64 L${x + 36} 88z" fill="#7CB342" ${o(3.5)}/>
        <rect x="${x - 10}" y="100" width="20" height="16" rx="2" fill="#FFF3A0" ${o(3)} class="pulse" style="transform-origin:${x}px 108px;animation-delay:${i * .25}s"/></g>`).join("")}
      <circle cx="200" cy="40" r="22" fill="#FFF6B0" ${o(4)}/><path d="M192 62 h16 v8 h-16z" fill="#AEB7DB" ${o(3)}/>
      ${[60, 150, 250, 340].map(x => `<path d="M200 46 Q${(200 + x) / 2} ${x === 150 || x === 250 ? 50 : 30} ${x} 66" fill="none" stroke="#F2B31B" stroke-width="3.5" stroke-dasharray="6 6" class="sk-dash"/>`).join("")}${spark(240, 18, 8)}`),
    // 3 Standard work is in place
    () => frame(true, `<rect x="140" y="18" width="120" height="124" rx="10" fill="#C9A36B" ${o(4)}/><rect x="150" y="34" width="100" height="100" rx="4" fill="#fff" ${o(3)}/><rect x="176" y="10" width="48" height="18" rx="5" fill="#AEB7DB" ${o(3.5)}/>
      ${[0, 1, 2, 3].map(i => `<rect x="160" y="${44 + i * 22}" width="14" height="14" rx="3" fill="#fff" ${o(2.5)}/>${tick(167, 52 + i * 22, .75)}<path d="M182 ${51 + i * 22} h${54 - (i % 2) * 14}" stroke="#AEB7DB" stroke-width="4" stroke-linecap="round"/>`).join("")}
      <g transform="translate(300 84)"><path d="M0 -40 L34 -26 V6 Q34 32 0 46 Q-34 32 -34 6 V-26Z" fill="#7CB342" ${o(4)}/>${tick(0, 2, 1.5, "#fff")}</g>${spark(80, 50, 10)}${spark(110, 110, 7)}`),
    // 4 You go and see for yourself
    () => frame(true, `${[[40, 120, -20], [78, 104, -10], [118, 98, 0], [160, 100, 10], [200, 92, 0], [240, 86, -10]].map(([x, y, r], i) => `<g transform="rotate(${r} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="8" ry="13" fill="${ink}" opacity=".85"/><circle cx="${x - 3 + (i % 2) * 6}" cy="${y - 18}" r="3" fill="${ink}" opacity=".85"/></g>`).join("")}
      <rect x="282" y="46" width="96" height="64" rx="4" fill="#fff" ${o(4)}/><path d="M274 50 L330 18 L386 50z" fill="#7CB342" ${o(4)}/><rect x="300" y="68" width="22" height="42" fill="#8D6E63" ${o(3)}/><rect x="336" y="64" width="28" height="22" rx="2" fill="#E8F4FF" ${o(3)}/>
      <text x="330" y="40" ${ff} font-size="12" text-anchor="middle" fill="#fff">GEMBA</text>`),
    // 5 You mapped the process and cut three handoffs
    () => frame(true, `${[30, 110, 190, 270, 350].map((x, i) => `<rect x="${x - 26}" y="54" width="52" height="40" rx="8" fill="${i % 2 ? "#DDF2BC" : "#fff"}" ${o(3.5)}/>`).join("")}
      ${[70, 150, 230, 310].map((x, i) => `<path d="M${x - 10} 74 h20 m-7 -7 l7 7 l-7 7" fill="none" ${o(3.5)}/>${i < 3 ? cross(x, 74, 1.1) : ""}`).join("")}
      <g transform="translate(150 122) rotate(-10)"><circle cx="-10" cy="8" r="9" fill="none" ${o(3.5)}/><circle cx="10" cy="8" r="9" fill="none" ${o(3.5)}/><path d="M-4 0 L22 -26 M4 0 L-22 -26" ${o(4)}/></g>
      <text x="260" y="134" ${ff} font-size="17" fill="#33691E">−3 handoffs</text>`),
    // 6 A visual board went up
    () => frame(true, `<rect x="90" y="16" width="220" height="112" rx="8" fill="#fff" ${o(4)}/><path d="M110 128 l-10 20 M290 128 l10 20" ${o(4)}/>
      ${["#2BB673", "#F2B31B", "#E5484D"].map((c, i) => `<circle cx="118" cy="${40 + i * 30}" r="10" fill="${c}" ${o(3)} ${i === 0 ? 'class="pulse" style="transform-origin:118px 40px"' : ""}/>`).join("")}
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${150 + i * 26}" y="${100 - [30, 46, 38, 60, 70][i]}" width="16" height="${[30, 46, 38, 60, 70][i]}" rx="2" fill="#7CB342" ${o(2.5)}/>`).join("")}
      <path d="M150 103 h134" ${o(3)}/><text x="217" y="30" ${ff} font-size="11" text-anchor="middle" fill="${ink}">SQDCP</text>${spark(330, 30, 9)}`),
    // 7 You start a proper improvement cycle
    () => frame(true, `<path d="M20 140 L380 80 V150 H20Z" fill="#9CCC65" ${o(4)}/>
      <g class="spin tb" style="transform-origin:200px 74px;--sp:9s">${[["P", "#3DD9F5", 0], ["D", "#8FD12A", 90], ["C", "#FFC93C", 180], ["A", "#FF4F9A", 270]].map(([t, c, a]) => `<path d="M200 74 L${(200 + 44 * Math.cos((a - 90) * Math.PI / 180)).toFixed(1)} ${(74 + 44 * Math.sin((a - 90) * Math.PI / 180)).toFixed(1)} A44 44 0 0 1 ${(200 + 44 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(74 + 44 * Math.sin(a * Math.PI / 180)).toFixed(1)}Z" fill="${c}" ${o(3.5)}/>
        <text x="${(200 + 24 * Math.cos((a - 45) * Math.PI / 180)).toFixed(1)}" y="${(80 + 24 * Math.sin((a - 45) * Math.PI / 180)).toFixed(1)}" ${ff} font-size="16" text-anchor="middle" fill="${ink}">${t}</text>`).join("")}</g>
      <path d="M232 114 l26 -4 l-6 20z" fill="#8D6E63" ${o(3.5)}/><text x="300" y="40" ${ff} font-size="15" fill="#33691E">uphill, steady</text>`),
    // 8 Your savings got verified early
    () => frame(true, `${doc(120, 16, 120, 120, "#fff", 0)}<text x="172" y="56" ${ff} font-size="30" text-anchor="middle" fill="#2BB673">£</text><path d="M134 76 h84 M134 90 h70 M134 104 h80" stroke="#AEB7DB" stroke-width="4" stroke-linecap="round"/>
      ${stamp(250, 96, "VERIFIED", "#2BB673", -14, 136)}${coin(66, 60, 16)}${coin(90, 104, 13)}${coin(330, 46, 14)}${spark(360, 100, 9)}`),
    // 9 SharePoint finally has a sensible folder structure
    () => frame(true, `${[["Projects", 0], ["2026", 1], ["Q4", 2], ["Final", 2], ["Archive", 1]].map(([t, d], i) => `<g transform="translate(${110 + d * 30} ${18 + i * 24})"><path d="M0 4 h14 l5 5 h31 v14 h-50z" fill="#F2C94C" ${o(3)}/><text x="58" y="19" ${fb} font-size="14" fill="${ink}">${t}</text>${tick(150 - d * 30, 13, .7)}</g>`).join("")}
      <path d="M118 46 v96 M148 70 v48" stroke="${ink}" stroke-width="2.5" stroke-dasharray="3 4"/>${spark(330, 40, 10)}${spark(60, 100, 8)}`),
    // 10 Your Kaizen event was a big success
    () => frame(true, `<path d="M170 20 h60 v34 q0 30 -30 34 q-30 -4 -30 -34z" fill="#FFD23F" ${o(4)}/><path d="M170 30 q-26 0 -22 20 q4 14 24 14 M230 30 q26 0 22 20 q-4 14 -24 14" fill="none" ${o(4)}/>
      <rect x="192" y="88" width="16" height="20" fill="#FFD23F" ${o(3.5)}/><rect x="172" y="108" width="56" height="16" rx="3" fill="#8D6E63" ${o(3.5)}/><text x="200" y="46" ${ff} font-size="15" text-anchor="middle" fill="#B8860B">#1</text>
      ${[[60, 40, "#E5484D"], [100, 110, "#3DD9F5"], [300, 30, "#FF4F9A"], [340, 110, "#8FD12A"], [130, 24, "#FFC93C"], [270, 120, "#3DD9F5"]].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="12" height="7" rx="2" fill="${c}" transform="rotate(${i * 37} ${x} ${y})" class="pulse" style="transform-origin:${x}px ${y}px;animation-delay:${i * .2}s"/>`).join("")}${spark(250, 24, 10)}`),
    // 11 Error-proofing fitted
    () => frame(true, `<rect x="60" y="40" width="90" height="70" rx="10" fill="#fff" ${o(4)}/><path d="M86 60 h38 l-10 28 h-18z" fill="${ink}"/>
      <g class="sk-plug"><rect x="210" y="52" width="70" height="46" rx="10" fill="#7CB342" ${o(4)}/><path d="M188 64 h22 v22 h-22 M178 75 h10" ${o(4)}/><path d="M280 75 h60 q20 0 20 20 v40" fill="none" ${o(5)}/></g>
      <path d="M160 75 h22" stroke="#2BB673" stroke-width="5" stroke-dasharray="4 5" class="sk-dash"/>${tick(105, 128, 1.1)}<text x="205" y="132" ${ff} font-size="15" fill="#33691E">only fits one way</text>`),
    // 12 You asked 'why?' one more time than anyone else
    () => frame(true, `<text x="200" y="118" ${ff} font-size="120" text-anchor="middle" fill="#fff" stroke="${ink}" stroke-width="6" paint-order="stroke" class="pulse" style="transform-origin:200px 80px">?</text>
      ${[[90, 50, 34], [120, 112, 22], [290, 56, 30], [318, 118, 20], [60, 100, 18], [346, 40, 16]].map(([x, y, s], i) => `<text x="${x}" y="${y}" ${ff} font-size="${s}" text-anchor="middle" fill="#7CB342" stroke="${ink}" stroke-width="2.5" paint-order="stroke" opacity="${.5 + i * .08}">?</text>`).join("")}
      ${spark(250, 30, 10)}${spark(150, 30, 7)}`)
  ];

  /* ---------- Firefighting cards (in deck order) ---------- */
  const FIRE = [
    // 1 Someone saved over the master file. FINAL_v7_REALLY_FINAL
    () => frame(false, `${doc(30, 30, 74, 92, "#fff", 3, -8)}${doc(84, 24, 74, 92, "#fff", 3, -2)}${doc(138, 20, 74, 92, "#FFE7E7", 3, 4)}
      <text x="70" y="136" ${fb} font-size="10" text-anchor="middle" fill="${ink}">FINAL.xlsx</text><text x="124" y="132" ${fb} font-size="10" text-anchor="middle" fill="${ink}">FINAL_v2</text>
      <rect x="228" y="44" width="160" height="62" rx="8" fill="#fff" ${o(3.5)}/><rect x="228" y="44" width="160" height="16" rx="8" fill="#3B4466"/><text x="308" y="80" ${fb} font-size="11.5" text-anchor="middle" fill="${ink}">FINAL_v7_REALLY_</text><text x="308" y="96" ${fb} font-size="11.5" text-anchor="middle" fill="${ink}">FINAL.xlsx: overwrite?</text>
      ${flame(330, 14, 30, 1, 150)}${flame(370, 12, 24, 2, 150)}`),
    // 2 Reply-all disaster. 300 people now know about the biscuits.
    () => frame(false, `${laptop(140, 48, 120)}${[[90, 40, -20, .9], [140, 22, -8, .8], [200, 12, 4, 1], [262, 24, 14, .85], [320, 46, 24, .9], [60, 92, -30, .7], [350, 96, 30, .7]].map(([x, y, r, s], i) => `<g class="sk-fly" style="--d:${i * .12}s">${env(x, y, s, r)}</g>`).join("")}
      <g transform="translate(200 96)"><circle r="16" fill="#D9A55B" ${o(3)}/>${[[-6, -5], [5, -6], [-2, 6], [7, 4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#8D5A2B"/>`).join("")}</g><text x="200" y="146" ${ff} font-size="14" text-anchor="middle" fill="${ink}">Reply all (300)</text>`),
    // 3 Sent for approval. Then approval of the approval.
    () => frame(false, `${[0, 1, 2].map(i => `${doc(40 + i * 110, 30, 76, 94, "#fff", 2, i * 3 - 3)}${stamp(78 + i * 110, 92, "PENDING", "#E5484D", -14, 86)}`).join("")}
      ${[116, 226].map(x => `<path d="M${x + 2} 76 h16 m-6 -6 l6 6 l-6 6" fill="none" ${o(3.5)}/>`).join("")}${hourglass(372, 74, .8)}`),
    // 4 A meeting that could have been an email
    () => frame(false, `<ellipse cx="160" cy="104" rx="120" ry="26" fill="#8D6E63" ${o(4)}/>${[60, 110, 160, 210, 260].map((x, i) => `<g><rect x="${x - 12}" y="${54 - (i % 2) * 4}" width="24" height="30" rx="8" fill="${["#7DB3F5", "#F27B7B", "#5CCB8C", "#F8DA6A", "#BE9AF5"][i]}" ${o(3)}/><circle cx="${x}" cy="${44 - (i % 2) * 4}" r="11" fill="#F1C7A1" ${o(3)}/><path d="M${x - 5} ${44 - (i % 2) * 4} h4 m2 0 h4" ${o(2)}/></g>`).join("")}
      ${clock(330, 50, 30, 4, 55)}${env(330, 118, 1.2, -8, "#E3F1FC")}<text x="160" y="110" ${ff} font-size="13" text-anchor="middle" fill="#fff">1 hr, 0 actions</text>`),
    // 5 A temporary workaround quietly became the process
    () => frame(false, `<path d="M0 64 h150 M250 64 h150 M0 96 h150 M250 96 h150" ${o(5)}/><rect x="0" y="64" width="150" height="32" fill="#AEB7DB"/><rect x="250" y="64" width="150" height="32" fill="#AEB7DB"/>
      <path d="M140 56 h120 v48 h-120z" fill="#C9CED8" ${o(4)}/>${[0, 1, 2].map(i => `<rect x="${150 + i * 34}" y="${50 - i * 2}" width="30" height="60" rx="3" fill="#D8D2C4" transform="rotate(${i * 8 - 8} ${165 + i * 34} 80)" ${o(2.5)}/>`).join("")}
      <rect x="168" y="24" width="64" height="22" rx="4" fill="#FFD23F" ${o(3)}/><text x="200" y="40" ${ff} font-size="12" text-anchor="middle" fill="${ink}">TEMP FIX</text><text x="200" y="134" ${fb} font-size="12" text-anchor="middle" fill="${ink}">installed 2019</text>
      ${[[150, 112, 0], [246, 116, .5]].map(([x, y, d]) => `<circle cx="${x}" cy="${y}" r="4" fill="#3DA9F5" class="sk-drip" style="animation-delay:${d}s"/>`).join("")}`),
    // 6 The audit spots your 5S was done five minutes before the audit
    () => frame(false, `<rect x="40" y="20" width="110" height="122" rx="6" fill="#C9A36B" ${o(4)}/><path d="M95 20 v122" ${o(3)}/><path d="M150 26 q34 30 6 60 q30 18 -2 52" fill="none" ${o(4)}/>
      ${[[160, 40, "#7DB3F5"], [176, 70, "#F8DA6A"], [164, 104, "#F27B7B"]].map(([x, y, c], i) => `<rect x="${x}" y="${y}" width="26" height="18" rx="3" fill="${c}" ${o(3)} transform="rotate(${i * 20 - 15} ${x} ${y})"/>`).join("")}
      <g transform="translate(250 30) rotate(18)"><rect x="-4" y="0" width="8" height="80" rx="3" fill="#8D6E63" ${o(3)}/><path d="M-20 80 h40 l6 30 h-52z" fill="#F2C94C" ${o(3.5)}/></g>${clock(340, 54, 28, 8, 55)}<text x="340" y="112" ${ff} font-size="13" text-anchor="middle" fill="${ink}">audit 9:00</text>`),
    // 7 Printer jam. Again.
    () => frame(false, `<rect x="120" y="54" width="160" height="70" rx="10" fill="#E3E7F2" ${o(4)}/><rect x="140" y="30" width="120" height="30" rx="4" fill="#fff" ${o(3.5)}/><rect x="140" y="98" width="120" height="12" rx="3" fill="#3B4466"/>
      <path d="M150 108 q20 18 40 4 q16 20 36 0 q16 16 30 -2 l4 22 h-110z" fill="#fff" ${o(3.5)}/><circle cx="256" cy="74" r="6" fill="#E5484D" class="pulse" style="transform-origin:256px 74px"/>
      <rect x="160" y="66" width="56" height="18" rx="3" fill="#1D2A1F"/><text x="188" y="80" ${ff} font-size="11" text-anchor="middle" fill="#7CFF6B">JAM</text>${smoke(150, 34, 0)}${smoke(250, 26, .7)}${smoke(200, 18, 1.3)}
      <text x="60" y="80" ${ff} font-size="26" fill="${ink}">#!?</text><text x="314" y="96" ${ff} font-size="16" fill="${ink}">again</text>`),
    // 8 The spreadsheet had a hidden column nobody knew about
    () => frame(false, `<rect x="60" y="20" width="280" height="114" rx="6" fill="#fff" ${o(4)}/>${[0, 1, 2, 3].map(r => `<path d="M60 ${48 + r * 22} h280" stroke="#AEB7DB" stroke-width="2"/>`).join("")}
      ${[120, 180, 194, 260].map(x => `<path d="M${x} 20 v114" stroke="#AEB7DB" stroke-width="2"/>`).join("")}<rect x="180" y="20" width="14" height="114" fill="#FFD23F" opacity=".7"/>
      ${["A", "B", "D", "E"].map((t, i) => `<text x="${[90, 150, 227, 300][i]}" y="40" ${ff} font-size="14" text-anchor="middle" fill="${ink}">${t}</text>`).join("")}
      <g transform="translate(187 78)"><ellipse cx="-4" cy="0" rx="4" ry="6" fill="#fff" ${o(2)}/><ellipse cx="5" cy="0" rx="4" ry="6" fill="#fff" ${o(2)}/><circle cx="-3" cy="1" r="2" fill="${ink}"/><circle cx="6" cy="1" r="2" fill="${ink}"/></g><text x="187" y="146" ${ff} font-size="12" text-anchor="middle" fill="${ink}">column C?!</text>`),
    // 9 Firefighting all week, no time to improve
    () => frame(false, `${["MON", "TUE", "WED", "THU", "FRI"].map((d, i) => `<g><rect x="${22 + i * 74}" y="24" width="62" height="70" rx="6" fill="#fff" ${o(3.5)}/><rect x="${22 + i * 74}" y="24" width="62" height="18" rx="6" fill="#E5484D" ${o(3)}/><text x="${53 + i * 74}" y="38" ${ff} font-size="11" text-anchor="middle" fill="#fff">${d}</text></g>`).join("")}
      ${[53, 127, 201, 275, 349].map((x, k) => flame(x, 18, 46 + (k % 2) * 10, k, 96)).join("")}<text x="200" y="128" ${ff} font-size="15" text-anchor="middle" fill="${ink}">Improvement time: 0 hrs</text>`),
    // 10 Someone finds the missing paperwork in the 'misc' drawer
    () => frame(false, `<rect x="110" y="40" width="180" height="96" rx="6" fill="#C9A36B" ${o(4)}/><rect x="122" y="56" width="156" height="34" rx="4" fill="#D9B98A" ${o(3)}/><rect x="122" y="96" width="156" height="34" rx="4" fill="#D9B98A" ${o(3)}/>
      <rect x="178" y="66" width="44" height="14" rx="2" fill="#fff" ${o(2)}/><text x="200" y="77" ${fb} font-size="10" text-anchor="middle" fill="${ink}">MISC</text>
      <g class="sk-rise">${doc(176, 4, 50, 58, "#fff", 2, -6)}</g>${spark(250, 14, 10, "#FFF3A0")}${spark(150, 24, 8, "#fff", .5)}${coin(330, 60, 15)}${coin(70, 80, 12)}`),
    // 11 Overtime to fix a defect that should never have happened
    () => frame(false, `<circle cx="340" cy="34" r="20" fill="#FFF3A0" ${o(3)}/><circle cx="350" cy="28" r="18" fill="#FFDDB5"/>${clock(110, 76, 44, 11, 50)}
      <g transform="translate(250 88) rotate(-35)"><rect x="-6" y="-6" width="80" height="12" rx="5" fill="#AEB7DB" ${o(3.5)}/><path d="M-6 -16 a16 16 0 1 0 0 32 l0 -8 a8 8 0 1 1 0 -16z" fill="#AEB7DB" ${o(3.5)}/></g>
      ${[[200, 40], [215, 30], [230, 22]].map(([x, y], i) => `<text x="${x}" y="${y}" ${ff} font-size="${12 + i * 3}" fill="${ink}" opacity=".7">z</text>`).join("")}<text x="110" y="142" ${ff} font-size="13" text-anchor="middle" fill="${ink}">23:50</text>`),
    // 12 The KPI went green because someone changed the target
    () => frame(false, `<path d="M90 120 a110 110 0 0 1 220 0" fill="none" stroke="#E5484D" stroke-width="26"/><path d="M90 120 a110 110 0 0 1 110 -110" fill="none" stroke="#F2B31B" stroke-width="26"/><path d="M250 26 a110 110 0 0 1 60 94" fill="none" stroke="#2BB673" stroke-width="26"/>
      <path d="M90 120 a110 110 0 0 1 220 0" fill="none" ${o(3)}/><path d="M200 120 L262 52" ${o(6)}/><circle cx="200" cy="120" r="9" fill="${ink}"/>
      <g transform="translate(312 56) rotate(30)"><rect x="-4" y="-40" width="8" height="40" rx="3" fill="#8D6E63" ${o(3)}/><path d="M-9 0 h18 l-2 18 h-14z" fill="#2BB673" ${o(3)}/></g><text x="200" y="146" ${ff} font-size="13" text-anchor="middle" fill="${ink}">target: whatever we hit</text>`),
    // 13 Your holiday request is still waiting for approval. The holiday was last week.
    () => frame(false, `<rect x="70" y="56" width="120" height="78" rx="12" fill="#5E8DD6" ${o(4)}/><path d="M108 56 v-14 h44 v14" fill="none" ${o(4)}/><path d="M70 82 h120" ${o(3)}/><circle cx="96" cy="108" r="9" fill="#FFD23F" ${o(2.5)}/>
      <path d="M60 50 l40 -30 M60 50 l10 40 M60 50 l60 10" stroke="#fff" stroke-width="1.5" opacity=".9"/><path d="M66 46 q10 6 18 -2 q8 8 16 0" fill="none" stroke="#fff" stroke-width="1.5"/>
      ${hourglass(240, 82, .9)}<rect x="290" y="34" width="84" height="80" rx="6" fill="#fff" ${o(3.5)}/><rect x="290" y="34" width="84" height="18" rx="6" fill="#E5484D" ${o(3)}/><text x="332" y="88" ${ff} font-size="28" text-anchor="middle" fill="${ink}">✗</text><text x="332" y="132" ${fb} font-size="11" text-anchor="middle" fill="${ink}">last week</text>`)
  ];

  /* ---------- the walk-on cast ----------
     Drawn in the same space as the game's Auditor (feet at y 222, head round y 80, centred on x 0).
     o: { suit, trousers, shirt, tie, skin, hair, hairStyle, vest, cap, prop, badge, face } */
  function walker(c) {
    const S = c.skin || "#F1C7A1";
    const leg = (x, cls) => `<g class="${cls}" style="transform-origin:${x}px 176px"><rect x="${x - 6}" y="174" width="12" height="42" rx="4" fill="${c.trousers || c.suit}" ${o(4)}/><path d="M${x - 8} 212 h${x < 0 ? 18 : 18} q4 0 6 8 h-26 q0 -8 2 -8z" fill="${ink}"/></g>`;
    const armL = `<g class="arm-l" style="transform-origin:-28px 124px"><path d="M-28 124 Q-40 146 -36 168" fill="none" stroke="${ink}" stroke-width="15" stroke-linecap="round"/><path d="M-28 124 Q-40 146 -36 168" fill="none" stroke="${c.suit}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="-36" cy="170" r="7" fill="${S}" ${o(3)}/>${c.prop === "coffee" ? `<g transform="translate(-36 168)"><rect x="-8" y="-14" width="16" height="22" rx="3" fill="#fff" ${o(3)}/><rect x="-8" y="-5" width="16" height="7" fill="#8D6E63"/><rect x="-9" y="-18" width="18" height="5" rx="2" fill="#3B4466" ${o(2.5)}/><path d="M-2 -24 q3 -5 0 -9 M4 -24 q3 -5 0 -9" stroke="#AEB7DB" stroke-width="2" fill="none" class="sk-steam"/></g>`
      : c.prop === "radio" ? `<g transform="translate(-36 166)"><rect x="-6" y="-14" width="12" height="22" rx="3" fill="#2A2F45" ${o(2.5)}/><path d="M3 -14 v-10" ${o(3)}/><circle cx="0" cy="-6" r="2" fill="#E5484D"/></g>` : ""}</g>`;
    const armR = `<g class="arm-r" style="transform-origin:28px 124px"><path d="M28 124 Q40 146 36 168" fill="none" stroke="${ink}" stroke-width="15" stroke-linecap="round"/><path d="M28 124 Q40 146 36 168" fill="none" stroke="${c.suit}" stroke-width="9" stroke-linecap="round"/><circle cx="36" cy="170" r="7" fill="${S}" ${o(3)}/></g>`;
    const vest = c.vest ? `<path d="M-30 122 L-25 182 Q0 188 25 182 L30 122 L12 116 L0 150 L-12 116Z" fill="${c.vest}" ${o(3)}/><path d="M-27 152 h54 M-26 168 h52" stroke="#E3E7F2" stroke-width="5"/>` : "";
    const tie = c.tie ? `<path d="M-11 113 L0 138 L11 113 Z" fill="${c.shirt || "#fff"}" ${o(3)}/><path d="M-3.5 116 h7 l3 26 -6.5 8 -6.5 -8 z" fill="${c.tie}" ${o(2.5)}/>` : `<path d="M-11 113 L0 132 L11 113 Z" fill="${c.shirt || "#fff"}" ${o(3)}/>`;
    const lapels = c.vest ? "" : `<path d="M-11 113 L-4 146 L-18 128 Z" fill="${c.lapel || c.suit}" ${o(3)}/><path d="M11 113 L4 146 L18 128 Z" fill="${c.lapel || c.suit}" ${o(3)}/>`;
    const badge = c.badge ? `<path d="M-14 116 L0 150 L14 116" fill="none" stroke="#3D7BE0" stroke-width="3"/><g transform="translate(0 154)"><rect x="-16" y="-4" width="32" height="20" rx="3" fill="#fff" ${o(2.5)}/><text x="0" y="10" ${ff} font-size="7.4" text-anchor="middle" fill="${ink}">${c.badge}</text></g>` : "";
    const hair = c.hairStyle === "slick" ? `<path d="M-24 76 Q-28 48 2 48 Q28 48 25 74 Q20 58 6 58 Q-4 56 -12 62 Q-22 68 -24 76Z" fill="${c.hair}" ${o(3)}/><path d="M-6 50 Q-14 54 -16 64" stroke="#fff" stroke-width="2.5" fill="none" opacity=".6"/>`
      : c.hairStyle === "short" ? `<path d="M-24 74 Q-24 50 0 50 Q24 50 24 74 Q18 60 0 60 Q-18 60 -24 74Z" fill="${c.hair}" ${o(3)}/>` : "";
    const cap = c.cap ? `<path d="M-25 70 Q-24 46 0 45 Q24 46 25 70 Z" fill="${c.cap}" ${o(3.5)}/><path d="M-26 68 h58 q8 0 8 6 h-66z" fill="${c.cap}" ${o(3.5)}/><circle cx="0" cy="58" r="5" fill="#FFD23F" ${o(2)}/>` : "";
    const face = c.face === "grin" ? `<path d="M-14 76 q5 -6 10 0 M4 76 q5 -6 10 0" fill="none" ${o(3)}/><path d="M-14 88 Q0 104 14 88 Z" fill="#fff" ${o(3)}/><path d="M-12 90 h24" stroke="${ink}" stroke-width="1.5"/>`
      : `<circle cx="-9" cy="77" r="3.6" fill="${ink}"/><circle cx="9" cy="77" r="3.6" fill="${ink}"/><path d="M-10 68 l7 2 M10 68 l-7 2" ${o(3)}/><path d="M-7 92 q7 -4 14 0" fill="none" ${o(3)}/>${c.tache ? `<path d="M-12 88 q6 -6 12 -2 q6 -4 12 2 q-6 4 -12 0 q-6 4 -12 0z" fill="${c.hair}" ${o(2)}/>` : ""}`;
    return `<svg viewBox="-62 30 124 200" class="walker"><ellipse cx="0" cy="221" rx="30" ry="5" fill="rgba(0,0,0,.25)"/>
      <g class="body">${leg(-8, "leg-l")}${leg(8, "leg-r")}${armL}
      <path d="M-30 118 Q0 104 30 118 L34 184 Q0 192 -34 184 Z" fill="${c.suit}" ${o(4)}/>${tie}${lapels}${vest}${badge}
      <rect x="-7" y="100" width="14" height="14" fill="${S}" ${o(3)}/>
      <ellipse cx="-23" cy="82" rx="4.5" ry="6.5" fill="${S}" ${o(3)}/><ellipse cx="23" cy="82" rx="4.5" ry="6.5" fill="${S}" ${o(3)}/>
      <ellipse cx="0" cy="80" rx="23" ry="26" fill="${S}" ${o(4)}/>${hair}${cap}${face}${armR}</g></svg>`;
  }
  const CEO = () => walker({ suit: "#2E3A6B", trousers: "#262F57", lapel: "#25305A", shirt: "#fff", tie: "#E5484D", skin: "#F3C9A6", hair: "#C9CED8", hairStyle: "slick", prop: "coffee", badge: "VISITOR", face: "grin" });
  const GUARD = () => walker({ suit: "#2C2F38", trousers: "#23262E", shirt: "#E3E7F2", vest: "#E8F04A", skin: "#9C6B4E", hair: "#2A1D17", cap: "#1F2A52", prop: "radio", tache: true });

  window.SkinArt = { kaizen: i => (KAIZEN[i - 1] || (() => ""))(), fire: i => (FIRE[i - 1] || (() => ""))(), CEO, GUARD, counts: [KAIZEN.length, FIRE.length] };
})();
