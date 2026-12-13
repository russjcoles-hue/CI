/* Chess Coach: the shop. Board styles, piece sets, your club's colours and crest, and what happens when you win.
   Also draws club crests and runs the win celebrations. */
(function (root) {
  "use strict";
  // [id, name, price, light square, dark square]
  const BOARDS = [
    ["wood", "Wood", 0, "#E8D2A6", "#A06F49"], ["tournament", "Tournament", 0, "#ECEED6", "#6E8E5A"], ["slate", "Slate", 0, "#DDE3E6", "#73889A"],
    ["walnut", "Walnut", 120, "#D2AE84", "#5E3B22"], ["coral", "Coral", 120, "#F6DCD2", "#D27A6C"], ["ice", "Ice", 150, "#E8F3F9", "#7FB0CF"],
    ["marble", "Marble", 200, "#EEEBE5", "#9C9A96"], ["midnight", "Midnight", 220, "#9AA8CC", "#2F3B66"], ["emerald", "Emerald", 250, "#DCEDD5", "#2F7A4F"],
    ["royal", "Royal", 250, "#E8DAF2", "#7A4F9A"], ["gold", "Gold leaf", 400, "#F5E6AE", "#B98A2E"]
  ].map(([id, name, price, l, d]) => ({ id, name, price, l, d }));
  // piece sets: colours for each side (fill, outline), and "pixel" swaps the shapes for 8-bit ones
  const PIECES = [
    ["classic", "Classic", 0, "#FBF8F1", "#2B2620", "#2E2924", "#100E0B"],
    ["redblue", "Red and blue", 120, "#5B8BDE", "#132A57", "#D9493F", "#4E110D"],
    ["chalk", "Chalk", 150, "rgba(255,255,255,.18)", "#FFFFFF", "rgba(0,0,0,.28)", "#141210"],
    ["glass", "Glass", 200, "rgba(235,246,255,.62)", "#F7FCFF", "rgba(18,22,34,.6)", "#05070C"],
    ["neon", "Neon", 220, "#10202A", "#3DFFB0", "#24102A", "#FF5ADC"],
    ["metal", "Gold and silver", 250, "#E4E9EF", "#5E6773", "#DDB24E", "#5E4310"],
    ["pixel", "Pixel", 300, "#FBF8F1", "#2B2620", "#2E2924", "#100E0B"]
  ].map(([id, name, price, wf, wl, bf, bl]) => ({ id, name, price, wf, wl, bf, bl }));
  const FX = [
    ["none", "Just the sound", 0, "A little fanfare, nothing more."],
    ["confetti", "Confetti", 60, "A shower of confetti in your club colours."],
    ["topple", "King topple", 90, "Their king falls flat on the board."],
    ["coins", "Coin shower", 120, "It rains gold."],
    ["fireworks", "Fireworks", 180, "Rockets over the board."]
  ].map(([id, name, price, desc]) => ({ id, name, price, desc }));
  // club colours: the first eight are free, the metals cost
  const COLOURS = [
    ["#C8102E", 0], ["#1B4FA0", 0], ["#F2C230", 0], ["#1E8A4C", 0], ["#FFFFFF", 0], ["#1E1E24", 0], ["#E8742A", 0], ["#6A2C8E", 0],
    ["#7EC8E3", 30], ["#8B1E3F", 30], ["#2BB3A3", 30], ["#F48FB1", 30], ["#D4AF37", 60], ["#C0C6CE", 60], ["#B08D57", 60]
  ];
  const SHAPES = [["shield", "Shield", 0], ["round", "Round", 40], ["hex", "Hexagon", 60], ["diamond", "Diamond", 60], ["banner", "Banner", 80]];
  const PATTERNS = [["plain", "Plain", 0], ["halves", "Halves", 30], ["stripes", "Stripes", 30], ["hoops", "Hoops", 50], ["sash", "Sash", 50], ["quarters", "Quarters", 70], ["chevron", "Chevron", 70]];
  const EMBLEMS = [["n", "Knight", 0], ["r", "Rook", 30], ["b", "Bishop", 30], ["star", "Star", 40], ["q", "Queen", 60], ["bolt", "Lightning", 60], ["k", "King", 80], ["crown", "Crown", 100]];
  const CLUB = () => ({ name: "", short: "", c1: "#1B4FA0", c2: "#FFFFFF", shape: "shield", pattern: "plain", emblem: "n" });
  const FREE = { board: ["wood", "tournament", "slate"], pieces: ["classic"], fx: ["none"], colour: COLOURS.filter(c => !c[1]).map(c => c[0]), shape: ["shield"], pattern: ["plain"], emblem: ["n"] };

  /* ---------- crests ---------- */
  const OUTLINE = {
    shield: "M4 4 H36 V22 C36 34 28 41 20 45 C12 41 4 34 4 22 Z",
    round: "M20 6 A18 18 0 1 1 19.99 6 Z",
    hex: "M20 3 L37 13 V35 L20 45 L3 35 V13 Z",
    diamond: "M20 2 L38 24 L20 46 L2 24 Z",
    banner: "M5 3 H35 V45 L20 37 L5 45 Z"
  };
  const PATTERN = {
    plain: () => "",
    halves: c => `<rect x="20" y="0" width="20" height="48" fill="${c}"/>`,
    stripes: c => [8, 18, 28].map(x => `<rect x="${x}" y="0" width="5" height="48" fill="${c}"/>`).join(""),
    hoops: c => [10, 22, 34].map(y => `<rect x="0" y="${y}" width="40" height="6" fill="${c}"/>`).join(""),
    sash: c => `<path d="M-2 10 L10 -2 L42 34 L30 46 Z" fill="${c}"/>`,
    quarters: c => `<rect x="20" y="0" width="20" height="24" fill="${c}"/><rect x="0" y="24" width="20" height="24" fill="${c}"/>`,
    chevron: c => `<path d="M0 18 L20 32 L40 18 V27 L20 41 L0 27 Z" fill="${c}"/>`
  };
  const EMBLEM_PATH = {
    star: `<path d="M22.5 6 l4.6 9.6 10.4 1.2 -7.7 7.1 2.1 10.4 -9.4 -5.3 -9.4 5.3 2.1 -10.4 -7.7 -7.1 10.4 -1.2 z"/>`,
    bolt: `<path d="M26 4 L12 25 H21 L18 41 L33 18 H24 Z"/>`,
    crown: `<path d="M9 33 L6 13 L15 21 L22.5 9 L30 21 L39 13 L36 33 Z"/><path d="M9 33 H36 V38 H9 Z"/>`
  };
  const lum = hex => { const h = hex.replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map(x => x + x).join("") : h, 16); return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };
  let crestN = 0;
  function crest(club, size, extra) {
    const c = Object.assign(CLUB(), club || {}), id = "cr" + (++crestN), dark = "#141414";
    const P = root.Pieces && root.Pieces.SHAPES;
    const em = EMBLEM_PATH[c.emblem] || (P && P[c.emblem]) || "";
    const ink = lum(c.c1) > 0.6 && lum(c.c2) > 0.6 ? dark : "#FFFFFF";
    return `<svg class="crest ${extra || ""}" viewBox="0 0 40 48" width="${size || 40}" height="${Math.round((size || 40) * 1.2)}" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${OUTLINE[c.shape] || OUTLINE.shield}"/></clipPath></defs>
      <g clip-path="url(#${id})"><rect width="40" height="48" fill="${c.c1}"/>${(PATTERN[c.pattern] || PATTERN.plain)(c.c2)}</g>
      <path d="${OUTLINE[c.shape] || OUTLINE.shield}" fill="none" stroke="${dark}" stroke-width="2.2" stroke-linejoin="round"/>
      <g transform="translate(9.5 ${c.shape === "banner" ? 7 : 10}) scale(.47)" fill="${ink}" stroke="${ink === dark ? "#FFFFFF" : dark}" stroke-width="2.6" stroke-linejoin="round">${em}</g></svg>`;
  }
  /* a computer player's badge: their initials on a disc in their own colour */
  function badge(name, hue, size) {
    const ini = name.replace(/^The /, "").split(/\s+/).map(w => w[0]).slice(0, 2).join("");
    return `<svg class="badge" viewBox="0 0 40 40" width="${size || 28}" height="${size || 28}" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="hsl(${hue} 45% 42%)" stroke="rgba(0,0,0,.35)" stroke-width="2"/><text x="20" y="25.5" text-anchor="middle" font-size="15" font-weight="700" fill="#FFF" font-family="Atkinson Hyperlegible, system-ui, sans-serif">${ini}</text></svg>`;
  }

  /* ---------- 8-bit pieces ---------- */
  const PX = {
    p: ["............", ".....##.....", "....####....", "....####....", ".....##.....", "....####....", ".....##.....", ".....##.....", "....####....", "...######...", "..########..", "............"],
    r: ["............", "..##.##.##..", "..########..", "...######...", "...######...", "...######...", "...######...", "...######...", "..########..", ".##########.", ".##########.", "............"],
    n: ["............", ".....##.....", "....####....", "...######...", "..##.#####..", ".#########..", ".####.####..", ".....#####..", "....######..", "...#######..", "..#########.", "............"],
    b: ["............", ".....##.....", "....####....", "...##.###...", "...#.####...", "...######...", "....####....", ".....##.....", "....####....", "...######...", "..########..", "............"],
    q: ["............", ".#..#..#..#.", ".#.##.##.##.", ".##########.", "..########..", "..########..", "...######...", "...######...", "..########..", ".##########.", ".##########.", "............"],
    k: [".....##.....", "....####....", ".....##.....", "..##.##.##..", ".##########.", ".##########.", "..########..", "...######...", "...######...", "..########..", ".##########.", "............"]
  };
  const PX_SVG = {};
  Object.keys(PX).forEach(t => {
    const g = PX[t], on = (x, y) => y >= 0 && y < 12 && x >= 0 && x < 12 && g[y][x] === "#", c = 45 / 13, o = c / 2;
    let fill = "", line = "";
    for (let y = -1; y <= 12; y++) for (let x = -1; x <= 12; x++) {
      const px = (o + x * c).toFixed(2), py = (o + y * c).toFixed(2), s = c.toFixed(2);
      if (on(x, y)) fill += `M${px} ${py}h${s}v${s}h-${s}z`;
      else if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => on(x + dx, y + dy))) line += `M${px} ${py}h${s}v${s}h-${s}z`;
    }
    PX_SVG[t] = `<path class="po" d="${line}"/><path d="${fill}"/>`;
  });

  /* ---------- win celebrations ---------- */
  function celebrate(kind, colours) {
    if (!kind || kind === "none" || kind === "topple" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1);
    cv.className = "fx-canvas"; document.body.appendChild(cv);
    const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr, ctx = cv.getContext("2d");
    const cols = (colours || []).concat(["#F0C96A", "#FFFFFF", "#8FD19E"]);
    const R = (a, b) => a + Math.random() * (b - a), parts = [];
    const T = kind === "fireworks" ? 3400 : 2800, t0 = performance.now();
    if (kind === "confetti") for (let i = 0; i < 160; i++) parts.push({ x: R(0, W), y: R(-H * 0.6, -10), vx: R(-1.2, 1.2) * dpr, vy: R(2, 5) * dpr, r: R(0, 6.28), vr: R(-0.2, 0.2), w: R(6, 11) * dpr, h: R(3, 6) * dpr, c: cols[i % cols.length] });
    if (kind === "coins") for (let i = 0; i < 60; i++) parts.push({ x: R(0, W), y: R(-H, -20), vx: R(-0.6, 0.6) * dpr, vy: R(2, 4) * dpr, s: R(0, 6.28), r: R(10, 16) * dpr, b: 0 });
    const rockets = [];
    if (kind === "fireworks") for (let i = 0; i < 6; i++) rockets.push({ at: i * 420, x: R(W * 0.15, W * 0.85), y: H, ty: R(H * 0.15, H * 0.45), c: cols[i % cols.length], done: false });
    function frame(now) {
      const t = now - t0;
      ctx.clearRect(0, 0, W, H);
      const fade = Math.min(1, Math.max(0, (T - t) / 600));
      ctx.globalAlpha = fade;
      if (kind === "confetti") parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.03 * dpr; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.r * 2)), p.w, p.h); ctx.restore(); });
      if (kind === "coins") parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.12 * dpr; p.s += 0.18;
        if (p.y > H - p.r && p.vy > 0) { p.y = H - p.r; p.vy *= -0.45; p.b++; }
        const w = Math.abs(Math.cos(p.s)) * p.r;
        ctx.fillStyle = "#B8862B"; ctx.beginPath(); ctx.ellipse(p.x, p.y, w + 1.5 * dpr, p.r + 1.5 * dpr, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#F0C96A"; ctx.beginPath(); ctx.ellipse(p.x, p.y, w, p.r, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(p.x - w * 0.3, p.y - p.r * 0.3, w * 0.25, p.r * 0.25, 0, 0, 6.29); ctx.fill();
      });
      if (kind === "fireworks") {
        rockets.forEach(k => {
          if (t < k.at) return;
          if (!k.done) {
            const u = Math.min(1, (t - k.at) / 700), y = H - (H - k.ty) * (1 - Math.pow(1 - u, 2));
            ctx.fillStyle = "#FFF"; ctx.beginPath(); ctx.arc(k.x, y, 2.5 * dpr, 0, 6.29); ctx.fill();
            if (u >= 1) { k.done = true; for (let i = 0; i < 70; i++) { const a = R(0, 6.29), v = R(1, 5) * dpr; parts.push({ x: k.x, y: k.ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: Math.random() < 0.5 ? k.c : "#FFFFFF" }); } }
          }
        });
        parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.05 * dpr; p.vx *= 0.985; p.life -= 0.012; if (p.life <= 0) return; ctx.globalAlpha = fade * p.life; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2 * dpr, 0, 6.29); ctx.fill(); });
        ctx.globalAlpha = fade;
      }
      if (t < T) requestAnimationFrame(frame); else cv.remove();
    }
    requestAnimationFrame(frame);
    cv.addEventListener("pointerdown", () => cv.remove());
  }

  const api = { BOARDS, PIECES, FX, COLOURS, SHAPES, PATTERNS, EMBLEMS, CLUB, FREE, crest, badge, PX_SVG, celebrate };
  root.Shop = api;
})(typeof window !== "undefined" ? window : this);
