/* CI Game: the 3D counters. Twelve rendered pieces (skin/3d/ctr, made by tools/ci3d/counters.py), each drawn in its
   team's colour on a coloured base. Bodies are stored as light layers (red = shade, green = shine) so one image takes any
   colour; tyres, glass and eyes are a fixed-colour layer on top. Finishes (chrome, gold) and add-ons (plinth, sparkle,
   glow) come from the Career shop and only ever dress your own piece.
   Each counter is a self-contained SVG (its colour filter inside it), so it also works in the presenter's window. */
(function () {
  "use strict";
  if (!window.CTR3D) return;
  const L = window.CTR3D, K = 1.177;
  const src = k => (window.CH3D_DATA && window.CH3D_DATA["ctr/" + k]) || "skin/3d/ctr/" + k + ".webp";
  const FINISH = { chrome: "#DADFE6", gold: "#F2C14E" };
  const clean = hex => (String(hex || "#888888").replace("#", "").toLowerCase() + "888888").slice(0, 6);
  function filter(id, hex) {
    const n = parseInt(clean(hex), 16), r = ((n >> 16) & 255) / 255 * K, g = ((n >> 8) & 255) / 255 * K, b = (n & 255) / 255 * K;
    return `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${r.toFixed(4)} 1 0 0 0 ${g.toFixed(4)} 1 0 0 0 ${b.toFixed(4)} 1 0 0 0 0 0 0 1 0"/></filter>`;
  }
  const img = (k, f) => { const e = L[k]; if (!e) return ""; return `<image href="${src(k)}" x="${e[0]}" y="${e[1]}" width="${e[2]}" height="${e[3]}" preserveAspectRatio="none"${f ? ` filter="url(#${f})"` : ""}/>`; };
  const shade = (hex, f) => { const n = parseInt(clean(hex), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * f)); return `rgb(${c.join(",")})`; };
  const STARS = [[96, 92, 0], [236, 70, .5], [262, 190, 1.1], [70, 200, 1.6]];
  const star = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
  /* the counter itself. id: "hardhat"…; hex: team colour; o: { finish: "chrome"|"gold", plinth, sparkle, glow } */
  window.PIECE3D = function (id, hex, o) {
    o = o || {};
    const fin = FINISH[o.finish] ? o.finish : "plastic", body = `${id}_${fin === "plastic" ? "p" : "m"}`;
    if (!L[body]) return "";
    const tint = fin === "plastic" ? hex : FINISH[fin], fid = "k3" + clean(tint);
    const base = o.plinth && L.plinth
      ? img("plinth") + `<ellipse cx="154" cy="240" rx="98" ry="47" fill="${hex}" opacity=".92"/><ellipse cx="154" cy="240" rx="98" ry="47" fill="none" stroke="${shade(hex, .6)}" stroke-width="4"/>`
      : `<ellipse cx="154" cy="248" rx="104" ry="50" fill="${shade(hex, .55)}"/><ellipse cx="154" cy="241" rx="104" ry="50" fill="${hex}"/><ellipse cx="146" cy="234" rx="70" ry="26" fill="#fff" opacity=".18"/>`;
    const spk = o.sparkle ? `<g class="ctr-spk">${STARS.map(([x, y, d]) => `<path d="${star(x, y, 16)}" fill="#fff" style="animation-delay:${d}s;transform-origin:${x}px ${y}px"/>`).join("")}</g>` : "";
    return `<svg class="ctr${o.glow ? " ctr-glow" : ""}${fin !== "plastic" ? " ctr-" + fin : ""}" viewBox="4 8 304 304" aria-hidden="true" style="--g:${hex}"><defs>${filter(fid, tint)}</defs>${base}${img(body, fid)}${img(id + "_d")}${spk}</svg>`;
  };
  window.PIECE3D.ids = () => Object.keys(L).filter(k => k.endsWith("_p")).map(k => k.slice(0, -2));

  /* yours: the piece you picked, and what you've bought for it */
  const me = () => (typeof appMe === "function" && appMe()) || null;
  const career = () => (typeof appCareer === "function" && appCareer()) || null;
  window.MY_PIECE = function () {
    const p = me(), id = p && p.piece;
    if (typeof PIECES === "undefined") return 0;
    const k = PIECES.findIndex(x => x[2] === id);
    return k >= 0 ? k : 0;
  };
  window.MY_PIECE_OPTS = function () {
    const K2 = career(), c = K2 && K2.shop && K2.shop.ctr;
    return c ? { finish: c.finish, plinth: !!c.plinth, sparkle: !!c.sparkle, glow: !!c.glow } : null;
  };
  // which team is you: in a game against the computer, the one person playing; otherwise nobody (everyone's plain)
  window.PIECE_OPTS = function (t) {
    if (!G.cfg || typeof isBot !== "function" || isBot(t)) return null;
    const humans = Array.from({ length: G.cfg.teams }, (_, i) => i + 1).filter(x => !isBot(x));
    return humans.length === 1 && humans[0] === t ? window.MY_PIECE_OPTS() : null;
  };
  // the board may already be up with the flat icons: draw it again with the 3D pieces
  try { if (G.cfg && !(typeof HOME !== "undefined" && HOME.on)) renderAll(); } catch (e) {}
})();
