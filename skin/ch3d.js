/* CI Game app skin: 3D characters.
   The characters are rendered in Blender as layers (head, hair, top, trousers, shoes, hats...) on the game's own
   200 x 320 drawing, so CH.svg keeps working everywhere it's used. Layers that take your colours are stored as light
   (red) and shine (green) and coloured here with an SVG colour matrix. Eyes, brows and mouth are drawn live on top
   so every mood still works. Falls back to the flat drawings if the layers aren't there. */
(function () {
  "use strict";
  if (typeof CH === "undefined" || !window.CH3D_LAYERS) return;
  const LAY = window.CH3D_LAYERS;
  const NS = "http://www.w3.org/2000/svg";
  const PX = 2.5, VX = -6, VY = -24, K = 1.177;
  const src = id => (window.CH3D_DATA && window.CH3D_DATA[id]) || ("skin/3d/" + id + ".webp");
  const f = n => Math.round(n * 10) / 10;
  const mix = CH.mix;

  /* ---------- shared defs: a colour filter per tint, a mask per hat ---------- */
  let defs = null;
  const made = {};
  function defsEl() {
    if (defs && defs.isConnected) return defs;
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("width", "0"); s.setAttribute("height", "0"); s.setAttribute("aria-hidden", "true");
    s.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    defs = document.createElementNS(NS, "defs");
    s.appendChild(defs);
    (document.body || document.documentElement).appendChild(s);
    Object.keys(made).forEach(k => delete made[k]);
    return defs;
  }
  function tintId(hex) {
    const h = String(hex || "#888888").replace("#", "").toLowerCase().slice(0, 6);
    const id = "t3" + h;
    if (made[id]) return id;
    const d = defsEl();
    const n = parseInt(h, 16), r = ((n >> 16) & 255) / 255 * K, g = ((n >> 8) & 255) / 255 * K, b = (n & 255) / 255 * K;
    const fl = document.createElementNS(NS, "filter");
    fl.setAttribute("id", id); fl.setAttribute("color-interpolation-filters", "sRGB");
    fl.setAttribute("x", "0"); fl.setAttribute("y", "0"); fl.setAttribute("width", "1"); fl.setAttribute("height", "1");
    const m = document.createElementNS(NS, "feColorMatrix");
    m.setAttribute("type", "matrix");
    m.setAttribute("values", `${r.toFixed(4)} 1 0 0 0 ${g.toFixed(4)} 1 0 0 0 ${b.toFixed(4)} 1 0 0 0 0 0 0 1 0`);
    fl.appendChild(m); d.appendChild(fl);
    made[id] = 1;
    return id;
  }
  function maskId(clip) {
    const id = "m3" + clip;
    if (made[id]) return id;
    const e = LAY[clip]; if (!e) return null;
    const d = defsEl();
    const mk = document.createElementNS(NS, "mask");
    mk.setAttribute("id", id); mk.setAttribute("maskUnits", "userSpaceOnUse");
    mk.setAttribute("x", String(VX)); mk.setAttribute("y", String(VY)); mk.setAttribute("width", "212"); mk.setAttribute("height", "344");
    mk.innerHTML = `<rect x="${VX}" y="${VY}" width="212" height="344" fill="#fff"/>` + image(clip);
    d.appendChild(mk);
    made[id] = 1;
    return id;
  }
  function image(id, tint) {
    const e = LAY[id]; if (!e) return "";
    const [x, y, w, h, t] = e;
    const fl = t && tint ? ` filter="url(#${tintId(tint)})"` : "";
    return `<image href="${src(id)}" x="${f(VX + x / PX)}" y="${f(VY + y / PX)}" width="${f(w / PX)}" height="${f(h / PX)}" preserveAspectRatio="none"${fl}/>`;
  }

  /* ---------- the face, painted on: glossy eyes, brows, mouth ---------- */
  let gid = 0;
  function face(L, h, mood, skin, hc) {
    const { cx, cy, rx } = h, dx = rx * .37, ey = cy - 4, g = "e3" + (++gid);
    const ink = "#1A1B22", lid = mix(skin, -.05), line = mix(skin, -.62);
    let eyeRx = { round: 12, wide: 14.5, narrow: 12, sleepy: 12, dot: 4.2 }[L.eyes] || 12, eyeRy = { round: 14, wide: 16.5, narrow: 8.5, sleepy: 13, dot: 5.4 }[L.eyes] || 14;
    if (mood === "shock") { eyeRx *= 1.15; eyeRy *= 1.22; }
    let o = `<defs><radialGradient id="${g}w" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#D5DAE6"/></radialGradient>`
      + `<radialGradient id="${g}i" cx=".5" cy=".3" r=".75"><stop offset="0" stop-color="#8A5A3A"/><stop offset="1" stop-color="#3A2216"/></radialGradient>`
      + `<radialGradient id="${g}s"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`
      + `<radialGradient id="${g}b"><stop offset="0" stop-color="#FF5F74" stop-opacity=".45"/><stop offset="1" stop-color="#FF5F74" stop-opacity="0"/></radialGradient></defs>`;
    [-1, 1].forEach(sd => {
      const x = cx + sd * dx;
      o += `<ellipse cx="${f(x)}" cy="${f(ey + 1)}" rx="${f(eyeRx * 1.55)}" ry="${f(eyeRy * 1.35)}" fill="url(#${g}s)"/>`;
      if (L.eyes === "dot") { o += `<ellipse cx="${f(x)}" cy="${ey}" rx="${f(eyeRx)}" ry="${f(eyeRy)}" fill="${ink}"/><circle cx="${f(x + 1.3)}" cy="${f(ey - 1.8)}" r="1.3" fill="#fff"/>`; return; }
      const cid = `${g}c${sd < 0 ? "l" : "r"}`;
      o += `<clipPath id="${cid}"><ellipse cx="${f(x)}" cy="${ey}" rx="${f(eyeRx)}" ry="${f(eyeRy)}"/></clipPath>`;
      o += `<ellipse cx="${f(x)}" cy="${ey}" rx="${f(eyeRx)}" ry="${f(eyeRy)}" fill="url(#${g}w)"/>`;
      const ir = mood === "shock" ? eyeRx * .5 : eyeRx * .72, px = x + eyeRx * .06, py = ey + (L.eyes === "narrow" ? 0 : 1.5);
      o += `<g clip-path="url(#${cid})"><circle cx="${f(px)}" cy="${f(py)}" r="${f(ir)}" fill="url(#${g}i)"/><circle cx="${f(px)}" cy="${f(py)}" r="${f(ir * .5)}" fill="${ink}"/>`
        + `<ellipse cx="${f(px - ir * .32)}" cy="${f(py - ir * .38)}" rx="${f(ir * .3)}" ry="${f(ir * .24)}" fill="#fff" fill-opacity=".95"/><circle cx="${f(px + ir * .38)}" cy="${f(py + ir * .34)}" r="${f(ir * .12)}" fill="#fff" fill-opacity=".8"/>`
        + `<rect x="${f(x - eyeRx)}" y="${f(ey - eyeRy)}" width="${f(eyeRx * 2)}" height="${f(eyeRy * .7)}" fill="#000" fill-opacity=".14"/>`;
      // lids: sleepy eyes and smug looks are half shut
      if (L.eyes === "sleepy" || mood === "smug") o += `<rect x="${f(x - eyeRx - 1)}" y="${f(ey - eyeRy - 1)}" width="${f(eyeRx * 2 + 2)}" height="${f(eyeRy + 1)}" fill="${lid}"/><path d="M${f(x - eyeRx)},${f(ey)} Q${f(x)},${f(ey + 1.5)} ${f(x + eyeRx)},${f(ey)}" fill="none" stroke="${line}" stroke-width="1.6"/>`;
      o += `</g><path d="M${f(x - eyeRx * 1.02)},${f(ey - eyeRy * .05)} C${f(x - eyeRx * .9)},${f(ey - eyeRy * 1.15)} ${f(x + eyeRx * .9)},${f(ey - eyeRy * 1.15)} ${f(x + eyeRx * 1.02)},${f(ey - eyeRy * .05)}" fill="none" stroke="${line}" stroke-width="2.2" stroke-linecap="round"/>`;
    });
    // brows
    const by = ey - eyeRy - 8, bc = mix(hc, -.25), bw = L.brows === "thick" ? 7.5 : L.brows === "thin" ? 3.2 : 5;
    [-1, 1].forEach(sd => { const x = cx + sd * dx; let inner = 0, outer = 0, lift = 0;
      if (L.brows === "angry" || mood === "grimace") { inner = 6; outer = -3; } if (mood === "shock") lift = -7; if (mood === "worried") { inner = -6; outer = 3; }
      if (mood === "smug" && sd === 1) lift = -6;
      const x1 = x - sd * 10, x2 = x + sd * 10;
      o += `<path d="M${f(x1)},${f(by + inner + lift)} Q${f(x)},${f(by - 5 + lift)} ${f(x2)},${f(by + outer + lift)}" fill="none" stroke="${bc}" stroke-width="${bw}" stroke-linecap="round"/>`; });
    if (L.blush) o += `<ellipse cx="${f(cx - dx - 6)}" cy="${cy + 20}" rx="13" ry="8" fill="url(#${g}b)"/><ellipse cx="${f(cx + dx + 6)}" cy="${cy + 20}" rx="13" ry="8" fill="url(#${g}b)"/>`;
    return o;
  }
  function mouth(h, mood, skin) {
    const { cx, cy } = h, my = cy + 36, lip = mix(skin, -.55), M = "#4A1A26", T = "#F6F4EF", Tg = "#E8707A";
    if (mood === "grimace") return `<rect x="${cx - 17}" y="${my - 7}" width="34" height="15" rx="6" fill="${T}" stroke="${lip}" stroke-width="2.4"/><path d="M${cx - 16},${my} H${cx + 16} M${cx - 8},${my - 6} V${my + 7} M${cx},${my - 6} V${my + 7} M${cx + 8},${my - 6} V${my + 7}" stroke="#B8BCC8" stroke-width="1.6"/>`;
    if (mood === "shock") return `<ellipse cx="${cx}" cy="${my + 2}" rx="8" ry="10" fill="${M}"/><ellipse cx="${cx}" cy="${my + 7}" rx="5" ry="3" fill="${Tg}"/><ellipse cx="${cx}" cy="${my + 2}" rx="8" ry="10" fill="none" stroke="${lip}" stroke-width="2"/>`;
    if (mood === "neutral") return `<path d="M${cx - 12},${my} Q${cx},${my + 4} ${cx + 12},${my}" fill="none" stroke="${lip}" stroke-width="3.2" stroke-linecap="round"/>`;
    if (mood === "smug") return `<path d="M${cx - 12},${my + 2} Q${cx + 2},${my + 6} ${cx + 14},${my - 5}" fill="none" stroke="${lip}" stroke-width="3.2" stroke-linecap="round"/>`;
    if (mood === "worried") return `<path d="M${cx - 12},${my + 3} Q${cx},${my - 4} ${cx + 12},${my + 3}" fill="none" stroke="${lip}" stroke-width="3.2" stroke-linecap="round"/>`;
    const id = "mo" + (++gid);
    return `<clipPath id="${id}"><path d="M${cx - 18},${my - 4} Q${cx},${my + 20} ${cx + 18},${my - 4} Z"/></clipPath><path d="M${cx - 18},${my - 4} Q${cx},${my + 20} ${cx + 18},${my - 4} Z" fill="${M}"/>`
      + `<g clip-path="url(#${id})"><rect x="${cx - 20}" y="${my - 6}" width="40" height="6" fill="${T}"/><ellipse cx="${cx}" cy="${my + 9}" rx="9" ry="5" fill="${Tg}"/></g>`
      + `<path d="M${cx - 18},${my - 4} Q${cx},${my + 20} ${cx + 18},${my - 4} Z" fill="none" stroke="${lip}" stroke-width="2" stroke-linejoin="round"/>`;
  }

  /* ---------- the whole character ---------- */
  const CROPS = { full: "-6 -24 212 344", head: "10 -2 180 180", bust: "4 0 192 232", body: "0 140 200 180" };
  const TALL = ["quiff", "spiky", "mohawk", "afro", "bun", "curly"];
  function svg(look, o = {}) {
    const L = Object.assign({}, CH.DEFAULT, look || {}), mood = o.mood || "happy";
    const hk = ({ round: 1, oval: 1, wide: 1, square: 1, long: 1 })[L.head] ? L.head : "round";
    const [rx, ry] = { round: [60, 58], oval: [54, 64], wide: [66, 55], square: [58, 58], long: [50, 66] }[hk];
    const h = { cx: 100, cy: 96, rx, ry };
    const skin = CH.SKINS[L.skin] || CH.SKINS[2], hc = CH.HAIRC[L.hairc] || CH.HAIRC.brown;
    const b = ({ slim: 1, average: 1, broad: 1 })[L.build] ? L.build : "average";
    const top = (CH.TOPS[L.top] ? L.top : "tee"), topc = L.topc || CH.TOPS[top].c;
    const bot = CH.BOTTOMS[L.bottoms] ? L.bottoms : "jeans", botc = L.botc || CH.BOTTOMS[bot].c;
    const shoe = CH.SHOES[L.shoes] ? L.shoes : "trainers", shoec = L.shoec || "#E5484D";
    const hatOn = L.hat && L.hat !== "none";
    const tints = { skin, hair: hc, top: topc, tie: L.tiec || "#E5484D", vest: L.vestc || "#FF8A1E", bot: botc, shoe: shoec, hat: L.hatc || "#E5484D", belt: L.belt || "#FFFFFF" };
    const put = id => { const e = LAY[id]; return e ? image(id, tints[e[4]] || null) : ""; };
    let g = "";
    // body, from the floor up
    g += put("legs_" + b);
    ["upper", "sole"].forEach(p => { g += put(`shoe_${shoe}_${p}_${b}`); });
    g += put(`bot_${bot}_${b}`);
    g += put("arms_" + b);
    ["main", "collar", "buttons", "tie", "strings", "vest", "strips"].forEach(p => { g += put(`top_${top}_${p}_${b}`); });
    if (L.belt) g += put("belt_" + b);
    // a soft shadow under the chin
    g += `<ellipse cx="100" cy="${f(h.cy + ry - 2)}" rx="${f(rx * .7)}" ry="9" fill="#000" fill-opacity=".18"/>`;
    // head
    g += put("head_" + hk);
    if (L.nose && L.nose !== "none") g += put(`nose_${hk}_${L.nose}`);
    if (L.facial === "stubble") g += `<path d="M${f(100 - rx * .92)},${f(h.cy + ry * .1)} C${f(100 - rx * .9)},${f(h.cy + ry * .95)} ${f(100 + rx * .9)},${f(h.cy + ry * .95)} ${f(100 + rx * .92)},${f(h.cy + ry * .1)} C${f(100 + rx * .6)},${f(h.cy + ry * .55)} ${f(100 - rx * .6)},${f(h.cy + ry * .55)} ${f(100 - rx * .92)},${f(h.cy + ry * .1)} Z" fill="${hc}" fill-opacity=".22"/>`;
    g += face(L, h, mood, skin, hc) + mouth(h, mood, skin);
    if (L.facial && L.facial !== "none" && L.facial !== "stubble") g += put(`facial_${hk}_${L.facial}`);
    // hair: a hat flattens the tall styles, and hides what would poke through it
    let style = L.hair || "short";
    if (hatOn && TALL.includes(style)) style = "short";
    if (style !== "bald") {
      const clip = hatOn ? maskId(`hatclip_${hk}_${L.hat}`) : null;
      const hair = put(`hair_${hk}_${style}`);
      g += clip ? `<g mask="url(#${clip})">${hair}</g>` : hair;
    }
    if (L.glasses && L.glasses !== "none") { g += put(`glasses_${hk}_${L.glasses}_lens`) + put(`glasses_${hk}_${L.glasses}_frames`); }
    if (hatOn) { g += put(`hat_${hk}_${L.hat}_crown`) + put(`hat_${hk}_${L.hat}_band`); }
    const vb = CROPS[o.crop || "full"] || CROPS.full;
    return `<svg class="${o.cls || "chr"} ch3d" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${g}</svg>`;
  }
  const flat = CH.svg;
  CH.svg = function (look, o) {
    try { return svg(look, o); } catch (e) { return flat(look, o); }
  };
  CH.svgFlat = flat;
  CH.is3d = true;
})();
