/* CI Game: the main menu in 3D. Each board's room is a Blender render (tools/ci3d/menu_rooms.py, kept in
   skin/3d/menu), with the board's three people drawn by the 3D character set in front of it. The value stream board on
   the CI wall, the board signs and the menu itself stay live on top. Falls back to the flat rooms if anything's missing.

   Each room has something going on in it, about that board (tools/ci3d/menu_anim.py renders the moving parts):
   - CI: the supervisor and the new starter build the value stream map note by note, it falls down, the worker
     sweeps it up (or hoovers) and it starts again. A forklift brings stock through; the run chart on the desk ticks on.
   - HSEQ: someone new turns up without a hard hat. They get asked, get handed a spare, and the days-safe board goes
     up by one. A forklift goes by on the far side of the barrier, beacon flashing.
   - Senior Leadership: the team works through real decisions from the game on the big screen. They talk it over,
     pick an option, and the scorecard moves: trust, delivery and risk. The actions go up on the whiteboard.
   Reduced motion: the rooms stay still, with everyone holding their things. Nothing runs while the tab's hidden. */
(function () {
  "use strict";
  if (typeof hmRoom !== "function" || typeof CH === "undefined") return;
  const GEO = /*GEO*/{"cast":{"y":-1.13,"pxm":276.54},"lane":{"ci":{"y":746.8,"pxm":221.09,"x0":667.3},"hs":{"y":734.8,"pxm":213.06,"x0":672.2}},"ci_monitor":[[1195.9,477.5],[1301.2,477.5],[1300.7,535.9],[1195.5,535.9]],"hs_days":[[1002.9,330.4],[1091.2,330.4],[1090.9,393.9],[1002.7,393.9]],"lead_screen":[[702.5,264.4],[1039.2,264.4],[1038.5,450.4],[702.8,450.4]],"lead_board":[[1408.1,293.4],[1602.0,293.4],[1600.1,434.4],[1406.7,434.4]],"fork_ci_r":{"box":[565.0,454.5,318.7,311.4]},"fork_ci_l":{"box":[463.4,454.5,360.5,311.4]},"fork_hs_r":{"box":[573.6,453.0,312.9,299.8],"beacon":[668.6,479.9]},"fork_hs_l":{"box":[475.8,453.0,347.6,299.8],"beacon":[674.6,479.9]},"broom":{"box":[567.8,749.1,189.4,87.1],"grip":[706.0,776.3],"head":[634.1,830.0]},"hoover":{"box":[574.5,754.9,171.0,85.6],"grip":[698.0,776.3],"head":[634.1,830.0]},"dustpan":{"box":[576.1,765.4,123.2,77.6],"pan":[634.1,830.0]},"mug":{"box":[610.9,789.7,59.3,48.0],"grip":[634.0,813.5]},"clipboard":{"box":[599.3,753.0,68.9,82.0],"grip":[634.0,797.0]},"hardhat":{"box":[559.6,773.5,143.6,79.5],"crown":[634.1,830.0]},"hs_fg":{"box":[207.6,545.2,1392.4,246.2]},"col":{"ci_monitor":"#9FFFFF","hs_days":"#393B43","lead_screen":"#4961AA","lead_board":"#F8F5F0"}}/*GEO*/;
  const src = id => (window.CH3D_DATA && window.CH3D_DATA["menu/menu_" + id]) || `skin/3d/menu/menu_${id}.webp`;
  const spr = id => (window.CH3D_DATA && window.CH3D_DATA["menu/mv_" + id]) || `skin/3d/menu/mv_${id}.webp`;
  /* the render's own wall and floor colours at its edges, so a tall phone screen never shows a seam */
  const EDGE = { ci: ["#73948E", "#99A7B0"], hs: ["#CAB389", "#AEA79C"], lead: ["#627090", "#8D8B8D"] };
  const P = (o) => Object.assign({ eyes: "round", brows: "soft", nose: "button", blush: false, facial: "none", glasses: "none" }, o);
  const CAST = {
    ci: [P({ head: "oval", skin: 1, hair: "short", hairc: "grey", glasses: "square", hat: "hardhat", hatc: "#FFFFFF", top: "hivis", topc: "#F2994A", bottoms: "chinos", botc: "#1E1E24", shoes: "boots", shoec: "#4F4F4F", build: "average" }),
      P({ head: "round", skin: 3, hair: "buzz", hairc: "dark", facial: "beard", hat: "hardhat", hatc: "#F2C94C", top: "hivis", topc: "#F2C94C", bottoms: "jeans", botc: "#3C5A9A", shoes: "boots", shoec: "#8B5E3C", build: "broad" }),
      P({ head: "long", skin: 6, hair: "ponytail", hairc: "black", hat: "hardhat", hatc: "#FFFFFF", top: "hivis", topc: "#F2C94C", bottoms: "joggers", botc: "#1E1E24", shoes: "trainers", shoec: "#FFFFFF", build: "slim" })],
    hs: [P({ head: "square", skin: 4, hair: "curly", hairc: "black", glasses: "thick", hat: "hardhat", hatc: "#2F80ED", top: "hivis", topc: "#F2994A", bottoms: "chinos", botc: "#4F4F4F", shoes: "boots", shoec: "#1E1E24", build: "average" }),
      P({ head: "wide", skin: 1, hair: "receding", hairc: "ginger", facial: "moustache", hat: "hardhat", hatc: "#F2C94C", top: "hivis", topc: "#F2C94C", bottoms: "jeans", botc: "#1F3A93", shoes: "boots", shoec: "#8B5E3C", build: "broad" }),
      P({ head: "oval", skin: 5, hair: "bun", hairc: "brown", glasses: "round", hat: "hardhat", hatc: "#FFFFFF", top: "hivis", topc: "#F2C94C", bottoms: "joggers", botc: "#4F4F4F", shoes: "trainers", shoec: "#E5484D", build: "slim" })],
    lead: [P({ head: "oval", skin: 6, hair: "bob", hairc: "black", hat: "none", top: "shirt", topc: "#FFFFFF", tiec: "#1F3A93", bottoms: "chinos", botc: "#1E1E24", shoes: "smart", shoec: "#1E1E24", build: "average" }),
      P({ head: "square", skin: 1, hair: "receding", hairc: "grey", glasses: "square", hat: "none", top: "shirt", topc: "#56CCF2", tiec: "#E5484D", bottoms: "chinos", botc: "#4F4F4F", shoes: "smart", shoec: "#1E1E24", build: "broad" }),
      P({ head: "round", skin: 3, hair: "quiff", hairc: "dark", hat: "none", top: "jumper", topc: "#9B51E0", bottoms: "chinos", botc: "#1F3A93", shoes: "smart", shoec: "#8B5E3C", build: "slim" })]
  };
  /* HSEQ: whoever turns up at the third spot is new each time, and arrives without a hat */
  const VISITORS = [
    P({ head: "oval", skin: 5, hair: "bun", hairc: "brown", glasses: "round", hat: "none", top: "hivis", topc: "#F2C94C", bottoms: "joggers", botc: "#4F4F4F", shoes: "trainers", shoec: "#E5484D", build: "slim" }),
    P({ head: "round", skin: 2, hair: "quiff", hairc: "blonde", hat: "none", top: "hivis", topc: "#F2994A", bottoms: "jeans", botc: "#3C5A9A", shoes: "boots", shoec: "#8B5E3C", build: "average" }),
    P({ head: "long", skin: 6, hair: "curly", hairc: "black", facial: "goatee", hat: "none", top: "hivis", topc: "#F2C94C", bottoms: "chinos", botc: "#1E1E24", shoes: "boots", shoec: "#4F4F4F", build: "broad" })
  ];
  const SPOTS = [860, 1070, 1330];
  const H = 316, Wd = Math.round(H * 212 / 344), TOP = Math.round(830 - H * 324 / 344);
  const HAND = { l: -52, r: 52, y: 772 };          // where the people's hands are, from their middle
  const HAT_Y = 597;                                 // the brim of a hard hat on their heads
  const live = () => !!GEO.cast;                     // the moving parts are shipped
  const rm = () => (typeof RM !== "undefined" && RM) || document.hidden;

  function body(look, mood) {
    let s = ""; try { s = CH.svg(look, { mood }); } catch (e) { return ""; }
    return s.replace(/^<svg /, `<svg x="${-Wd / 2}" y="${TOP}" width="${Wd}" height="${H}" `);
  }
  const img = (id, x, y, cls = "") => { const g = GEO[id]; if (!g) return ""; const b = g.box;
    return `<image class="${cls}" href="${spr(id)}" x="${(b[0] + x).toFixed(1)}" y="${(b[1] + y).toFixed(1)}" width="${b[2]}" height="${b[3]}"/>`; };
  /* a held thing: its grip lands on a hand (x from the person's middle) */
  function held(id, hx, hy = HAND.y, cls = "") {
    const g = GEO[id]; if (!g) return ""; const a = g.grip || g.crown || g.pan || g.head;
    return img(id, hx - a[0], hy - a[1], cls);
  }
  function person(id, k, cx, look, mood) {
    let hold = "";
    if (live()) {
      if (id === "ci" && k === 1) hold = `<g class="wa-mug">${held("mug", HAND.r, HAND.y + 4)}<g class="m3-steam">${[0, 1].map(i => `<path d="M${HAND.r - 6 + i * 10} ${HAND.y - 30} q-6 -10 0 -20 q6 -10 0 -20" style="animation-delay:${i * -1.2}s"/>`).join("")}</g></g>`;
      if (id === "ci" && k !== 1) hold = `<g class="m3-note" style="opacity:0"><rect x="${(k ? HAND.l : HAND.r) - 14}" y="${HAND.y - 26}" width="28" height="28" rx="2" fill="#FFD84D" stroke="#2B2F3A" stroke-width="2.5" transform="rotate(${k ? 8 : -8} ${k ? HAND.l : HAND.r} ${HAND.y - 12})"/></g>`;
      if (id === "hs" && k === 0) hold = held("clipboard", HAND.l, HAND.y + 6);
    }
    return `<g class="m3-at" data-k="${k}" style="transform:translate(${cx}px,0px)"><ellipse cx="0" cy="832" rx="62" ry="11" fill="#000" opacity=".22"/>
      <g class="m3-walk"><g class="hm3-p" style="--k:${k}"><g class="m3-body">${body(look, mood)}</g><g class="m3-hold">${hold}</g></g></g></g>`;
  }
  /* the screens and boards drawn live over the still */
  const quad = q => { const xs = q.map(p => p[0]), ys = q.map(p => p[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  function overlays(id) {
    if (!live()) return "";
    const C = GEO.col || {};
    if (id === "ci") { const r = quad(GEO.ci_monitor);
      return `<g class="m3-mon"><clipPath id="m3-mon-c"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/></clipPath><g clip-path="url(#m3-mon-c)">
        <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${C.ci_monitor || "#7FD8F5"}"/>
        <path d="M${r.x + 6} ${r.y + r.h * .38} H${r.x + r.w - 6}" stroke="#27AE60" stroke-width="2" stroke-dasharray="5 4"/>
        <polyline class="m3-run" fill="none" stroke="#1E2230" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points=""/></g></g>`; }
    if (id === "hs") { const r = quad(GEO.hs_days);
      return `<g class="m3-days"><rect x="${r.x - 1}" y="${r.y - 1}" width="${r.w + 2}" height="${r.h + 2}" fill="${C.hs_days || "#2E3036"}"/>
        <rect class="m3-days-glow" x="${r.x - 1}" y="${r.y - 1}" width="${r.w + 2}" height="${r.h + 2}" fill="#3FBF6F" opacity="0"/>
        <text class="m3-days-n" x="${r.x + r.w / 2}" y="${r.y + r.h * .74}" text-anchor="middle" style="font:800 ${Math.round(r.h * .62)}px var(--display);fill:#F7E04A">${HSQ.days}</text></g>`; }
    if (id === "lead") { const r = quad(GEO.lead_screen), b = quad(GEO.lead_board);
      return `<g class="m3-scr" data-x="${r.x}" data-y="${r.y}" data-w="${r.w}" data-h="${r.h}"><rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${C.lead_screen || "#3B5BA8"}"/><g class="m3-scr-in">${leadScore(r, LD.sc)}</g></g>
        <g class="m3-wb" data-x="${b.x}" data-y="${b.y}" data-w="${b.w}" data-h="${b.h}"></g>`; }
    return "";
  }
  function lane(id) {
    if (!live() || (id !== "ci" && id !== "hs")) return "";
    return `<g class="m3-lane m3-lane-${id}"></g>${id === "hs" && GEO.hs_fg ? img("hs_fg", 0, 0, "m3-fg") : ""}`;
  }
  const _room = window.hmRoom;
  window.hmRoom = function (id) {
    if (!EDGE[id] || !CAST[id]) return _room.apply(this, arguments);
    const [wall, floor] = EDGE[id];
    const cast = CAST[id].map((L, k) => id === "hs" && k === 2 && live() && !rm() ? "" : person(id, k, SPOTS[k], L, "happy")).join("");
    return `<g class="set set-${id} set3d"${id === "ci" ? ' id="ci-set"' : ""}><rect x="-200" y="-300" width="2000" height="960" fill="${wall}"/><rect x="-200" y="640" width="2000" height="700" fill="${floor}"/>
      <image href="${src(id)}" x="0" y="0" width="1600" height="900" preserveAspectRatio="none"/>
      ${overlays(id)}
      ${id === "ci" && typeof vsmHtml === "function" ? vsmHtml() : ""}
      ${lane(id)}
      <g class="m3-cast">${cast}</g><g class="m3-fly"></g><g class="m3-bubs"></g></g>`;
  };
  window.MENU3D = true;

  /* ---------- the running bits: timers and animations that all stop together ---------- */
  const L = { run: 0, t: [], an: [], scene: null, obs: [] };
  const $s = sel => document.querySelector(`#home .set-${L.scene} ${sel}`);
  function at(ms, fn) {
    const run = L.run, id = setTimeout(() => { const i = L.t.indexOf(id); if (i >= 0) L.t.splice(i, 1); if (run === L.run && typeof HOME !== "undefined" && HOME.on && !document.hidden) fn(); }, ms);
    L.t.push(id);
  }
  function every(ms, fn) { const run = L.run; const id = setInterval(() => { if (run === L.run && !document.hidden) fn(); }, ms); L.t.push(id); }
  function an(el, kf, o) {
    if (!el || !el.animate) return null; const opt = Object.assign({ duration: 500, fill: "forwards", easing: "ease-out" }, o), a = el.animate(kf, opt); L.an.push(a);
    if (opt.fill === "none") a.addEventListener("finish", () => drop(a));
    return a;
  }
  function drop(a) { const i = L.an.indexOf(a); if (i >= 0) L.an.splice(i, 1); }
  function stop() {
    L.run++; L.t.forEach(t => { clearTimeout(t); clearInterval(t); }); L.t = []; L.an.forEach(a => { try { a.cancel(); } catch (e) {} }); L.an = [];
    L.obs.forEach(o => o.disconnect()); L.obs = []; L.scene = null;
  }
  const who = k => $s(`.m3-at[data-k="${k}"]`);
  const POS = {};
  function place(k, x) { const el = who(k); if (el) el.style.transform = `translate(${x}px,0px)`; POS[k] = x; }
  function walk(k, x, ms = 1800) {
    const el = who(k); if (!el) return; const from = POS[k] == null ? SPOTS[k] : POS[k];
    const w = el.querySelector(".m3-walk"); if (w) w.classList.add("walking");
    const a = an(el, [{ transform: `translate(${from}px,0px)` }, { transform: `translate(${x}px,0px)` }], { duration: ms, easing: "ease-in-out" });
    POS[k] = x;
    at(ms, () => { el.style.transform = `translate(${x}px,0px)`; if (a) { a.cancel(); drop(a); } if (w) w.classList.remove("walking"); });
  }
  function hop(k, lean = 0, ms = 380) {
    const w = who(k) && who(k).querySelector(".m3-walk");
    an(w, [{ transform: "translateY(0px) rotate(0deg)" }, { transform: `translateY(-18px) rotate(${lean}deg)`, offset: .4 }, { transform: "translateY(0px) rotate(0deg)" }], { duration: ms, easing: "ease-out", fill: "none" });
  }
  const LOOKS = {};
  function mood(k, m) { const el = who(k); const b = el && el.querySelector(".m3-body"); if (b) b.innerHTML = body(LOOKS[k], m); }
  /* a speech bubble over someone's head */
  function say(k, text, ms = 2600) {
    const box = $s(".m3-bubs"); if (!box) return;
    const x = POS[k] == null ? SPOTS[k] : POS[k], fs = 25, w = Math.max(90, Math.round(text.length * fs * .53) + 36), h = 52, bx = Math.max(700, Math.min(1500 - w, x - w / 2)), by = TOP - h - 26;
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "m3-bub");
    g.innerHTML = `<path d="M${bx + 14} ${by} H${bx + w - 14} Q${bx + w} ${by} ${bx + w} ${by + 14} V${by + h - 14} Q${bx + w} ${by + h} ${bx + w - 14} ${by + h} H${x + 12} L${x - 2} ${by + h + 18} L${x - 6} ${by + h} H${bx + 14} Q${bx} ${by + h} ${bx} ${by + h - 14} V${by + 14} Q${bx} ${by} ${bx + 14} ${by} Z" fill="#FFFFFF" stroke="#2B2F3A" stroke-width="3.5" stroke-linejoin="round"/>
      <text x="${bx + w / 2}" y="${by + h / 2 + fs * .36}" text-anchor="middle" style="font:700 ${fs}px var(--display);fill:#1E2230">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
    g.style.transformOrigin = `${x}px ${by + h + 18}px`;
    box.appendChild(g);
    an(g, [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1.06)", offset: .7 }, { opacity: 1, transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(.3,1.4,.5,1)" });
    at(ms, () => { const a = an(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); if (a) a.onfinish = () => { g.remove(); L.an.forEach(x => { if (x.effect && x.effect.target === g) drop(x); }); drop(a); }; else g.remove(); });
  }
  /* a forklift through the room, behind the people. HSEQ's has a beacon and stays behind the barrier */
  function forklift(id, dir, ms = 9000) {
    const laneEl = $s(".m3-lane"); if (!laneEl) return;
    const nm = `fork_${id}_${dir > 0 ? "r" : "l"}`, g = GEO[nm]; if (!g) return;
    const b = g.box, beacon = g.beacon ? `<circle class="m3-beacon" cx="${g.beacon[0]}" cy="${g.beacon[1]}" r="9" fill="#FFB020"/><circle class="m3-beacon m3-halo" cx="${g.beacon[0]}" cy="${g.beacon[1]}" r="24" fill="#FFB020" opacity=".35"/>` : "";
    const fk = document.createElementNS("http://www.w3.org/2000/svg", "g");
    fk.innerHTML = `<g class="m3-idle">${img(nm, 0, 0)}${beacon}</g>`;
    laneEl.appendChild(fk);
    const start = dir > 0 ? 420 - (b[0] + b[2]) : 1720 - b[0], end = dir > 0 ? 1720 - b[0] : 420 - (b[0] + b[2]);
    const a = an(fk, [{ transform: `translate(${start}px,0px)` }, { transform: `translate(${end}px,0px)` }], { duration: ms, easing: "linear" });
    at(ms + 50, () => { fk.remove(); if (a) drop(a); });
    return a;
  }

  /* ---------- CI: the value stream map, built, dropped, swept up ---------- */
  function ciStart() {
    const set = document.getElementById("ci-set"); if (!set) return;
    [0, 1, 2].forEach(k => { LOOKS[k] = CAST.ci[k]; POS[k] = SPOTS[k]; });
    const notes = k => who(k) && who(k).querySelector(".m3-note");
    const holdNote = (k, c) => { const n = notes(k); if (!n) return; n.querySelector("rect").setAttribute("fill", c); n.style.opacity = 1; };
    const dropNote = k => { const n = notes(k); if (n) n.style.opacity = 0; };
    L.holdNote = holdNote; L.dropNote = dropNote;
    // a new sheet going up: both of them pick up a note
    const v = document.getElementById("vsm");
    if (v) { const o = new MutationObserver(() => { if (v.classList.contains("building")) { holdNote(0, VN[0].c); holdNote(2, VN[5].c); } }); o.observe(v, { attributes: true, attributeFilter: ["class"] }); L.obs.push(o);
      if (v.classList.contains("building")) { holdNote(0, VN[0].c); holdNote(2, VN[5].c); } }
    // it falls: everyone's shocked. Then the worker walks over to clean up, and back with the mug
    let was = "";
    const o = new MutationObserver(() => {
      const c = set.className.baseVal || set.getAttribute("class") || "", sh = /\bshock\b/.test(c), sw = /\bw-(broom|hoover)\b/.exec(c);
      const now = (sh ? "s" : "") + (sw ? sw[1] : "");
      if (now === was) return; const prev = was; was = now;
      if (sh && !/s/.test(prev)) { [0, 1, 2].forEach(k => mood(k, "shock")); hop(2, -3, 320); }
      if (!sh && /s/.test(prev)) { mood(0, "grimace"); mood(1, "neutral"); mood(2, "worried"); at(2600, () => { mood(0, "happy"); mood(2, "happy"); }); }
      if (sw && !/(broom|hoover)/.test(prev)) {
        const tool = sw[1], g = GEO[tool]; if (!g) return;
        const head = tool === "broom" ? 904 : 944, x = head + (g.grip[0] - g.head[0]) - HAND.l;     // the tool's head where the mess is
        walk(1, x, 520);
        const t = who(1) && who(1).querySelector(`.wa-${tool} .m3-tool`);
        if (t) an(t, tool === "broom" ? [{ transform: "rotate(0deg)" }, { transform: "rotate(7deg)" }, { transform: "rotate(-5deg)" }, { transform: "rotate(0deg)" }]
          : [{ transform: "translateX(0px)" }, { transform: "translateX(-18px)" }, { transform: "translateX(10px)" }, { transform: "translateX(0px)" }], { duration: tool === "broom" ? 640 : 520, iterations: 7, delay: 500, easing: "ease-in-out", fill: "none" });
      }
      if (!sw && /(broom|hoover)/.test(prev)) { walk(1, SPOTS[1], 900); at(950, () => mood(1, "happy")); }
    });
    o.observe(set, { attributes: true, attributeFilter: ["class"] }); L.obs.push(o);
    // the worker's tools, held ready (the game's own story shows and hides them)
    const hw = who(1) && who(1).querySelector(".m3-hold");
    if (hw && GEO.broom) {
      const tool = (id, hx) => { const g = GEO[id], a = g.grip; return `<g class="m3-tool" style="transform-origin:${hx}px ${HAND.y}px">${img(id, hx - a[0], HAND.y - a[1])}</g>`; };
      const panAt = GEO.dustpan ? img("dustpan", HAND.l - 132 - GEO.dustpan.pan[0], 858 - GEO.dustpan.pan[1]) : "";
      hw.insertAdjacentHTML("beforeend", `<g class="wa-broom">${panAt}${tool("broom", HAND.l)}</g><g class="wa-hoover">${tool("hoover", HAND.l)}</g>`);
    }
    // forklifts bring stock through now and then
    let dir = -1;
    const fork = () => { forklift("ci", dir, 8600); dir = -dir; at(16000 + Math.random() * 12000, fork); };
    at(5000 + Math.random() * 4000, fork);
    // the run chart on the desk
    const pl = $s(".m3-run"), r = quad(GEO.ci_monitor), pts = [];
    if (pl) {
      for (let i = 0; i < 10; i++) pts.push(.35 + Math.random() * .35);
      const draw = () => pl.setAttribute("points", pts.map((v, i) => `${(r.x + 6 + i * (r.w - 12) / 9).toFixed(1)},${(r.y + 6 + v * (r.h - 12)).toFixed(1)}`).join(" "));
      draw(); every(1400, () => { pts.shift(); const last = pts[pts.length - 1]; pts.push(Math.max(.05, Math.min(.95, last + (Math.random() - .55) * .3))); draw(); });
    }
  }
  /* the notes come from the 3D people's hands now: a little hop, and it's on */
  if (typeof vsmPlace === "function" && typeof VN !== "undefined") {
    const _place = window.vsmPlace;
    window.vsmPlace = function (n) {
      if (!live() || !document.querySelector("#home .set-ci .m3-at")) return _place.apply(this, arguments);
      const boss = n.i < 5, k = boss ? 0 : 2, x = (POS[k] == null ? SPOTS[k] : POS[k]) + (boss ? HAND.r : HAND.l), y = HAND.y - 12;
      hop(k, boss ? 5 : -5);
      if (L.dropNote) L.dropNote(k);
      const next = boss ? (n.i < 4 ? n.i + 1 : -1) : (n.i < 8 ? n.i + 1 : -1);
      if (next >= 0 && L.holdNote) at(380, () => L.holdNote(k, VN[next].c));
      const dx = x - n.cx, dy = y - n.cy, el = document.getElementById("vn" + n.i);
      if (el && el.animate && typeof VSM !== "undefined") VSM.an.push(el.animate([{ opacity: 1, transform: `translate(${dx}px, ${dy}px) scale(.45, .45) rotate(${boss ? -30 : 30}deg)` },
        { opacity: 1, transform: `translate(${(dx * .4).toFixed(1)}px, ${(dy * .4 - 90).toFixed(1)}px) scale(.85, .85) rotate(${boss ? 160 : -160}deg)`, offset: .5 },
        { opacity: 1, transform: "translate(0px, 0px) scale(1.16, .86) rotate(0deg)", offset: .84 },
        { opacity: 1, transform: "translate(0px, 0px) scale(1, 1) rotate(0deg)" }], { duration: 640, easing: "cubic-bezier(.25,.6,.35,1)", fill: "forwards" }));
    };
  }

  /* ---------- HSEQ: no hat, a quiet word, a spare, and another day safe ---------- */
  const HSQ = { days: 120, n: 0 };
  function hsStart() {
    [0, 1].forEach(k => { LOOKS[k] = CAST.hs[k]; POS[k] = SPOTS[k]; });
    const cast = $s(".m3-cast"); if (!cast) return;
    const loop = () => {
      const v = Object.assign({}, VISITORS[HSQ.n++ % VISITORS.length]); LOOKS[2] = v;
      const old = who(2); if (old) old.remove();
      cast.insertAdjacentHTML("beforeend", person("hs", 2, 1760, v, "happy")); POS[2] = 1760;
      at(600, () => walk(2, SPOTS[2], 2300));
      at(3200, () => { mood(0, "worried"); say(0, "Hard hat?", 2400); });
      at(3900, () => mood(2, "shock"));
      at(4800, () => { mood(2, "grimace"); hop(2, 0, 300); });
      at(5700, () => {                                     // the worker passes a spare over
        mood(1, "happy"); const fly = $s(".m3-fly"), g = GEO.hardhat; if (!fly || !g) return;
        const x0 = POS[1] + HAND.r, y0 = HAND.y - 6, x1 = POS[2], y1 = HAT_Y;
        const h = document.createElementNS("http://www.w3.org/2000/svg", "g");
        h.innerHTML = img("hardhat", -g.crown[0], -g.crown[1]); fly.appendChild(h);
        const a = an(h, [{ transform: `translate(${x0}px,${y0}px) rotate(0deg) scale(.8)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 170}px) rotate(-200deg) scale(.95)`, offset: .5 },
          { transform: `translate(${x1}px,${y1}px) rotate(-360deg) scale(1)` }], { duration: 900, easing: "cubic-bezier(.3,.2,.4,1)" });
        at(900, () => { h.remove(); if (a) drop(a); LOOKS[2] = Object.assign({}, v, { hat: "hardhat", hatc: "#FFFFFF" }); mood(2, "happy"); hop(2, 0, 300); });
      });
      at(7000, () => { say(2, "Cheers!", 1800); mood(0, "happy"); });
      at(8200, () => {                                      // another day without anyone getting hurt
        const n = $s(".m3-days-n"), gl = $s(".m3-days-glow"); HSQ.days++;
        if (n) { an(n, [{ transform: "scaleY(1)" }, { transform: "scaleY(0)", offset: .45 }, { transform: "scaleY(1)" }], { duration: 420, fill: "none" }); at(190, () => { n.textContent = HSQ.days; }); n.style.transformBox = "fill-box"; n.style.transformOrigin = "50% 50%"; }
        if (gl) an(gl, [{ opacity: 0 }, { opacity: .55, offset: .3 }, { opacity: 0 }], { duration: 1400, fill: "none" });
      });
      at(9600, () => forklift("hs", HSQ.n % 2 ? -1 : 1, 9000));
      at(17500, () => walk(2, 1760, 2600));
      at(21000, loop);
    };
    loop();
  }

  /* ---------- Senior Leadership: decisions on the big screen, the scorecard moves ---------- */
  const DEC = [
    ["Best manager signing off his own overtime", [["Investigate it properly", [1, -1, -2]], ["Deal with it quietly", [-1, 2, 1]], ["Fix the sign-off for all", [-1, 1, -1]]]],
    ["Engagement down 18 points", [["Publish it all", [2, -1, 1]], ["Independent review first", [-1, 0, -2]], ["Fix three things in 90 days", [1, 1, 1]]]],
    ["A buyer may be taking backhanders", [["Suspend the supplier", [1, -2, -2]], ["Look into it quietly", [0, 1, 1]], ["Bring in outside investigators", [-1, 0, -2]]]],
    ["The regulator says 'material weaknesses'", [["Accept it and fund the fix", [0, -1, -3]], ["Challenge some of it", [1, 0, 1]], ["Do the minimum", [0, 1, 1]]]],
    ["Biggest client wants our lead replaced", [["Back her", [2, -1, 1]], ["Move her on", [-2, 2, 0]], ["Get everyone in a room", [1, 1, 1]]]],
    ["Overheads down 10% by year end", [["Make 40 redundancies", [-3, 1, 1]], ["Freeze hiring", [0, -1, 0]], ["Every team finds its 10%", [1, -1, 0]]]],
    ["A near miss: a load dropped on site", [["Head office investigates", [-1, -1, -3]], ["Leave it with the site", [1, 1, 2]], ["Report it, the site leads", [1, -1, -1]]]],
    ["The finance system could fail any day", [["Replace it now", [0, -2, -3]], ["Patch it, plan it properly", [0, 0, -1]], ["Keep running it", [0, 2, 2]]]]
  ];
  const ASK = ["Who owns this?", "What's the risk if we don't?", "What would we stop doing?", "How will people read it?", "What does good look like?",
    "Right call, or easy call?", "Who else needs to be in the room?", "What would the team say?", "Can we live with that?"];
  const LD = { sc: [5, 5, 5], n: Math.floor(Math.random() * DEC.length), notes: 0 };
  const scCol = (i, v) => i < 2 ? (v >= 6 ? "#3FBF6F" : v <= 2 ? "#FF5A5A" : "#F2C94C") : (v <= 4 ? "#3FBF6F" : v >= 8 ? "#FF5A5A" : "#F2C94C");
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  function leadScore(r, sc, hi) {
    const pad = r.w * .07, fs = r.h * .105, rowH = r.h * .2, top = r.y + r.h * .3, barX = r.x + r.w * .36, barW = r.w - (barX - r.x) - pad, seg = barW / 10;
    let s = `<text x="${r.x + pad}" y="${r.y + r.h * .17}" style="font:800 ${(fs * 1.15).toFixed(1)}px var(--display);fill:#FFFFFF">Scorecard</text>`;
    ["Trust", "Delivery", "Risk"].forEach((t, i) => {
      const y = top + i * rowH, v = sc[i], c = scCol(i, v);
      s += `<text x="${r.x + pad}" y="${(y + fs * .8).toFixed(1)}" style="font:700 ${fs.toFixed(1)}px var(--display);fill:${hi === i ? "#FFFFFF" : "rgba(255,255,255,.85)"}">${t}</text>`;
      for (let j = 0; j < 10; j++) s += `<rect class="m3-seg" x="${(barX + j * seg + 1).toFixed(1)}" y="${y.toFixed(1)}" width="${(seg - 3).toFixed(1)}" height="${(fs * .95).toFixed(1)}" rx="2" fill="${j < v ? c : "rgba(255,255,255,.14)"}"/>`;
    });
    return s;
  }
  function leadCard(r, d, pick) {
    const pad = r.w * .06, fs = r.h * .1, t = d[0];
    let lines = [t];
    if (t.length > 27) {                                     // two lines, split near the middle
      let best = -1; for (let i = 0; i < t.length; i++) if (t[i] === " " && (best < 0 || Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2))) best = i;
      if (best > 0) lines = [t.slice(0, best), t.slice(best + 1)];
    }
    let s = `<text x="${r.x + pad}" y="${r.y + r.h * .15}" style="font:700 ${(fs * .78).toFixed(1)}px var(--display);fill:#F2C94C">Decision</text>`;
    lines.slice(0, 2).forEach((t, i) => { s += `<text x="${r.x + pad}" y="${(r.y + r.h * .28 + i * fs * 1.12).toFixed(1)}" style="font:800 ${fs.toFixed(1)}px var(--display);fill:#FFFFFF">${esc(t)}</text>`; });
    const oy = r.y + r.h * (lines.length > 1 ? .5 : .42), oh = r.h * .14;
    d[1].forEach((o, i) => {
      const y = oy + i * (oh + r.h * .025), on = pick === i, off = pick != null && !on;
      s += `<g class="m3-opt" opacity="${off ? .35 : 1}"><rect x="${r.x + pad}" y="${y.toFixed(1)}" width="${(r.w - pad * 2).toFixed(1)}" height="${oh.toFixed(1)}" rx="5" fill="${on ? "#B4F03C" : "rgba(255,255,255,.13)"}"/>
        <text x="${r.x + pad + 10}" y="${(y + oh * .7).toFixed(1)}" style="font:700 ${(fs * .78).toFixed(1)}px var(--display);fill:${on ? "#1E2230" : "#FFFFFF"}">${"ABC"[i]}  ${esc(o[0])}${on ? "  ✓" : ""}</text></g>`;
    });
    return s;
  }
  function leadStart() {
    [0, 1, 2].forEach(k => { LOOKS[k] = CAST.lead[k]; POS[k] = SPOTS[k]; });
    const scr = $s(".m3-scr"), inn = $s(".m3-scr-in"), wb = $s(".m3-wb"); if (!scr || !inn) return;
    const r = { x: +scr.dataset.x, y: +scr.dataset.y, w: +scr.dataset.w, h: +scr.dataset.h };
    const swap = html => { an(inn, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "none" }); at(200, () => { inn.innerHTML = html; an(inn, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, fill: "none" }); }); };
    /* whoever's talking steps forward a little */
    const talk = (k, t, ms = 2600) => {
      const w = who(k) && who(k).querySelector(".m3-walk"), f = Math.min(.2, 320 / ms);
      if (w) an(w, [{ transform: "translateY(0px) scale(1)" }, { transform: "translateY(10px) scale(1.035)", offset: f }, { transform: "translateY(10px) scale(1.035)", offset: 1 - f }, { transform: "translateY(0px) scale(1)" }], { duration: ms + 300, easing: "ease-in-out", fill: "none" });
      say(k, t, ms);
    };
    let ask = Math.floor(Math.random() * ASK.length);
    const loop = () => {
      const d = DEC[LD.n++ % DEC.length];
      swap(leadCard(r, d));
      const a = (ask++) % ASK.length, b = (ask++) % ASK.length, sp = [0, 2, 1];
      at(1400, () => { mood(sp[0], "neutral"); talk(sp[0], ASK[a]); });
      at(4400, () => { mood(sp[1], "worried"); talk(sp[1], ASK[b]); });
      // pick the option that best fits the scorecard as it stands, like the computer players do
      const pick = (() => { let best = 0, bv = -99; d[1].forEach((o, i) => { const [t, dl, rk] = o[1], s = t * (LD.sc[0] <= 4 ? 2 : 1) + dl * (LD.sc[1] <= 4 ? 2 : 1) - rk * (LD.sc[2] >= 6 ? 2 : 1) + Math.random() * 1.5; if (s > bv) { bv = s; best = i; } }); return best; })();
      at(7400, () => { swap(leadCard(r, d, pick)); mood(1, "smug"); talk(1, "Let's go with " + "ABC"[pick] + ".", 2000); });
      at(9600, () => {
        const v = d[1][pick][1], before = LD.sc.slice();
        LD.sc = LD.sc.map((x, i) => Math.max(0, Math.min(10, x + v[i])));
        swap(leadScore(r, before));
        at(700, () => { inn.innerHTML = leadScore(r, LD.sc, v.findIndex(x => x)); });
        const good = v[0] + v[1] - v[2];
        at(1300, () => {
          const line = v[2] >= 2 ? "That's risk we're carrying." : v[0] >= 2 ? "People will trust that." : v[0] <= -2 ? "That'll cost us trust." : v[1] >= 2 ? "Keeps us on track." : v[2] <= -2 ? "Risk's down. Worth it." : good > 0 ? "Fair trade-off." : "We'll feel that.";
          [0, 1, 2].forEach(k => mood(k, good > 0 ? "happy" : good < 0 ? "worried" : "neutral"));
          talk(2, line, 2400);
        });
        if (wb) at(2200, () => {                             // the action goes up on the whiteboard
          const bx = +wb.dataset.x, by = +wb.dataset.y, bw = +wb.dataset.w, bh = +wb.dataset.h, i = LD.notes++ % 5;
          if (i === 0) wb.innerHTML = "";
          const c = ["#FFD84D", "#C5EF6B", "#F59FB0", "#9CC8F0", "#FFD84D"][i], x = bx + 10 + i * 30, y = by + bh * .74;
          const n = document.createElementNS("http://www.w3.org/2000/svg", "g");
          n.innerHTML = `<rect x="${x}" y="${y}" width="24" height="24" rx="2" fill="${c}" stroke="#2B2F3A" stroke-width="2" transform="rotate(${[-5, 4, -3, 6, -2][i]} ${x + 12} ${y + 12})"/><path d="M${x + 5} ${y + 9} h13 M${x + 5} ${y + 15} h9" stroke="#2B2F3A" stroke-width="2"/>`;
          wb.appendChild(n); n.style.transformBox = "fill-box"; n.style.transformOrigin = "50% 50%";
          an(n, [{ opacity: 0, transform: "scale(1.8)" }, { opacity: 1, transform: "scale(1)" }], { duration: 260, fill: "none" });
        });
        LD.sc = LD.sc.map((x, i) => x + (x > 7 ? -1 : x < 3 ? 1 : 0));   // things settle back a bit between decisions
        at(5200, () => [0, 1, 2].forEach(k => mood(k, "happy")));
      });
      at(15500, loop);
    };
    at(800, loop);
  }

  /* ---------- wiring: run the room that's showing, stop the rest ---------- */
  function start(id) {
    stop(); if (!live() || rm() || typeof HOME === "undefined" || !HOME.on) return;
    L.scene = id;
    [".m3-bubs", ".m3-fly", ".m3-lane"].forEach(q => { const e = $s(q); if (e) e.innerHTML = ""; });
    (CAST[id] || []).forEach((look, k) => { if (!who(k)) return; LOOKS[k] = look; place(k, SPOTS[k]); mood(k, "happy"); const w = who(k).querySelector(".m3-walk"); if (w) w.classList.remove("walking"); });
    if (id === "ci") ciStart(); else if (id === "hs") hsStart(); else if (id === "lead") leadStart();
  }
  if (typeof setScene === "function") {
    const _set = window.setScene;
    window.setScene = function (id) { const r = _set.apply(this, arguments); try { start(id); } catch (e) { stop(); } return r; };
  }
  if (typeof hideHome === "function") {
    const _hide = window.hideHome;
    window.hideHome = function () { stop(); return _hide.apply(this, arguments); };
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(); else if (typeof HOME !== "undefined" && HOME.on && HOME.scene) start(HOME.scene);
  });
  window.MENU_LIVE = { start, stop, L };
})();
try { if (typeof HOME !== "undefined" && HOME.on && window.MENU3D) showHome(HOME.mode || "menu"); } catch (e) {}
