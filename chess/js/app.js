/* Chess Coach: screens, lessons, play and practice. */
(function () {
  "use strict";
  const { Position, sqName, sqIdx, typeOf, colorOf, NAME, VALUE, LEVELS } = Chess;
  const { UNITS, LESSONS } = Course;
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const view = $("#view");
  const IN_APP = !!window.AndroidApp;

  /* ---------- saved progress ---------- */
  const KEY = "chess-coach-v1";
  const owned0 = () => JSON.parse(JSON.stringify(Shop.FREE));
  const fresh = () => ({ v: 1, done: {}, settings: { sound: true, coords: true, theme: "wood", pieces: "classic", fx: "none" }, helpers: { dots: true, lines: true, warn: true, threats: true, mate: true },
    level: 1, color: "w", game: null, stats: {}, practice: { mate: [], win: [], mate2: [], sq: {} },
    history: [], rating: { r: 400, hist: [] }, goals: [],
    // v0.3: coins and the shop, your club, awards, the daily challenge, your mistakes, the league and the cup
    coins: 0, earned: 0, coinLog: [], owned: owned0(), club: Shop.CLUB(), counts: Rewards.COUNTS(), awards: {}, daily: null, streak: { n: 0, best: 0, last: "" },
    mist: [], lg: null, cup: null, cups: {}, match: null });
  const S = (() => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d && d.v === 1) {
        const f = fresh(), o = f.owned;
        Object.keys(d.owned || {}).forEach(k => { o[k] = [...new Set((o[k] || []).concat(d.owned[k]))]; });
        return Object.assign(f, d, { settings: Object.assign(f.settings, d.settings), helpers: Object.assign(f.helpers, d.helpers), practice: Object.assign(f.practice, d.practice),
          owned: o, club: Object.assign(f.club, d.club), counts: Object.assign(f.counts, d.counts) });
      }
    } catch (e) {}
    return fresh();
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  /* the board style and piece set you've picked, as colours on the page */
  function applyLook() {
    const b = Shop.BOARDS.find(x => x.id === S.settings.theme) || Shop.BOARDS[0], P = Shop.PIECES.find(x => x.id === S.settings.pieces) || Shop.PIECES[0], st = document.body.style;
    document.body.dataset.theme = b.id; document.body.dataset.pieces = P.id;
    st.setProperty("--sq-l", b.l); st.setProperty("--sq-d", b.d); st.setProperty("--sq-lab-l", b.d); st.setProperty("--sq-lab-d", b.l);
    const detail = { classic: "#E9E1D0", pixel: "#E9E1D0", redblue: "#F7D9D5", chalk: "#FFFFFF", glass: "#DDE6F5", neon: "#FF5ADC", metal: "#5E4310" }[P.id] || "#E9E1D0";
    st.setProperty("--pw-f", P.wf); st.setProperty("--pw-l", P.wl); st.setProperty("--pb-f", P.bf); st.setProperty("--pb-l", P.bl); st.setProperty("--pb-d", detail);
    Pieces.style = P.id === "pixel" ? "pixel" : "";
  }
  applyLook();

  /* ---------- sound: little wooden clicks, made on the fly ---------- */
  const Sound = (() => {
    let ctx = null;
    const tone = (f, d, type, vol, when) => {
      if (!S.settings.sound) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume();
        const t = ctx.currentTime + (when || 0), o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || "triangle"; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(vol || 0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02);
      } catch (e) {}
    };
    return {
      move: () => { tone(320, 0.07, "triangle", 0.22); tone(180, 0.05, "sine", 0.12, 0.01); },
      capture: () => { tone(240, 0.08, "square", 0.08); tone(150, 0.12, "triangle", 0.22, 0.03); },
      check: () => { tone(520, 0.09, "triangle", 0.16); tone(390, 0.12, "triangle", 0.14, 0.08); },
      good: () => { tone(660, 0.1, "sine", 0.16); tone(880, 0.16, "sine", 0.14, 0.09); },
      bad: () => { tone(200, 0.16, "sawtooth", 0.06); },
      win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, "sine", 0.14, i * 0.11)); }
    };
  })();
  const moveSound = (pos, m) => { if (pos.inCheck()) Sound.check(); else if (m.captured) Sound.capture(); else Sound.move(); };

  /* ---------- small bits of UI ---------- */
  const ICON = {
    learn: `<svg viewBox="0 0 24 24"><path d="M3.5 5.5h6a2.5 2.5 0 0 1 2.5 2.5v11a2 2 0 0 0-2-2H3.5z"/><path d="M20.5 5.5h-6A2.5 2.5 0 0 0 12 8v11a2 2 0 0 1 2-2h6.5z"/></svg>`,
    play: `<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 12h17M12 3.5v17"/><path d="M3.5 7.75h4.25V3.5M12 12h4.25v4.25H12M16.25 3.5v4.25h4.25M7.75 20.5v-4.25H3.5"/></svg>`,
    practice: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9" fill="currentColor"/></svg>`,
    pieces: `<svg viewBox="0 0 24 24"><circle cx="12" cy="6.2" r="2.7"/><path d="M9.4 10.3h5.2M10.2 10.3c0 3.4-1.3 5.9-3.4 8.2h10.4c-2.1-2.3-3.4-4.8-3.4-8.2M6 20.5h12"/></svg>`,
    gear: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3 5.5 5.5"/></svg>`,
    x: `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    back: `<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>`,
    you: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4.8 20.2c.9-3.9 3.7-6 7.2-6s6.3 2.1 7.2 6"/></svg>`,
    league: `<svg viewBox="0 0 24 24"><path d="M7.5 3.5h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.5H4.5a3 3 0 0 0 3 4M16.5 5.5h3a3 3 0 0 1-3 4M12 13v3.5M8.5 20.5h7M9.5 20.5c0-2 1-4 2.5-4s2.5 2 2.5 4"/></svg>`
  };
  const STAR = on => `<svg viewBox="0 0 24 24" class="${on ? "on" : ""}"><path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z"/></svg>`;
  const stars = (n, max) => `<span class="stars" aria-label="${n} of ${max || 3} stars">${[0, 1, 2].slice(0, max || 3).map(i => STAR(i < n)).join("")}</span>`;
  const coachHTML = id => `<div class="coach"><div class="av" aria-hidden="true">${Pieces.svg("n")}</div><div class="say" id="${id || "say"}" aria-live="polite"></div></div>`;
  function say(html, fb, cls) {
    const el = $("#say");
    if (!el) return;
    el.innerHTML = html + (fb ? `<span class="fb ${cls || ""}">${fb}</span>` : "");
    el.classList.remove("pulse"); void el.offsetWidth; el.classList.add("pulse");
  }
  const focusMode = on => document.body.classList.toggle("focus", !!on);
  const pieceWord = p => `${colorOf(p) === "w" ? "white" : "black"} ${NAME[typeOf(p)]}`;
  const unique = a => [...new Set(a)];
  const later = (ms, fn) => { const t = setTimeout(fn, ms); onLeave(() => clearTimeout(t)); return t; };

  /* ---------- coins, and little pop-ups for what you've earned ---------- */
  const COIN = `<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#D9AE4A" stroke="#7A5A16" stroke-width="1.6"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#7A5A16" stroke-width="1.2" opacity=".55"/><path d="M12 7.6v8.8M9.6 9.6h3.6a1.6 1.6 0 0 1 0 3.2h-2.4a1.6 1.6 0 0 0 0 3.2h3.6" fill="none" stroke="#7A5A16" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const coinPill = () => `<a class="coins" href="#/shop" aria-label="${S.coins} coins. Open the shop">${COIN}<b>${S.coins}</b></a>`;
  function toast(html, cls) {
    let box = $(".toasts");
    if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    const t = document.createElement("div");
    t.className = "toast " + (cls || ""); t.innerHTML = html;
    box.appendChild(t);
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 400); }, 3200);
  }
  function earn(n, why, quiet) {
    if (!n) return;
    S.coins += n; if (n > 0) S.earned += n;
    S.coinLog.push({ at: Date.now(), n, why }); while (S.coinLog.length > 40) S.coinLog.shift();
    save();
    document.querySelectorAll(".coins b").forEach(el => { el.textContent = S.coins; });
    if (!quiet) toast(`${COIN}<span><b>${n > 0 ? "+" : ""}${n}</b> ${esc(why)}</span>`, "coin-t");
  }
  /* something happened (a game, a puzzle, a lesson...): the daily challenge and any awards it unlocks */
  function happened(e, extra) {
    const d = Rewards.dailyEvent(S, e);
    if (d && d.done) {
      earn(d.coins, "Daily challenge done");
      if (d.bonus) earn(d.bonus, `${d.streak} days running`);
      toast(`<span class="fl">${FLAME}</span><span><b>Daily challenge done.</b> Streak: ${d.streak} day${d.streak > 1 ? "s" : ""}.</span>`);
    }
    awards(extra);
    save();
  }
  function awards(extra) {
    // the coins go in straight away; the pop-ups follow one after another (or as one, if there's a pile of them)
    const got = Rewards.checkAwards(S, extra || { courseDone: LESSONS.every(l => S.done[l.id]) });
    got.forEach(a => earn(a.coins, a.name, true));
    if (got.length > 2) setTimeout(() => toast(`<span class="aw">${MEDAL}</span><span><b>${got.length} awards:</b> ${got.map(a => esc(a.name)).join(", ")}. <span class="aw-c">${COIN}+${got.reduce((n, a) => n + a.coins, 0)}</span></span>`, "award-t"), 400);
    else got.forEach((a, i) => setTimeout(() => toast(`<span class="aw">${MEDAL}</span><span><b>${esc(a.name)}</b> ${esc(a.desc)} <span class="aw-c">${COIN}+${a.coins}</span></span>`, "award-t"), 400 + i * 900));
  }
  const FLAME = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.6 3.4 4.8 5.6 4.8 10.6A4.8 4.8 0 0 1 12 18a4.8 4.8 0 0 1-4.8-4.9c0-2.4 1.2-3.6 2.2-4.8.2 1.6.9 2.6 1.9 3.1 0-3.4-.7-5.8.7-8.9z" fill="#F08A4A" stroke="#8A3A12" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
  const MEDAL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2.5h4l1.8 5.5H8.8zM17 2.5h-4l-1.8 5.5h4z" fill="#5A96D4" stroke="#1E3A5E" stroke-width="1"/><circle cx="12" cy="14.5" r="6.5" fill="#D9AE4A" stroke="#7A5A16" stroke-width="1.4"/><path d="M12 10.8l1.2 2.4 2.6.3-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.3z" fill="#FFF3C4"/></svg>`;

  function sheet(title, body, buttons) {
    return new Promise(res => {
      const el = document.createElement("div");
      el.className = "sheet";
      el.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(title)}"><h2>${esc(title)}</h2><p>${body}</p><div class="row">${buttons.map((b, i) => `<button class="btn ${b.ghost ? "ghost" : ""}" data-i="${i}">${esc(b.label)}</button>`).join("")}</div></div>`;
      document.body.appendChild(el);
      const close = v => { el.remove(); sheet.open = null; res(v); };
      sheet.open = () => close(null);
      el.addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (b) close(buttons[+b.dataset.i].value); else if (e.target === el) close(null); });
      setTimeout(() => { const b = el.querySelector(".btn:not(.ghost)") || el.querySelector(".btn"); if (b) b.focus(); }, 30);
    });
  }

  function pickPromo(wrap, color) {
    return new Promise(res => {
      const o = document.createElement("div");
      o.className = "promo";
      o.innerHTML = `<div>${"qrbn".split("").map(t => `<button data-p="${t}" aria-label="${NAME[t]}">${Pieces.svg(color === "w" ? t.toUpperCase() : t)}</button>`).join("")}</div>`;
      wrap.appendChild(o);
      o.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; o.remove(); res(b.dataset.p); });
    });
  }

  /* the animation pairs for a move (castling moves the rook too) */
  function animFor(m) {
    const a = [[m.from, m.to]];
    if (m.castle) { const r = m.from & 56; a.push(m.castle === "K" ? [r + 7, r + 5] : [r, r + 3]); }
    return a;
  }
  const checkSq = pos => (pos.kingSq(pos.turn) >= 0 && pos.inCheck()) ? pos.kingSq(pos.turn) : null;

  /* ---------- the computer, thinking in the background ---------- */
  // two workers: "play" picks moves and counts mates during a game, "review" grades finished games without holding play up
  const Work = (() => {
    const pools = {};
    const posOf = d => { const p = new Position(d.fen); if (d.keys) p.keys = d.keys.slice(); return p; };
    function local(d) {
      if (d.op === "move") { const m = Chess.computerMove(posOf(d), d.level); return { from: m.from, to: m.to, promo: m.promo || null }; }
      if (d.op === "mate") { const p = posOf(d); return { me: Chess.findMate(p, d.maxN, d.budget), them: Chess.mateThreat(p, d.maxN, d.budget) }; }
      if (d.op === "analyse") return { result: Chess.analyseGame(d.start, d.moves, d.me, null, 2) };
    }
    function pool(name) {
      if (pools[name]) return pools[name];
      const o = pools[name] = { w: null, n: 0, waiting: {} };
      try {
        o.w = new Worker("js/ai-worker.js");
        o.w.onmessage = e => {
          const x = o.waiting[e.data.id];
          if (!x) return;
          if (e.data.progress !== undefined) { if (x.onProgress) x.onProgress(e.data.progress); return; }
          delete o.waiting[e.data.id]; x.res(e.data);
        };
        o.w.onerror = () => { o.w = null; Object.keys(o.waiting).forEach(k => { const x = o.waiting[k]; delete o.waiting[k]; x.res(local(x.msg)); }); };
      } catch (e) { o.w = null; }
      return o;
    }
    function run(name, msg, onProgress) {
      return new Promise(res => {
        const o = pool(name);
        if (o.w) { const id = ++o.n; o.waiting[id] = { res, msg, onProgress }; o.w.postMessage(Object.assign({ id }, msg)); }
        else setTimeout(() => res(local(msg)), 30);
      });
    }
    return { run };
  })();
  const AI = {
    move(pos, level) {
      const t0 = Date.now();
      return Work.run("play", { op: "move", fen: pos.fen(), keys: pos.keys, level }).then(d => new Promise(res => setTimeout(() =>
        res(pos.moves().find(m => m.from === d.from && m.to === d.to && (!m.promo || m.promo === d.promo)) || pos.moves()[0]), Math.max(0, 500 - (Date.now() - t0)))));
    }
  };

  /* a line of moves (from the solver) as notation, played out from a position */
  function lineSan(pos, line, theirTurn) {
    const p = new Position(pos.fen());
    if (theirTurn) { p.turn = Chess.other(p.turn); p.ep = -1; }
    const out = [];
    for (const x of line || []) {
      const m = p.moves().find(y => y.from === x.from && y.to === x.to && (y.promo || null) === (x.promo || null));
      if (!m) break;
      out.push(p.san(m)); p.make(m, true);
    }
    return out;
  }

  /* one of your moves in a "force mate in n" puzzle: n left to go. Checks it still forces mate, then plays their best defence */
  async function mateStep(pos, m, left, dragged, h) {
    const bd = h.board;
    if (left <= 1) {
      pos.make(m); moveSound(pos, m);
      bd.position(pos.board, dragged ? null : animFor(m)); bd.marks({ last: [m.from, m.to], check: checkSq(pos) });
      if (pos.isCheckmate()) return h.solved();
      h.wrong(); h.setBusy(true);
      h.say(pos.isStalemate() ? "That's stalemate, a draw. Try again." : pos.inCheck() ? "Check, but not mate: they can get out. Try again." : "That's not checkmate. Try again.", "bad");
      await wait(1300); pos.undo(); bd.position(pos.board, [[m.to, m.from]]); bd.marks({ check: checkSq(pos) }); h.setBusy(false);
      return;
    }
    pos.make(m); moveSound(pos, m);
    bd.position(pos.board, dragged ? null : animFor(m)); bd.marks({ last: [m.from, m.to], check: checkSq(pos) });
    if (pos.isCheckmate()) return h.solved();
    h.setBusy(true);
    const d = Chess.defendMate(pos, left - 1, 2500);
    if (!d.ok) {
      h.wrong();
      const esc2 = d.refute && pos.moves().find(x => x.from === d.refute.from && x.to === d.refute.to);
      if (esc2) bd.marks({ last: [m.from, m.to], arrows: [[esc2.from, esc2.to, "bad"]], check: checkSq(pos) });
      h.say(esc2 ? `That doesn't force it: they escape with ${esc(pos.san(esc2))}. Try again.` : "That doesn't force mate. Try again.", "bad");
      await wait(2200); pos.undo(); bd.position(pos.board, [[m.to, m.from]]); bd.marks({ check: checkSq(pos) }); h.setBusy(false);
      return;
    }
    h.good();
    h.say(`Good. They reply…`, "good");
    await wait(700);
    const r = pos.moves().find(x => x.from === d.reply.from && x.to === d.reply.to && (x.promo || null) === (d.reply.promo || null)) || pos.moves()[0];
    const text = Chess.describe(pos, r);
    pos.make(r); moveSound(pos, r);
    bd.position(pos.board, animFor(r)); bd.marks({ last: [r.from, r.to], check: checkSq(pos) });
    h.setBusy(false);
    h.say(`They played ${esc(text.charAt(0).toLowerCase() + text.slice(1))}. Now finish it${left - 1 > 1 ? ` (mate in ${left - 1})` : ""}.`, "good");
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- your games: saving, rating, reviewing ---------- */
  const OPP_R = { 1: 350, 2: 650, 3: 950, 4: 1250 };   // the computer's levels on this app's own rating scale
  const RANKS = [[0, "Pawn", "P"], [500, "Knight", "N"], [800, "Bishop", "B"], [1100, "Rook", "R"], [1400, "Queen", "Q"], [1700, "King", "K"]];
  const rankOf = r => { let k = 0; RANKS.forEach((x, i) => { if (r >= x[0]) k = i; }); return k; };

  const oppName = h => h.oppName || (LEVELS[h.level - 1] || LEVELS[0]).name;
  /* ---------- career: every game you've finished, kept as running totals (the game list itself only keeps the last 60) ---------- */
  const OLD_NAMES = ["Pip Harlow", "Dot Ferris", "Kev Malone", "Ollie Brandt", "Sunita Rao", "Gaz Pennington", "Ffion Lloyd", "Tilly Okafor", "Ray Dunmore", "Maud Fenwick", "Callum Reid", "Priya Shah", "Big Dave Ashworth", "Lena Kowalski", "Marcus Bell", "Hattie Quinn", "Tomasz Nowak", "Grace Adeyemi", "Felix Durand", "Rex Holloway", "Yasmin Haddad", "Stan Whitlock", "Mei Lin", "Ronan Byrne", "Isla Mackenzie", "Dev Patel", "Bridget O'Hara", "Anton Petrov", "Kezia Morgan", "Vera Lindqvist", "Jonah Achebe", "Saoirse Kelly", "Hugo Vance", "Amara Nwosu", "Elliot Frost", "Nadia Karim", "Sebastian Crane", "Ingrid Solberg", "Edwin Marsh"];
  const blankCareer = () => ({ g: 0, w: 0, d: 0, l: 0, col: { w: { w: 0, d: 0, l: 0 }, b: { w: 0, d: 0, l: 0 } }, comp: { friendly: { w: 0, d: 0, l: 0 }, league: { w: 0, d: 0, l: 0 }, cup: { w: 0, d: 0, l: 0 } },
    opp: {}, peak: 400, run: 0, bestRun: 0, mates: 0, bestWin: null, quick: null, long: null, coins: null, first: null });
  function careerAdd(C, h) {
    const x = h.result, nm = oppName(h), n = Math.ceil(h.moves.length / 2), when = h.at;
    C.g++; C[x]++; C.col[h.color === "b" ? "b" : "w"][x]++; (C.comp[h.comp] || C.comp.friendly)[x]++;
    const o = C.opp[nm] = C.opp[nm] || { g: 0, w: 0, d: 0, l: 0 }; o.g++; o[x]++; o.r = h.oppR;
    C.peak = Math.max(C.peak, h.r || 0, h.prevR || 0);
    C.run = x === "w" ? C.run + 1 : 0; C.bestRun = Math.max(C.bestRun, C.run);
    C.first = C.first || when;
    if (x === "w") {
      if (h.reason === "checkmate") { C.mates++; if (!C.quick || n < C.quick.n) C.quick = { n, name: nm, at: when }; }
      const gap = (h.oppR || 0) - (h.prevR || 0);
      if (!C.bestWin || gap > C.bestWin.gap) C.bestWin = { gap, name: nm, r: h.oppR, myR: h.prevR, at: when };
    }
    if (!C.long || n > C.long.n) C.long = { n, name: nm, res: x, at: when };
    if (h.coins && (!C.coins || h.coins > C.coins.n)) C.coins = { n: h.coins, name: nm, at: when };
  }
  function career() {
    if (!S.career) {
      S.history.forEach(h => { const k = OLD_NAMES.indexOf(h.oppName); if (k >= 0) h.oppName = League.PLAYERS[k][1]; });   // games from before the names changed
      S.career = blankCareer(); S.history.forEach(h => careerAdd(S.career, h)); save();
    }
    return S.career;
  }

  function recordGame(G, result, reason, moves) {
    const id = Date.now().toString(36);
    const prevR = S.rating.r, oppR = G.oppR || OPP_R[G.level], score = result === "w" ? 1 : result === "d" ? 0.5 : 0;
    const K = S.history.length < 10 ? 48 : 32;
    const expect = 1 / (1 + Math.pow(10, (oppR - prevR) / 400));
    const r = Math.max(100, Math.round(prevR + K * (score - expect)));
    S.rating.r = r; S.rating.hist.push({ id, r });
    S.history.push({ id, at: new Date().toISOString(), level: G.level || 0, color: G.color, result, reason, start: G.start, moves: moves.slice(), prevR, r,
      oppName: G.comp ? League.INFO[G.opp].name : null, oppR, comp: G.comp || "friendly" });
    { const C = career(); S.careerUndo = { id, snap: JSON.stringify(C) }; careerAdd(C, S.history[S.history.length - 1]); }
    while (S.history.length > 60) S.history.shift();
    while (S.rating.hist.length > 200) S.rating.hist.shift();
    save(); analyse(id);
    return id;
  }
  function unrecord(id) {
    const i = S.history.findIndex(h => h.id === id);
    if (i < 0) return;
    S.rating.r = S.history[i].prevR;
    if (S.careerUndo && S.careerUndo.id === id) { S.career = JSON.parse(S.careerUndo.snap); S.careerUndo = null; }
    S.history.splice(i, 1);
    S.rating.hist = S.rating.hist.filter(x => x.id !== id);
    save();
  }

  // reviews run one at a time in the background, and the answer is kept with the game
  const Review = { running: null, queue: [], progress: 0, watch: null };
  function analyse(id) {
    const g = S.history.find(h => h.id === id);
    if (!g || g.an || Review.running === id || Review.queue.includes(id)) return;
    if (Review.running) { Review.queue.push(id); return; }
    Review.running = id; Review.progress = 0;
    Work.run("review", { op: "analyse", start: g.start, moves: g.moves, me: g.color }, p => { Review.progress = p; if (Review.watch) Review.watch(id, p); })
      .then(d => {
        const a = d.result;
        g.an = { evals: a.evals, accuracy: a.accuracy, met: a.met, notes: a.notes.map(n => ({ ply: n.ply, san: n.san, uci: n.uci, bestSan: n.bestSan, bestUci: n.bestUci, acc: n.acc, cls: n.cls, tags: n.tags, eval: n.eval })) };
        // the slips in it come back as puzzles, and a sharp game earns an award
        Rewards.addMistakes(S, Rewards.mistakesFrom(g, oppName(g)));
        if (a.accuracy >= 90 && g.moves.length >= 30) { S.counts.acc90++; awards(); }
        save();
        Review.running = null;
        if (Review.watch) Review.watch(id, 1, true);
        const next = Review.queue.shift();
        if (next) analyse(next);
      });
  }

  const GOALS = [
    { k: "castle", name: "Castle in every game", test: a => a.met.castledAt > 0 && a.met.castledAt <= 15 },
    { k: "nohang", name: "Don't hang a piece", test: a => a.met.hangs === 0 },
    { k: "free", name: "Take every free piece", test: a => a.met.freeTaken >= a.met.freeOpp },
    { k: "mates", name: "Never miss a checkmate", test: a => a.met.mateTaken >= a.met.mateOpp },
    { k: "develop", name: "Knights and bishops out by move 10", test: a => a.met.minorsOut10 >= 4 },
    { k: "acc", name: "Accuracy of 70% or more", test: a => a.accuracy >= 70 }
  ];

  const FIX = {
    accuracy: { text: "Your moves are often a long way from the best one. Slow down: before you move, look at every check, every capture and every threat, for both sides.", links: [["#/puzzle/win", "Practice: Win material"], ["#/puzzle/mate", "Practice: Checkmate in one"]] },
    safety: { text: "You're leaving pieces where they can be taken for free. Before every move, ask: after this, what can they take? Keep 'Warn me before a blunder' on while the habit sets in.", links: [["#/lesson/hanging", "Lesson: Don't leave pieces hanging"], ["#/lesson/trade", "Lesson: Safe and unsafe captures"]] },
    spotting: { text: "Free pieces are slipping past you. At the start of every move, scan their pieces: is anything unguarded, or guarded by less than it's worth?", links: [["#/puzzle/win", "Practice: Win material"], ["#/lesson/trade", "Lesson: Safe and unsafe captures"]] },
    finishing: { text: "You've had checkmates on the board and not played them. Look for checks first, every move. Mate watch will tell you when one's there.", links: [["#/puzzle/mate", "Practice: Checkmate in one"], ["#/puzzle/mate2", "Practice: Checkmate in two"]] },
    defence: { text: "When they attack something, you're often not dealing with it. Look at what their last move attacks before you do anything else: move it, guard it, or swap it off.", links: [["#/lesson/check", "Lesson: Check"], ["#/lesson/hanging", "Lesson: Don't leave pieces hanging"]] },
    opening: { text: "Your starts could be stronger. Get a pawn in the centre, bring out knights and bishops, castle, and leave the queen at home for the first few moves.", links: [["#/lesson/opening", "Lesson: A good start"], ["#/lesson/castling", "Lesson: Castling"]] }
  };

  function skills() {
    const an = S.history.filter(h => h.an).slice(-10);
    const games = an.length;
    const sum = k => an.reduce((t, h) => t + (h.an.met[k] || 0), 0);
    const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
    const clamp = v => Math.max(0, Math.min(100, v));
    return { games, list: [
      { k: "accuracy", name: "Accuracy", v: games ? avg(an.map(h => h.an.accuracy)) : null, about: "How close your moves were to the best ones." },
      { k: "safety", name: "Keeping pieces safe", v: games ? Math.round(100 * Math.exp(-0.6 * sum("hangs") / games)) : null, about: "Fewer pieces left hanging scores higher." },
      { k: "spotting", name: "Spotting free pieces", v: sum("freeOpp") >= 2 ? Math.round(100 * sum("freeTaken") / sum("freeOpp")) : null, about: "How often you took a piece that was there for the taking." },
      { k: "finishing", name: "Finishing", v: sum("mateOpp") >= 1 ? Math.round(100 * sum("mateTaken") / sum("mateOpp")) : null, about: "How often you played a checkmate when one was on." },
      { k: "defence", name: "Defending", v: sum("threats") >= 2 ? Math.round(100 * sum("handled") / sum("threats")) : null, about: "When something of yours was attacked, how often you dealt with it." },
      { k: "opening", name: "Openings", v: games ? avg(an.map(h => clamp((h.an.met.castledAt && h.an.met.castledAt <= 12 ? 40 : 0) + h.an.met.minorsOut10 * 15 - h.an.met.earlyQueen * 20))) : null, about: "Castling early, getting knights and bishops out, and keeping the queen back." }
    ] };
  }

  /* ---------- charts ---------- */
  const C_AHEAD = "#C0952E", C_BEHIND = "#5A96D4", C_BLUNDER = "#E8607A", C_MISTAKE = "#C98612", SURF = "#1C4232";
  // who was ahead, move by move: above the line you were, below it they were
  function evalChart(host, evals, notes, current, onPick) {
    const W = 340, H = 156, L = 28, R = 8, T = 22, B = 18, n = evals.length;
    const x = i => L + (n <= 1 ? 0 : i * (W - L - R) / (n - 1));
    const y = v => T + (H - T - B) / 2 * (1 - Math.max(-800, Math.min(800, v)) / 800);
    const y0 = y(0);
    const line = evals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    const area = `${line} L${x(n - 1).toFixed(1)} ${y0} L${x(0).toFixed(1)} ${y0} Z`;
    const id = "c" + Math.random().toString(36).slice(2, 7);
    const marks = notes.map(nt => {
      const i = nt.ply + 1, cx = x(i), cy = y(evals[i] || 0);
      if (nt.tags.includes("missed-mate")) return `<path d="M${cx} ${cy - 6} L${cx + 6} ${cy} L${cx} ${cy + 6} L${cx - 6} ${cy} Z" fill="#F3EEE3" stroke="${SURF}" stroke-width="2"/>`;
      if (nt.cls === "blunder") return `<circle cx="${cx}" cy="${cy}" r="5" fill="${C_BLUNDER}" stroke="${SURF}" stroke-width="2"/>`;
      if (nt.cls === "mistake") return `<rect x="${cx - 4.5}" y="${cy - 4.5}" width="9" height="9" rx="1" fill="${C_MISTAKE}" stroke="${SURF}" stroke-width="2"/>`;
      return "";
    }).join("");
    const moves = Math.ceil((n - 1) / 2);
    host.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Who was ahead through the game">
      <defs><clipPath id="${id}a"><rect x="0" y="0" width="${W}" height="${y0}"/></clipPath><clipPath id="${id}b"><rect x="0" y="${y0}" width="${W}" height="${H - y0}"/></clipPath></defs>
      <line class="grid" x1="${L}" x2="${W - R}" y1="${y(400)}" y2="${y(400)}"/><line class="grid" x1="${L}" x2="${W - R}" y1="${y(-400)}" y2="${y(-400)}"/>
      <line class="zero" x1="${L}" x2="${W - R}" y1="${y0}" y2="${y0}"/>
      <text class="ax" x="${L - 6}" y="${y(400) + 3}" text-anchor="end">+4</text><text class="ax" x="${L - 6}" y="${y0 + 3}" text-anchor="end">0</text><text class="ax" x="${L - 6}" y="${y(-400) + 3}" text-anchor="end">−4</text>
      <text class="ax" x="${L}" y="${H - 4}">Start</text><text class="ax" x="${W - R}" y="${H - 4}" text-anchor="end">Move ${moves}</text>
      <path d="${area}" fill="${C_AHEAD}" fill-opacity=".16" clip-path="url(#${id}a)"/><path d="${area}" fill="${C_BEHIND}" fill-opacity=".16" clip-path="url(#${id}b)"/>
      <path d="${line}" fill="none" stroke="#F3EEE3" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      ${marks}
      <line class="cross" x1="${x(current)}" x2="${x(current)}" y1="${T - 4}" y2="${H - B}"/>
      <circle cx="${x(current)}" cy="${y(evals[current] || 0)}" r="5" fill="#F3EEE3" stroke="${SURF}" stroke-width="2"/>
      <text class="readout" x="${L}" y="12">${current === 0 ? "Start" : "Move " + Math.ceil(current / 2)}: ${esc(evalWords(evals[current] || 0, true))}</text>
      <rect x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent" class="hit"/></svg>`;
    const svg = host.querySelector("svg");
    const pick = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W; onPick(Math.max(0, Math.min(n - 1, Math.round((px - L) / (W - L - R) * (n - 1))))); };
    svg.addEventListener("pointerdown", e => { svg.setPointerCapture(e.pointerId); pick(e); });
    svg.addEventListener("pointermove", e => { if (e.buttons) pick(e); });
  }

  function ratingChart(host, hist) {
    const W = 340, H = 150, L = 34, R = 34, T = 16, B = 18, n = hist.length;
    const vals = hist.map(h => h.r);
    let lo = Math.floor((Math.min(...vals) - 40) / 100) * 100, hi = Math.ceil((Math.max(...vals) + 40) / 100) * 100;
    if (hi - lo < 200) hi = lo + 200;
    const x = i => L + (n <= 1 ? 0 : i * (W - L - R) / (n - 1)), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const ticks = []; for (let v = lo; v <= hi; v += (hi - lo) / 2) ticks.push(Math.round(v));
    const line = vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    const draw = cur => {
      host.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your rating after each game">
        ${ticks.map(t => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="ax" x="${L - 6}" y="${y(t) + 3}" text-anchor="end">${t}</text>`).join("")}
        <text class="ax" x="${L}" y="${H - 4}">Game 1</text><text class="ax" x="${W - R}" y="${H - 4}" text-anchor="end">Game ${n}</text>
        <path d="${line}" fill="none" stroke="${C_AHEAD}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="${x(n - 1)}" cy="${y(vals[n - 1])}" r="4.5" fill="${C_AHEAD}" stroke="${SURF}" stroke-width="2"/>
        <text class="val" x="${x(n - 1) + 8}" y="${y(vals[n - 1]) + 4}">${vals[n - 1]}</text>
        ${cur !== null ? `<line class="cross" x1="${x(cur)}" x2="${x(cur)}" y1="${T}" y2="${H - B}"/><circle cx="${x(cur)}" cy="${y(vals[cur])}" r="4.5" fill="#F3EEE3" stroke="${SURF}" stroke-width="2"/>
          <text class="readout" x="${L}" y="11">${esc(tip(cur))}</text>` : ""}
        <rect x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent"/></svg>`;
      const svg = host.querySelector("svg");
      const pick = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W; draw(Math.max(0, Math.min(n - 1, Math.round((px - L) / (W - L - R) * (n - 1))))); };
      svg.addEventListener("pointerdown", pick); svg.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons) pick(e); });
      svg.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") draw(null); });
    };
    const tip = i => { const g = S.history.find(h => h.id === hist[i].id); return g ? `Game ${i + 1}: ${g.result === "w" ? "won" : g.result === "l" ? "lost" : "drew"} against ${oppName(g)}, rating ${hist[i].r}` : `Game ${i + 1}: rating ${hist[i].r}`; };
    draw(null);
  }

  function evalWords(cp, short) {
    if (cp >= 1500) return short ? "you have a forced mate" : "you had a forced mate";
    if (cp <= -1500) return short ? "they have a forced mate" : "they had a forced mate";
    const pts = Math.round(Math.abs(cp) / 100);
    if (Math.abs(cp) < 80) return "about level";
    return (cp > 0 ? "you're ahead" : "they're ahead") + ` by about ${pts || 1} point${pts === 1 ? "" : "s"}`;
  }

  /* ---------- routing ---------- */
  let leaving = [];
  const onLeave = fn => leaving.push(fn);
  const ROUTES = { "": home, lesson: lesson, play: playSetup, game: game, practice: practice, puzzle: puzzle, squares: squares, pieces: pieces, settings: settings, notes: notes, you: you, career: careerPage, review: review,
    league: league, match: () => game("match"), cup: cup, pens: pens, shop: shop, awards: awardsPage, mistakes: mistakes };
  const PARENT = { lesson: "", play: "", game: "play", practice: "", puzzle: "practice", squares: "practice", pieces: "", settings: "", notes: "settings", you: "", career: "you", review: "you",
    league: "", match: "league", cup: "league", pens: "league", shop: "you", awards: "you", mistakes: "practice" };
  const TAB = { "": "learn", lesson: "learn", settings: "learn", notes: "learn", play: "play", game: "play", practice: "practice", puzzle: "practice", squares: "practice", pieces: "learn", you: "you", career: "you", review: "you",
    league: "league", match: "league", cup: "league", pens: "league", shop: "you", awards: "you", mistakes: "practice" };
  let current = "";
  function route() {
    leaving.forEach(f => f()); leaving = [];
    if (sheet.open) sheet.open();
    const [name, arg] = location.hash.replace(/^#\/?/, "").split("/");
    current = ROUTES[name] ? name : "";
    focusMode(false);
    (ROUTES[current])(arg ? decodeURIComponent(arg) : undefined);
    document.querySelectorAll(".tabs a").forEach(a => a.setAttribute("aria-current", a.dataset.tab === TAB[current] ? "page" : "false"));
    window.scrollTo(0, 0);
  }
  const go = h => { if (location.hash === h) route(); else location.hash = h; };
  addEventListener("hashchange", route);
  // the Android app's Back button: close a sheet, else go up a level; false at the top so the app can close
  window.appBack = () => {
    if (sheet.open) { sheet.open(); return true; }
    if (!current) return false;
    location.replace("#/" + (PARENT[current] || ""));
    return true;
  };

  $(".tabs nav").innerHTML = [["learn", "#/", "Learn"], ["play", "#/play", "Play"], ["league", "#/league", "League"], ["practice", "#/practice", "Practice"], ["you", "#/you", "You"]]
    .map(([k, h, t]) => `<a href="${h}" data-tab="${k}">${ICON[k]}<span>${t}</span></a>`).join("");

  /* ---------- Learn: the course ---------- */
  const lessonStars = id => S.done[id] || 0;
  const nextLesson = () => LESSONS.find(l => !S.done[l.id]) || null;
  function firstBoard(l) { const s = l.steps.find(x => x.fen && boardPos(x).board.some(Boolean)); return s ? boardPos(s) : new Position(Course.START); }
  function boardPos(s) { const p = new Position(s.fen || Course.EMPTY); (s.play || []).forEach(m => p.play(m)); return p; }

  function menuGrid() {
    const C = career(), g = S.game, lg = S.lg;
    let lgTxt = "Four divisions and three cups";
    if (lg) { const d = League.myDiv(lg), row = League.table(lg, d, S.rating.r).find(r => r.id === ME); lgTxt = `${League.DIVS[d]}, ${ord(row.pos)}`; }
    const t = (cls, href, ic, title, sub) => `<a class="mt ${cls}" href="${href}"><span class="mi">${ic}</span><b>${title}</b><small>${sub}</small></a>`;
    return `<nav class="menu-grid" aria-label="Main menu">
      ${t("play", g ? "#/game" : "#/play", Pieces.svg("N"), "Play", g ? `Carry on against ${esc(LEVELS[g.level - 1].name)}` : "A game against the computer")}
      ${t("league", "#/league", ICON.league, "League", esc(lgTxt))}
      ${t("practice", "#/practice", Pieces.svg("Q"), "Practice", "Puzzles and your mistakes")}
      ${t("career", "#/career", Pieces.svg("K"), "Career", C.g ? `${S.rating.r} rating, ${C.w} win${C.w === 1 ? "" : "s"}` : "Your records and stats")}
    </nav>`;
  }
  function home() {
    const next = nextLesson();
    const done = LESSONS.filter(l => S.done[l.id]).length;
    const total = LESSONS.reduce((n, l) => n + lessonStars(l.id), 0);
    view.innerHTML = `
      <header class="top brand"><span class="logo">${Pieces.svg("N")}</span><h1>Chess Coach</h1>${coinPill()}<a class="icon-btn" href="#/settings" aria-label="Settings">${ICON.gear}</a></header>
      ${menuGrid()}
      ${dailyCard()}
      <section class="hero">
        <div class="mini"><div id="mini"></div></div>
        <div>
          <div class="k">${next ? (done ? `Lesson ${next.n} of ${LESSONS.length}` : "New to chess? Start here") : "Course complete"}</div>
          <h2>${next ? esc(next.title) : "You've done the lot"}</h2>
          <p>${next ? esc(next.blurb) : "Play the computer, try the puzzles, or go back over any lesson."}</p>
          <a class="btn" href="${next ? "#/lesson/" + next.id : "#/play"}">${next ? (done ? "Carry on" : "Start lesson 1") : "Play a game"}</a>
        </div>
      </section>
      <h2 class="section-h course-h">The course</h2>
      <div class="progress-line"><span>${done} of ${LESSONS.length} lessons done</span><span>${stars(1, 1)} ${total} of ${LESSONS.length * 3}</span></div>
      ${UNITS.map((u, i) => `<section class="unit"><h2><span class="n">${i + 1}</span>${esc(u.title)}</h2><ol class="lessons">${u.lessons.map(l => {
        const st = lessonStars(l.id), cls = st ? "done" : next && next.id === l.id ? "next" : "";
        return `<li class="${cls}"><a href="#/lesson/${l.id}"><span class="num">${st ? "✓" : l.n}</span><span><span class="t">${esc(l.title)}</span><span class="b">${esc(l.blurb)}</span></span>${st ? stars(st) : ""}</a></li>`;
      }).join("")}</ol></section>`).join("")}
      <h2 class="section-h">Look things up</h2>
      <a class="tile" href="#/pieces"><span class="ic">${Pieces.svg("Q")}</span><span><b>Pieces and rules</b><small>How each piece moves, what it's worth, and the rules on one page.</small></span><span class="meta">›</span></a>`;
    const b = new Board($("#mini"), { coords: false });
    const p = next ? firstBoard(next) : new Position(Course.START);
    b.position(p.board);
  }

  /* today's challenge, with your streak */
  function dailyCard() {
    const d = Rewards.daily(S), n = Rewards.streakNow(S);
    save();
    return `<section class="daily card ${d.done ? "done" : ""}"><div class="dl-ic" aria-label="Streak: ${n} day${n === 1 ? "" : "s"}">${FLAME}<b>${n}</b></div>
      <div><div class="k">Today's challenge</div><p>${esc(d.text)}</p><small>${d.done ? "Done. There's a new one tomorrow." : `${d.coins} coins${d.need > 1 ? `. ${d.prog} of ${d.need} so far` : ""}. Keep your streak going: every 7th day pays 100 more.`}</small></div></section>`;
  }

  /* ---------- a lesson ---------- */
  function lesson(id) {
    const L = LESSONS.find(l => l.id === id);
    if (!L) return go("#/");
    focusMode(true);
    const R = { i: 0, mistakes: 0 };
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="#/" aria-label="Close the lesson">${ICON.x}</a><h1>${esc(L.title)}<small>Lesson ${L.n} of ${LESSONS.length}</small></h1></div>
      <div class="pips">${L.steps.map(() => "<i></i>").join("")}</div>
      ${coachHTML()}
      <div class="board-wrap" id="bw"><div id="bd"></div></div>
      <div id="extra"></div>
      <div class="controls" id="ctl"></div>`;
    const wrap = $("#bw"), extra = $("#extra"), ctl = $("#ctl");
    const board = new Board($("#bd"));
    let acts = {};
    const controls = (html, handlers) => { ctl.innerHTML = html; acts = handlers || {}; };
    ctl.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && acts[b.dataset.a]) acts[b.dataset.a](); });
    const nextBtn = (label) => `<button class="btn go" data-a="next">${label || (R.i === L.steps.length - 1 ? "Finish" : "Next")}</button>`;
    const nextStep = () => { R.i++; if (R.i >= L.steps.length) finish(); else run(); };

    function baseMarks(s, pos) {
      const m = { hl: (s.hl || []).map(sqIdx), last: (s.last || []).map(sqIdx), arrows: (s.arrows || []).map(([a, b]) => [sqIdx(a), sqIdx(b)]), dots: [], caps: [], check: checkSq(pos) };
      [].concat(s.dots || []).forEach(q => {
        const from = sqIdx(q), p = new Position(pos.fen());
        p.turn = colorOf(p.board[from]);
        p.moves(from).forEach(mv => (p.board[mv.to] ? m.caps : m.dots).push(mv.to));
      });
      return m;
    }

    function run() {
      const s = L.steps[R.i];
      R.stepMist = 0;
      window.__cur = null;
      document.querySelectorAll(".pips i").forEach((el, k) => { el.className = k < R.i ? "on" : k === R.i ? "cur" : ""; });
      const hasBoard = !!s.fen;
      wrap.hidden = !hasBoard;
      view.classList.toggle("no-board", !hasBoard);
      extra.innerHTML = "";
      board.select(null);
      board.set({ flip: !!s.flip, coords: s.coords === false ? false : S.settings.coords, dots: true, movable: () => false, targets: () => [], onMove: () => {}, onIllegal: () => {}, onTap: () => {} });
      const pos = hasBoard ? boardPos(s) : null;
      if (pos) { board.position(pos.board); board.marks(baseMarks(s, pos)); }
      (STEP[s.t] || STEP.talk)(s, pos);
    }

    const mistake = () => { R.mistakes++; R.stepMist++; Sound.bad(); };

    const STEP = {
      talk(s) { say(s.say); controls(nextBtn(), { next: nextStep }); },

      tap(s, pos) {
        const targets = s.targets.map(sqIdx);
        let done = false;
        say(s.say);
        board.set({ onTap: sq => {
          if (done) return;
          if (targets.includes(sq)) {
            done = true; board.flash(sq, "good"); Sound.good();
            say(s.say, pos.board[sq] ? `Yes, that's a ${pieceWord(pos.board[sq])}.` : `Yes, that's ${sqName(sq)}.`, "good");
            later(900, nextStep);
          } else {
            mistake(); board.flash(sq, "bad");
            say(s.say, pos.board[sq] ? `That's a ${pieceWord(pos.board[sq])}. Try again.` : `That's ${sqName(sq)}. Try again.`, "bad");
          }
        } });
        controls(`<button class="btn ghost small" data-a="hint">Hint</button>`, { hint: () => board.marks(Object.assign({}, baseMarks(s, pos), { hint: targets })) });
      },

      taps(s, pos) {
        let k = 0;
        const prompt = (fb, cls) => say((k === 0 ? s.say + "<br><br>" : "") + `Tap <b>${s.items[k]}</b>. <span class="muted">(${k + 1} of ${s.items.length})</span>`, fb, cls);
        prompt();
        board.set({ onTap: sq => {
          if (k >= s.items.length) return;
          if (sqName(sq) === s.items[k]) {
            board.flash(sq, "good"); Sound.good(); k++;
            if (k >= s.items.length) { say("All found.", R.stepMist ? "" : "Not one wrong.", "good"); later(900, nextStep); } else prompt();
          } else { mistake(); board.flash(sq, "bad"); prompt(`That's ${sqName(sq)}.`, "bad"); }
        } });
        controls(`<button class="btn ghost small" data-a="hint">Hint</button>`, { hint: () => { if (k < s.items.length) board.marks(Object.assign({}, baseMarks(s, pos), { hint: [sqIdx(s.items[k])] })); } });
      },

      place(s, pos) {
        const targets = s.targets.map(sqIdx), placed = [];
        say(s.say);
        board.set({ onTap: sq => {
          if (placed.length === targets.length) return;
          if (targets.includes(sq) && !placed.includes(sq)) {
            placed.push(sq); pos.board[sq] = s.piece; board.position(pos.board); board.flash(sq, "good"); Sound.move();
            if (placed.length === targets.length) { Sound.good(); say(s.say, "That's right.", "good"); later(900, nextStep); }
          } else if (!placed.includes(sq)) { mistake(); board.flash(sq, "bad"); say(s.say, "Not there. Try again.", "bad"); }
        } });
        controls(`<button class="btn ghost small" data-a="hint">Hint</button>`, { hint: () => board.marks({ hint: targets.filter(t => !placed.includes(t)) }) });
      },

      quiz(s) {
        say(s.say);
        extra.innerHTML = `<div class="quiz">${s.options.map((o, i) => `<button data-i="${i}">${o}</button>`).join("")}</div>`;
        controls("");
        extra.querySelector(".quiz").addEventListener("click", e => {
          const b = e.target.closest("button");
          if (!b || b.disabled) return;
          const i = +b.dataset.i, right = i === s.answer;
          extra.querySelectorAll(".quiz button").forEach((x, k) => { x.disabled = true; if (k === s.answer) x.classList.add("right"); else if (k === i) x.classList.add("wrong"); });
          if (right) Sound.good(); else mistake();
          say(s.say, (right ? "Right. " : "Not quite. ") + s.why, right ? "good" : "bad");
          controls(nextBtn(), { next: nextStep });
        });
      },

      drill(s) {
        const par = Coach.drillPar(s.fen, s.stars, s.piece);
        let pos, left, moves, finished;
        const reset = () => {
          pos = Coach.drillState(s.fen); left = (s.stars || []).map(sqIdx); moves = 0; finished = false;
          board.position(pos.board); draw(); say(s.say); info();
        };
        const draw = last => board.marks({ stars: left, last: last || [] });
        const info = () => controls(`<span class="info">Moves: ${moves}. Best possible: ${par}.</span><button class="btn ghost small" data-a="reset">Start again</button>`, { reset });
        const movesFrom = sq => Coach.drillMoves(pos, s.piece).filter(m => m.from === sq);
        window.__cur = { get pos() { return pos; } };
        board.set({
          movable: sq => !finished && movesFrom(sq).length > 0,
          targets: sq => unique(movesFrom(sq).map(m => m.to)),
          onIllegal: (from, to) => { if (!finished) say(s.say, Coach.whyNot(pos, from, to), "bad"); },
          onMove: (from, to, dragged) => {
            const m = movesFrom(from).find(x => x.to === to && (!x.promo || typeOf(x.promo) === "q"));
            pos.make(m); pos.turn = "w"; pos.ep = -1; moves++;
            const star = left.indexOf(to);
            if (star >= 0) { left.splice(star, 1); Sound.good(); } else if (m.captured) Sound.capture(); else Sound.move();
            board.position(pos.board, dragged ? null : animFor(m)); draw([from, to]);
            if (!left.length && !Coach.blackLeft(pos)) {
              finished = true;
              if (moves <= par) { say(s.say, `Done in ${moves}. That's the fewest possible.`, "good"); controls(nextBtn(), { next: nextStep }); }
              else {
                if (!R.stepMist) { R.mistakes++; R.stepMist++; }
                say(s.say, `Done in ${moves}. It can be done in ${par}: have another go for full marks, or carry on.`, "good");
                controls(`<button class="btn ghost small" data-a="reset">Try again</button>${nextBtn()}`, { reset, next: nextStep });
              }
            } else { say(s.say); info(); }
          }
        });
        reset();
      },

      move(s, start) {
        let pos = boardPos(s), busy = false, done = false, hints = 0;
        window.__cur = { get pos() { return pos; } };
        const base = () => baseMarks(s, pos);
        say(s.say);
        const sols = () => Coach.solutions(pos, s.goal);
        const play = async (from, to, dragged) => {
          const cands = pos.moves(from).filter(m => m.to === to);
          let m = cands[0];
          if (cands.length > 1) { const p = await pickPromo(wrap, pos.turn); m = cands.find(x => typeOf(x.promo) === p); }
          const res = Coach.checkGoal(pos, m, s.goal);
          pos.make(m); moveSound(pos, m);
          board.position(pos.board, dragged ? null : animFor(m));
          board.marks({ last: [m.from, m.to], check: checkSq(pos) });
          if (res.ok) {
            done = true; Sound.good();
            say(s.say, s.ok || "That's it.", "good");
            controls(nextBtn(), { next: nextStep });
            return;
          }
          mistake(); busy = true;
          const arrows = [];
          if (res.back) arrows.push([res.back.from, res.back.to, "bad"]);
          if (res.move) arrows.push([res.move.from, res.move.to, "bad"]);
          if (res.by !== undefined) arrows.push([res.by, res.sq, "bad"]);
          board.marks({ last: [m.from, m.to], check: checkSq(pos), arrows });
          say(s.say, failText(res, s), "bad");
          later(arrows.length ? 2200 : 1300, () => {
            pos.undo(); busy = false;
            board.position(pos.board, [[m.to, m.from]]); board.marks(base());
          });
        };
        board.set({
          movable: sq => !busy && !done && pos.board[sq] && colorOf(pos.board[sq]) === pos.turn,
          targets: sq => unique(pos.moves(sq).map(m => m.to)),
          onMove: play,
          onIllegal: (from, to) => { if (!busy && !done) say(s.say, Coach.whyNot(pos, from, to), "bad"); }
        });
        controls(`<button class="btn ghost small" data-a="hint">Hint</button>`, { hint: () => {
          if (done || busy) return;
          const list = sols(); hints++;
          if (hints === 1) board.marks(Object.assign(base(), { hint: unique(list.map(m => m.from)) }));
          else board.marks(Object.assign(base(), { arrows: [[list[0].from, list[0].to]] }));
        } });
      },

      line(s) {
        const pos = boardPos(s), user = pos.turn;
        let k = 0, busy = false;
        window.__cur = { pos, get k() { return k; }, get busy() { return busy; } };
        const strip = x => x.replace(/[+#]/g, "");
        const prompt = (note) => {
          if (k >= s.moves.length) return;
          say((note ? note + "<br><br>" : k === 0 ? s.say + "<br><br>" : "") + `Play <b>${s.moves[k]}</b>.`);
        };
        prompt();
        const finishLine = note => { say((note ? note + "<br><br>" : "") + "That's the whole line.", "", ""); Sound.good(); controls(nextBtn(), { next: nextStep }); };
        board.set({
          movable: sq => !busy && k < s.moves.length && pos.turn === user && pos.board[sq] && colorOf(pos.board[sq]) === user,
          targets: sq => unique(pos.moves(sq).map(m => m.to)),
          onIllegal: (from, to) => say(`Play <b>${s.moves[k]}</b>.`, Coach.whyNot(pos, from, to), "bad"),
          onMove: async (from, to, dragged) => {
            const cands = pos.moves(from).filter(m => m.to === to);
            let m = cands[0];
            if (cands.length > 1) { const p = await pickPromo(wrap, pos.turn); m = cands.find(x => typeOf(x.promo) === p); }
            if (strip(pos.san(m)) !== strip(s.moves[k])) {
              mistake(); board.position(pos.board);
              say(`Play <b>${s.moves[k]}</b>.`, `In this line the move is ${s.moves[k]}. Try again.`, "bad");
              return;
            }
            const note = (s.notes || {})[s.moves[k]];
            pos.make(m); moveSound(pos, m); k++;
            board.position(pos.board, dragged ? null : animFor(m)); board.marks({ last: [m.from, m.to], check: checkSq(pos) });
            if (k >= s.moves.length) return finishLine(note);
            busy = true;
            say(note || "Good.");
            later(note ? 1500 : 700, () => {
              const r = pos.play(s.moves[k]); k++; moveSound(pos, r);
              board.position(pos.board, animFor(r)); board.marks({ last: [r.from, r.to], check: checkSq(pos) });
              busy = false;
              if (k >= s.moves.length) finishLine(); else prompt(note);
            });
          }
        });
        controls(`<button class="btn ghost small" data-a="hint">Hint</button>`, { hint: () => { const m = k < s.moves.length && pos.find(s.moves[k]); if (m) board.marks({ arrows: [[m.from, m.to]], last: [] }); } });
      },

      mateN(s) {
        let pos, left, busy, done, hints;
        const reset = () => {
          pos = boardPos(s); left = s.n; busy = false; done = false; hints = 0;
          board.position(pos.board); board.marks({});
          say(s.say); controls(`<button class="btn ghost small" data-a="hint">Hint</button><button class="btn ghost small" data-a="reset">Start again</button>`, { reset, hint });
        };
        window.__cur = { get pos() { return pos; }, get busy() { return busy; } };
        const hint = () => {
          if (busy || done) return;
          const r = Chess.findMate(pos, left, 3000);
          if (!r.n) return;
          hints++;
          board.marks(hints === 1 ? { hint: [r.line[0].from], check: checkSq(pos) } : { arrows: [[r.line[0].from, r.line[0].to]], check: checkSq(pos) });
        };
        board.set({
          movable: sq => !busy && !done && pos.board[sq] && colorOf(pos.board[sq]) === pos.turn,
          targets: sq => unique(pos.moves(sq).map(m => m.to)),
          onIllegal: (from, to) => say(s.say, Coach.whyNot(pos, from, to), "bad"),
          onMove: async (from, to, dragged) => {
            const cands = pos.moves(from).filter(m => m.to === to);
            let m = cands[0];
            if (cands.length > 1) { const p = await pickPromo(wrap, pos.turn); m = cands.find(x => typeOf(x.promo) === p); }
            await mateStep(pos, m, left, dragged, {
              board, say: (t, cls) => say(s.say, t, cls),
              good: () => { left--; },
              solved: () => { done = true; Sound.win(); say(s.say, s.ok || "Checkmate!", "good"); controls(nextBtn(), { next: nextStep }); },
              wrong: () => mistake(), setBusy: b => { busy = b; }
            });
          }
        });
        reset();
      },

      play(s) {
        let pos, user, count, busy, over;
        window.__cur = { get pos() { return pos; }, get busy() { return busy; } };
        const reset = () => {
          pos = boardPos(s); user = pos.turn; count = 0; busy = false; over = false;
          board.position(pos.board); board.marks({});
          say(s.say); info();
        };
        const info = () => controls(`<span class="info">${Math.max(0, s.limit - count)} moves left</span><button class="btn ghost small" data-a="hint">Hint</button><button class="btn ghost small" data-a="reset">Start again</button>`, { reset, hint });
        const hint = () => { if (busy || over) return; const h = Chess.hint(pos); if (h) { board.marks({ arrows: [[h.move.from, h.move.to]], check: checkSq(pos) }); say(s.say, h.why); } };
        const fail = msg => { over = true; mistake(); say(msg, "", ""); controls(`<button class="btn" data-a="reset">Try again</button>`, { reset }); };
        const after = () => {
          const st = pos.status();
          if (!st) return false;
          if (st.reason === "checkmate" && st.winner === user) { over = true; Sound.win(); say("Checkmate! You did it.", "", ""); controls(nextBtn(), { next: nextStep }); }
          else if (st.reason === "stalemate") fail("That's stalemate: his king can't move, but he isn't in check, so it's a draw. Have another go, and leave him a square until the last move.");
          else if (st.reason === "material") fail("He's taken your piece, and there's not enough left to checkmate with. Have another go, and keep your pieces away from his king.");
          else fail("That's a draw. Have another go.");
          return true;
        };
        board.set({
          movable: sq => !busy && !over && pos.turn === user && pos.board[sq] && colorOf(pos.board[sq]) === user,
          targets: sq => unique(pos.moves(sq).map(m => m.to)),
          onIllegal: (from, to) => say(s.say, Coach.whyNot(pos, from, to), "bad"),
          onMove: async (from, to, dragged) => {
            const cands = pos.moves(from).filter(m => m.to === to);
            let m = cands[0];
            if (cands.length > 1) { const p = await pickPromo(wrap, pos.turn); m = cands.find(x => typeOf(x.promo) === p); }
            pos.make(m); moveSound(pos, m); count++;
            board.position(pos.board, dragged ? null : animFor(m)); board.marks({ last: [m.from, m.to], check: checkSq(pos) });
            if (after()) return;
            if (count >= s.limit) return fail("That's all your moves. Have another go: push the king to the edge, then finish him off.");
            busy = true; info();
            const r = await AI.move(pos, s.level || 3);
            if (current !== "lesson") return;
            pos.make(r); moveSound(pos, r); busy = false;
            board.position(pos.board, animFor(r)); board.marks({ last: [r.from, r.to], check: checkSq(pos) });
            if (!after()) { say(s.say); info(); }
          }
        });
        reset();
      }
    };

    function failText(res, s) {
      switch (res.why) {
        case "stalemate": return "That's stalemate! Their king isn't in check but can't move, so it's a draw. Try again.";
        case "check-not-mate": return "That's check, but not checkmate: they can still get out of it. Try again.";
        case "nomate": return s.wrong || "That doesn't stop the checkmate.";
        case "win-protected": return s.wrong || "That piece is protected. You'd lose more than you win.";
        case "win-nocapture": return "That doesn't take anything. Look for a piece you can capture.";
        case "safe": return s.wrong || "Your piece can still be taken there.";
        default: return s.wrong || "Not quite. Try again.";
      }
    }

    function finish() {
      const got = R.mistakes === 0 ? 3 : R.mistakes <= 2 ? 2 : 1;
      S.done[L.id] = Math.max(S.done[L.id] || 0, got); save();
      happened({ type: "lesson", id: L.id });
      const nxt = LESSONS[L.n] || null;
      document.querySelectorAll(".pips i").forEach(el => { el.className = "on"; });
      view.querySelector(".coach").remove(); wrap.remove(); extra.remove(); ctl.remove();
      Sound.win();
      const card = document.createElement("div");
      card.className = "done-card";
      card.innerHTML = `<div class="big-stars">${[0, 1, 2].map(i => STAR(i < got)).join("")}</div><h1>Lesson done</h1>
        <p>${esc(L.outro || "")}${got < 3 ? " Do it again with no slips for all three stars." : ""}</p>
        <div class="row">${L.id === "graduation" ? `<a class="btn" href="#/play">Play a game</a>` : nxt ? `<a class="btn" href="#/lesson/${nxt.id}">Next: ${esc(nxt.title)}</a>` : ""}<a class="btn ghost" href="#/">Back to the course</a></div>`;
      view.appendChild(card);
    }

    run();
  }

  /* ---------- Play: set up a game ---------- */
  function playSetup() {
    const rec = l => { const r = S.stats[l] || { w: 0, l: 0, d: 0 }; return r.w + r.l + r.d ? `Won ${r.w}<br>Lost ${r.l}` : ""; };
    const g = S.game;
    view.innerHTML = `
      <header class="top"><h1>Play</h1>${coinPill()}</header>
      ${compTile()}
      <h2 class="section-h">A friendly game</h2>
      ${g ? `<a class="tile" href="#/game"><span class="ic">${Pieces.svg(g.color === "w" ? "K" : "k")}</span><span><b>Carry on</b><small>Your game against ${esc(LEVELS[g.level - 1].name)}, ${g.moves.length} moves in.</small></span><span class="meta">›</span></a>` : ""}
      <h3 class="sub-h">Who do you want to play?</h3>
      <div class="cards" id="lv">${LEVELS.map(l => `<button class="pick" aria-pressed="${S.level === l.id}" data-l="${l.id}"><span class="face">${Pieces.svg("pnbr"[l.id - 1])}</span><span><b>${l.name}</b><small>Level ${l.id}. ${esc(l.blurb)}</small></span><span class="rec">${rec(l.id)}</span></button>`).join("")}</div>
      <h3 class="sub-h">You play</h3>
      <div class="seg" id="col">${[["w", "White"], ["b", "Black"], ["r", "Either"]].map(([v, t]) => `<button aria-pressed="${S.color === v}" data-c="${v}">${t}</button>`).join("")}</div>
      <h3 class="sub-h">Coach helpers</h3><p class="muted small">These work in league and cup games too.</p>
      ${[["dots", "Show where pieces can go", "Dots appear when you pick up a piece."], ["lines", "Draw lines to those squares", "Faint lines from the piece you've picked up to where it can go. Needs the dots switched on."], ["warn", "Warn me before a blunder", "If a move hangs a piece or lets them checkmate you, I'll ask first."], ["threats", "Point out threats", "After their move, I'll tell you if something of yours is under attack."], ["mate", "Mate watch", "Counts, every move, how many moves you'd need to force checkmate, and how close they are to mating you."]]
        .map(([k, t, d]) => `<label class="switch"><span>${t}<small>${d}</small></span><input type="checkbox" data-h="${k}" ${S.helpers[k] ? "checked" : ""}></label>`).join("")}
      <div class="row" style="margin-top:22px"><button class="btn grow" id="start">${g ? "Start a new game" : "Start the game"}</button></div>`;
    $("#lv").addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (!b) return; S.level = +b.dataset.l; save(); $("#lv").querySelectorAll(".pick").forEach(x => x.setAttribute("aria-pressed", x === b)); });
    $("#col").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; S.color = b.dataset.c; save(); $("#col").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); });
    view.querySelectorAll("[data-h]").forEach(i => i.addEventListener("change", () => { S.helpers[i.dataset.h] = i.checked; Board.lines = S.helpers.lines; save(); }));
    $("#start").addEventListener("click", async () => {
      if (S.game && !(await sheet("Start a new game?", "Your game in progress will be lost.", [{ label: "Start new", value: true }, { label: "Keep it", ghost: true, value: false }]))) return;
      const color = S.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : S.color;
      S.game = { start: Course.START, moves: [], level: S.level, color };
      save(); go("#/game");
    });
  }

  function compTile() {
    const n = nextUp();
    if (!n) return `<a class="tile hot" href="#/league"><span class="ic">${ICON.league}</span><span><b>Join the league</b><small>Four divisions, ten players each, home and away. Work your way up to the Premier League.</small></span><span class="meta">›</span></a>`;
    const P = League.INFO[n.opp];
    return `<a class="tile hot" href="#/league"><span class="ic">${Shop.badge(P.name, P.hue, 44)}</span><span><b>${n.kind === "carry" ? "Carry on your match" : n.kind === "pens" ? "Penalties to take" : n.kind === "cup" ? "Cup tie next" : "Next league match"}</b><small>${esc(n.label)}: against ${esc(P.name)} (${S.lg.ratings[n.opp]}).</small></span><span class="meta">›</span></a>`;
  }

  /* ---------- Play: the game ---------- */
  function game(kind) {
    const slot = kind === "match" ? "match" : "game", here = slot, G = S[slot];
    if (!G) return go(slot === "match" ? "#/league" : "#/play");
    focusMode(true);
    // a league or cup match is against one of the league's players, at their rating and in their style
    const comp = G.comp || null, P = comp ? League.INFO[G.opp] : null;
    const opp = comp ? { name: P.name, id: 0 } : LEVELS[G.level - 1], me = G.color, them = Chess.other(me);
    const spec = comp ? Chess.levelFor(G.oppR, P.style) : G.level;
    G.hints = G.hints || 0;
    const pos = new Position(G.start);
    const list = [];
    for (const u of G.moves) { const m = pos.find(u); list.push({ by: pos.turn, san: pos.san(m), text: Chess.describe(pos, m), cap: m.captured }); pos.make(m); }
    let busy = false, over = null, hints = 0;
    window.__game = { pos, get busy() { return busy; }, get over() { return over; } };
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="${comp ? "#/league" : "#/play"}" aria-label="Leave the game (it's saved)">${ICON.back}</a><h1>You against ${esc(opp.name)}<small>${comp ? `${esc(matchLabel(G))}. No takebacks in league and cup games.` : `Level ${opp.id}. Your game saves as you go.`}</small></h1></div>
      <div class="player" id="pt"></div>
      <div class="board-wrap" id="bw"><div id="bd"></div></div>
      <div class="player" id="pb"></div>
      <div class="game-coach">${coachHTML()}</div>
      ${S.helpers.mate ? `<section class="mw" id="mw" aria-label="Mate watch"><h3>Mate watch</h3>
        ${["me", "them"].map(k => `<div class="mw-row ${k}" data-side="${k}"><span class="mw-meter" aria-hidden="true">${[1, 2, 3].map(i => `<i>${i}</i>`).join("")}</span><span class="mw-txt">Counting…</span><button class="btn ghost small mw-show" data-mw="${k}" hidden>Show</button></div>`).join("")}
        <p class="mw-note" hidden></p></section>` : ""}
      <div class="controls">${comp ? "" : `<button class="btn ghost small" id="undo">Undo</button>`}<button class="btn ghost small" id="hint">Hint</button><span class="grow"></span><button class="btn ghost small" id="more">${comp ? "Resign" : "Resign or new game"}</button></div>
      <div class="movelist" id="ml" aria-label="Moves so far"></div>`;
    const wrap = $("#bw");
    const board = new Board($("#bd"), { flip: me === "b", coords: S.settings.coords, dots: S.helpers.dots });
    const uci = m => sqName(m.from) + sqName(m.to) + (m.promo ? typeOf(m.promo) : "");
    /* a little show when something's taken: a ring, sparks, the piece spinning away, and the coins if it was yours */
    function captureFx(m, mine) {
      if (Board.still) return;
      const [row, col] = board.rc(m.to), val = VALUE[typeOf(m.captured)] || 0, big = val >= 5;
      const el = document.createElement("div");
      el.className = "cap-fx" + (big ? " big" : "") + (mine ? " mine" : "");
      el.style.left = col * 12.5 + "%"; el.style.top = row * 12.5 + "%";
      el.innerHTML = `<i class="ring"></i>${Array.from({ length: big ? 12 : 8 }, (_, i) => `<i class="sp" style="--a:${i * (big ? 30 : 45)}deg"></i>`).join("")}<span class="ghost">${Pieces.svg(m.captured)}</span>${mine && val ? `<b class="plus">+${val}</b>` : ""}`;
      wrap.appendChild(el); setTimeout(() => el.remove(), 1200);
      if (big) { wrap.classList.remove("shake"); void wrap.offsetWidth; wrap.classList.add("shake"); }
      const tray = $(mine ? "#pb .caps" : "#pt .caps"); if (tray) tray.classList.add("bump");
    }
    function banner(text, cls) {
      if (Board.still) return;
      wrap.querySelectorAll(".bd-banner").forEach(x => x.remove());
      const el = document.createElement("div"); el.className = "bd-banner " + cls; el.textContent = text;
      wrap.appendChild(el); setTimeout(() => el.remove(), cls === "mate" ? 2600 : 1300);
    }
    const capsOf = color => list.filter(x => x.by === color && x.cap).map(x => x.cap);
    function strips(thinking) {
      const adv = pos.material(me) - pos.material(them);
      $("#pt").classList.toggle("turn", !over && pos.turn === them); $("#pb").classList.toggle("turn", !over && pos.turn === me);
      const strip = (color, name, extra) => `<b>${name}</b><span class="caps ${color === "w" ? "on-light" : "on-dark"}" aria-label="Pieces taken">${capsOf(color).sort((a, b) => VALUE[typeOf(b)] - VALUE[typeOf(a)]).map(p => Pieces.svg(p)).join("")}</span><span class="pstat">${extra}</span>`;
      $("#pt").innerHTML = strip(them, comp ? `${Shop.badge(P.name, P.hue, 22)} ${esc(P.name)} <small class="muted">${G.oppR}</small>` : esc(opp.name), thinking ? `<span class="think" aria-label="thinking"><i></i><i></i><i></i></span>` : adv < 0 ? `<span class="adv">+${-adv}</span>` : "");
      $("#pb").innerHTML = strip(me, `${S.club.name ? Shop.crest(S.club, 18) + " " : ""}${esc(S.club.name || "You")} <small class="muted">${S.rating.r}</small>`, adv > 0 ? `<span class="adv">+${adv}</span>` : "");
    }
    function moveList() {
      $("#ml").innerHTML = list.length ? list.map((x, i) => `<div><span class="n">${i % 2 === 0 ? (i / 2 + 1) + "." : ""}</span><span>${x.by === me ? "You" : esc(opp.name)}: ${esc(x.text)} <span class="s">${esc(x.san)}</span></span></div>`).join("") : `<div><span></span><span class="muted">No moves yet. ${me === "w" ? "You're White, so you go first." : "You're Black, so " + esc(opp.name) + " goes first."}</span></div>`;
      $("#ml").scrollTop = 1e6;
    }
    const lastMarks = extra => { const h = pos.hist[pos.hist.length - 1], mated = !!over && over.reason === "checkmate";
      return Object.assign({ last: h ? [h.m.from, h.m.to] : [], theirs: h && pos.turn === me ? [h.m.from, h.m.to] : [], check: mated ? null : checkSq(pos), mate: mated ? pos.kingSq(pos.turn) : null }, extra || {}); };
    function draw(anim) { board.position(pos.board, anim); board.marks(lastMarks()); strips(busy); moveList(); }
    function persist() { G.moves = pos.hist.map(h => uci(h.m)); save(); }

    function commit(m, dragged) {
      list.push({ by: pos.turn, san: pos.san(m), text: Chess.describe(pos, m), cap: m.captured });
      const by = pos.turn;
      pos.make(m); moveSound(pos, m); hints = 0;
      persist(); draw(dragged ? null : animFor(m));
      if (m.captured) captureFx(m, by === me);
      if (pos.inCheck() && !pos.status()) banner("Check!", "check");
    }

    // Mate watch: on your turn, count your forced mate and their mate threat (what they'd do if you passed)
    let mw = null, mwPrev = null, mwShown = { me: 0, them: 0 };
    function mateWatch() {
      if (!S.helpers.mate || !$("#mw") || over || pos.turn !== me) return;
      const fen = pos.fen();
      $("#mw").classList.add("busy");
      $("#mw").querySelectorAll(".mw-txt").forEach((el, k) => { el.innerHTML = `<b>${k ? "They" : "You"}</b>: counting…`; });
      $("#mw").querySelectorAll(".mw-show").forEach(el => { el.hidden = true; });
      Work.run("play", { op: "mate", fen, keys: pos.keys, maxN: 3, budget: 900 }).then(r => {
        if (current !== here || pos.fen() !== fen || !$("#mw")) return;
        mwPrev = mw; mw = r; mwShown = { me: 0, them: 0 };
        $("#mw").classList.remove("busy");
        const row = (k, res, text) => {
          const el = $(`#mw [data-side="${k}"]`);
          el.querySelectorAll(".mw-meter i").forEach((x, i) => { x.className = res.n === i + 1 ? "on" : ""; });
          el.querySelector(".mw-txt").innerHTML = text;
          el.querySelector(".mw-show").hidden = !res.n;
          el.classList.toggle("live", !!res.n);
        };
        row("me", r.me, r.me.n ? `<b>You</b> can force mate in ${r.me.n}` : r.me.searched ? `<b>You</b>: no forced mate within ${r.me.searched}` : "<b>You</b>: ran out of time counting");
        row("them", r.them, r.them.inCheck ? "<b>They</b> have you in check" : r.them.n ? `<b>They</b> threaten mate in ${r.them.n}` : r.them.searched ? `<b>They</b>: no mate threat within ${r.them.searched}` : "<b>They</b>: ran out of time counting");
        const notes = [];
        if (mwPrev) {
          if (mwPrev.me.n && !r.me.n) notes.push("You had a forced mate last turn, and it's gone now.");
          else if (!mwPrev.me.n && r.me.n) notes.push(`That gives you a forced mate in ${r.me.n}. Can you find it?`);
          else if (mwPrev.me.n && r.me.n && r.me.n < mwPrev.me.n) notes.push(`Still on: mate in ${r.me.n} now.`);
          if (!mwPrev.them.n && r.them.n) notes.push(`Their move sets up a mate threat in ${r.them.n}. Deal with it first.`);
          else if (mwPrev.them.n && !r.them.n && !r.them.inCheck) notes.push("The mate threat's gone.");
          else if (mwPrev.them.n && r.them.n && r.them.n < mwPrev.them.n) notes.push(`The threat's getting closer: mate in ${r.them.n} now.`);
        }
        const note = $("#mw .mw-note");
        note.hidden = !notes.length; note.textContent = notes.join(" ");
        if (r.me.n === 1 || r.them.n === 1) Sound.check();
      });
    }
    function mateShow(side) {
      if (!mw || pos.turn !== me) return;
      const res = mw[side];
      if (!res || !res.n) return;
      const sans = lineSan(pos, res.line, side === "them");
      const first = res.line[0];
      if (side === "me") {
        mwShown.me++;
        if (mwShown.me === 1) {
          board.marks(lastMarks({ hint: [first.from] }));
          say(`Mate in ${res.n}. Start with your ${NAME[typeOf(pos.board[first.from])]} on ${sqName(first.from)}. Tap Show again for the whole line.`);
        } else {
          board.marks(lastMarks({ arrows: [[first.from, first.to]] }));
          say(res.n === 1 ? `${esc(sans[0])} is checkmate.` : `The line: <b>${sans.map(esc).join(" ")}</b>. Their replies are just one example: nothing they do stops it.`);
        }
      } else {
        board.marks(lastMarks({ arrows: [[first.from, first.to, "bad"]] }));
        say(`If you ignore it: <b>${sans.map(esc).join(" ")}</b>. Find a move that stops the first one: block it, guard the square, or move your king.`);
      }
    }
    const mwClick = e => { const b = e.target.closest("[data-mw]"); if (b) mateShow(b.dataset.mw); };
    view.addEventListener("click", mwClick);
    onLeave(() => view.removeEventListener("click", mwClick));

    function threatNote() {
      if (pos.inCheck()) return { text: "Check! Get out of it: move the king, block, or take the piece giving check." };
      if (!S.helpers.threats) return null;
      const h = Chess.hanging(pos, me, 2)[0];
      if (!h) return null;
      return { text: `Heads up: your ${NAME[typeOf(pos.board[h.sq])]} on ${sqName(h.sq)} is under attack.`, arrow: [h.by, h.sq, "bad"] };
    }

    /* the game's over: record it, pay out the coins, move the league or cup on, and say how it went */
    function finish(result, reason) {
      if (!comp) { const r = S.stats[G.level] = S.stats[G.level] || { w: 0, l: 0, d: 0 }; r[result]++; }
      S[slot] = null; save();
      const counted = reason !== "resign" || pos.hist.length >= 4 || comp;
      const gid = counted ? recordGame(G, result, reason, pos.hist.map(h => uci(h.m))) : null;
      const rec = gid ? S.history[S.history.length - 1] : null;
      const sum = Rewards.summarise(pos.hist, me, { result, reason, me, oppR: G.oppR || OPP_R[G.level], myR: rec ? rec.prevR : S.rating.r, comp: comp || "friendly", level: G.level, hints: G.hints });
      const coins = Rewards.gameCoins(sum);
      if (rec) { rec.coins = coins.total; const C = career(); if (!C.coins || coins.total > C.coins.n) C.coins = { n: coins.total, name: oppName(rec), at: rec.at }; }
      Rewards.countGame(S.counts, sum);
      earn(coins.total, "coins from the game", true);
      let note = "";
      if (comp === "league") note = leagueResult(G, result);
      if (comp === "cup") note = result === "d" ? cupDrawn(G) : cupResult(result === "w" ? League.ME : G.opp, "game", G.cupKey);
      happened({ type: "game", sum });
      if (result === "w") { Sound.win(); later(250, () => { if (S.settings.fx === "topple") topple(); else Shop.celebrate(S.settings.fx, [S.club.c1, S.club.c2]); }); } else if (result === "l") Sound.bad();
      const coinTxt = `<span class="coin-line">${COIN} <b>+${coins.total}</b> coins: ${coins.caps ? `${coins.caps} for the pieces you took` : "no captures"}${coins.res ? `, ${coins.res} for the ${result === "w" ? "win" : result === "d" ? "draw" : "game"}` : ""}.</span>`;
      return { gid, coins, note, coinTxt };
    }
    // their king falls over, for the King topple celebration
    function topple() {
      const k = pos.kingSq(them), el = k >= 0 && $(`#bd .pi[data-sq="${k}"]`);
      if (el && el.animate && !Board.still) el.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(-12deg)", offset: .3 }, { transform: "rotate(92deg) translateY(10%)", opacity: 1 }, { transform: "rotate(90deg) translateY(10%)", opacity: .85 }], { duration: 1100, easing: "cubic-bezier(.5,0,.7,1)", fill: "forwards" });
    }

    function checkOver() {
      const st = pos.status();
      if (!st) return false;
      over = st;
      board.marks(lastMarks()); strips(false);
      if (st.reason === "checkmate") banner("Checkmate!", "mate");
      const result = st.winner === me ? "w" : st.winner === them ? "l" : "d";
      const F = finish(result, st.reason), gid = F.gid;
      const why = { checkmate: "Checkmate.", stalemate: "Stalemate: no legal moves, but not in check.", repetition: "The same position came up three times.", fifty: "Fifty moves each with no capture or pawn move.", material: "Neither side has enough pieces left to checkmate." }[st.reason];
      say(result === "w" ? "You won! " + why : result === "l" ? `${opp.name} won. ${why}` : "It's a draw. " + why);
      later(900, async () => {
        const title = result === "w" ? "You won!" : result === "l" ? `${opp.name} won` : "It's a draw";
        if (comp) {
          const pensDue = comp === "cup" && S.pens;
          const choice = await sheet(title, `${why} ${F.note}<br>${F.coinTxt}`,
            [...(pensDue ? [{ label: "Take the penalties", value: "pens" }] : []), { label: "Review the game", value: "review", ghost: !!pensDue }, { label: comp === "cup" && !pensDue ? "The cup" : "League table", value: "table", ghost: true }]);
          if (choice === "pens") go("#/pens"); else if (choice === "review") go("#/review/" + gid); else go(comp === "cup" && !pensDue ? "#/cup/" + (G.cupKey || "cup") : "#/league");
          return;
        }
        const nextLv = LEVELS[G.level];
        const choice = await sheet(title,
          (result === "w" ? `${why} ${nextLv ? `Ready to try ${nextLv.name}?` : "You've beaten the strongest level."}` : result === "l" ? `${why} Use Undo to go back and see where it turned, or start again.` : why) + `<br>${F.coinTxt}`,
          [{ label: "Review the game", value: "review" }, ...(result === "w" && nextLv ? [{ label: `Play ${nextLv.name}`, value: "up", ghost: true }] : []), ...(result === "l" ? [{ label: "Undo", value: "undo", ghost: true }] : []), { label: "New game", value: "new", ghost: true }, { label: "Close", value: null, ghost: true }]);
        if (choice === "review") go("#/review/" + gid);
        else if (choice === "undo") { unrecord(gid); earn(-F.coins.total, "taken back with the game", true); S.game = G; S.stats[G.level].l--; save(); over = null; undo(); }
        else if (choice === "new" || choice === "up") { if (choice === "up") S.level = G.level + 1; S.game = { start: Course.START, moves: [], level: S.level, color: G.color }; save(); go("#/game"); }
      });
      return true;
    }

    async function computerTurn() {
      if (over || pos.turn === me) return;
      busy = true; strips(true);
      const m = await AI.move(pos, spec);
      if (current !== here || S[slot] !== G) return;
      busy = false;
      const text = Chess.describe(pos, m);
      commit(m, false);
      if (checkOver()) return;
      const t = threatNote();
      say(`${esc(opp.name)}: ${esc(text)}.` + (t ? "<br>" + t.text : ""));
      if (t && t.arrow) board.marks(lastMarks({ arrows: [t.arrow] }));
      mateWatch();
    }

    async function userMove(from, to, dragged) {
      const cands = pos.moves(from).filter(m => m.to === to);
      let m = cands[0];
      if (cands.length > 1) { const p = await pickPromo(wrap, me); m = cands.find(x => typeOf(x.promo) === p); }
      if (S.helpers.warn) {
        const d = Chess.danger(pos, m);
        if (d.mate || d.loss >= 2) {
          pos.make(m);
          const threat = d.mate || d.move;
          const tsan = pos.san(threat), ttext = Chess.describe(pos, threat);
          board.position(pos.board, dragged ? null : animFor(m));
          board.marks({ last: [m.from, m.to], arrows: [[threat.from, threat.to, "bad"]] });
          pos.undo();
          const body = d.mate ? `After that, ${esc(opp.name)} can checkmate you: ${esc(ttext)} (${esc(tsan)}).`
            : `After that, ${esc(opp.name)} can take your ${NAME[typeOf(threat.captured)]}: ${esc(ttext.charAt(0).toLowerCase() + ttext.slice(1))}. You'd be about ${d.loss} points worse off.`;
          const goAhead = await sheet(d.mate ? "Wait, that lets them checkmate you" : "Careful, that loses material", body, [{ label: "Take it back", value: false }, { label: "Play it anyway", ghost: true, value: true }]);
          if (!goAhead) { draw(); say("Taken back. Have a look at what they could do, then pick another move."); return; }
          commit(m, true);
        } else commit(m, dragged);
      } else commit(m, dragged);
      if (checkOver()) return;
      say(`You: ${esc(list[list.length - 1].text)}.`);
      computerTurn();
    }

    function undo() {
      if (busy || !pos.hist.length) return;
      if (over) return;
      do { pos.undo(); list.pop(); } while (pos.hist.length && pos.turn !== me);
      persist(); draw(); say("Taken back.");
      mw = mwPrev = null;
      if (pos.turn !== me) computerTurn(); else mateWatch();
    }

    board.set({
      movable: sq => !busy && !over && pos.turn === me && pos.board[sq] && colorOf(pos.board[sq]) === me,
      targets: sq => unique(pos.moves(sq).map(m => m.to)),
      onMove: userMove,
      onIllegal: (from, to) => say(Coach.whyNot(pos, from, to))
    });
    if ($("#undo")) $("#undo").addEventListener("click", undo);
    $("#hint").addEventListener("click", () => {
      if (busy || over || pos.turn !== me) return;
      const h = Chess.hint(pos);
      if (!h) return;
      G.hints++; save();
      board.marks(lastMarks({ arrows: [[h.move.from, h.move.to]] }));
      say(`Try ${esc(Chess.describe(pos, h.move).charAt(0).toLowerCase() + Chess.describe(pos, h.move).slice(1))}. ${h.why}`);
    });
    $("#more").addEventListener("click", async () => {
      if (over) return;
      const c = comp ? await sheet("Resign?", `It counts as a loss${comp === "league" ? ": no points" : ", and you're out of the cup"}.`, [{ label: "Resign", value: "resign" }, { label: "Keep playing", value: null, ghost: true }])
        : await sheet("Resign or start again?", "Resigning counts as a loss. Starting again just wipes this game.", [{ label: "Resign", value: "resign" }, { label: "New game", value: "new", ghost: true }, { label: "Keep playing", value: null, ghost: true }]);
      if (c === "resign") {
        over = { reason: "resign" };
        const F = finish("l", "resign");
        say(`You resigned. ${esc(opp.name)} takes this one. ${F.note}`);
        if (F.coins.total) toast(`${COIN}<span><b>+${F.coins.total}</b> coins from the game</span>`, "coin-t");
        later(comp ? 1400 : 600, () => go(F.gid ? "#/review/" + F.gid : comp ? "#/league" : "#/play"));
      }
      if (c === "new") { S.game = { start: Course.START, moves: [], level: G.level, color: G.color }; save(); go("#/game"); }
    });
    onLeave(() => { busy = false; });
    draw();
    if (!checkOver()) {
      const t = pos.turn === me ? threatNote() : null;
      const goals = S.goals.map(k => (GOALS.find(g => g.k === k) || {}).name).filter(Boolean);
      const banter = comp && !list.length ? `<b>${esc(P.name)}</b>: “${esc(P.line)}”<br>` : "";
      say(banter + (list.length ? (pos.turn === me ? "Your move." + (t ? "<br>" + t.text : "") : `${esc(opp.name)} is thinking.`) : (me === "w" ? "You're White, so you go first. Remember: centre, develop, castle." : `You're Black. ${esc(opp.name)} goes first.`) + (goals.length ? `<br>Your goals this game: ${goals.map(esc).join("; ")}.` : "")));
      computerTurn();
      mateWatch();
    }
  }

  /* ---------- the league ---------- */
  const ME = League.ME;
  const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
  const pName = id => id === ME ? (S.club.name || "You") : League.INFO[id].name;
  const pMark = (id, size) => id === ME ? Shop.crest(S.club, size ? size * 0.85 : 22) : Shop.badge(League.INFO[id].name, League.INFO[id].hue, size || 26);
  const STYLE = { attacker: "Attacker: loves a check", grabber: "Grabber: takes anything going", solid: "Solid: castles early, hard to break down", "": "All-rounder" };
  const score = r => r === "w" ? "1–0" : r === "b" ? "0–1" : "½–½";
  function matchLabel(G) {
    if (G.comp === "cup") return `${League.cupName(G.cupKey)}, ${League.roundName(G.cupKey, G.round).toLowerCase()}`;
    const d = S.lg ? League.myDiv(S.lg) : 3;
    return `${League.DIVS[d]}, matchday ${G.md + 1} of 18`;
  }
  /* the next thing to play: a match you've started, penalties, a cup tie that's due, or the next league game */
  function nextUp() {
    if (!S.lg) return null;
    if (S.match) return { kind: "carry", opp: S.match.opp, color: S.match.color, label: matchLabel(S.match) };
    if (S.pens) return { kind: "pens", opp: S.pens.opp, label: "Cup penalties" };
    ensureCups();
    for (const c of allCups()) if (League.cupDue(S.lg, c)) { const t = League.cupTie(c), key = c.key || "cup"; return { kind: "cup", cupKey: key, opp: t[0] === ME ? t[1] : t[0], color: t[0] === ME ? "w" : "b", label: `${League.cupName(key)}, ${League.roundName(key, c.round).toLowerCase()}` }; }
    const f = League.myFixture(S.lg);
    return f ? { kind: "league", opp: f.opp, color: f.color, label: `${League.DIVS[f.div]}, matchday ${f.md + 1} of 18` } : null;
  }
  function startMatch() {
    const n = nextUp();
    if (!n) return;
    if (n.kind === "carry") return go("#/match");
    if (n.kind === "pens") return go("#/pens");
    S.match = n.kind === "cup" ? { comp: "cup", cupKey: n.cupKey, season: cupBy(n.cupKey).season, round: cupBy(n.cupKey).round, opp: n.opp, oppR: S.lg.ratings[n.opp], color: n.color, start: Course.START, moves: [] }
      : { comp: "league", season: S.lg.season, md: S.lg.md, opp: n.opp, oppR: S.lg.ratings[n.opp], color: n.color, start: Course.START, moves: [] };
    save(); go("#/match");
  }
  function leagueResult(G, result) {
    const lg = S.lg;
    if (!lg || G.season !== lg.season || G.md !== lg.md) return "";
    const white = result === "d" ? "d" : (result === "w") === (G.color === "w") ? "w" : "b";
    const done = League.playMatchday(lg, white, S.rating.r);
    allCups().forEach(c => League.cupCatchUp(lg, c, S.rating.r));
    if (done) return seasonEnd();
    const d = League.myDiv(lg), t = League.table(lg, d, S.rating.r), mine = t.find(r => r.id === ME);
    save();
    return `${result === "w" ? "Three points." : result === "d" ? "A point." : "No points this time."} You're ${ord(mine.pos)} in ${League.DIVS[d]} with ${mine.pts} point${mine.pts === 1 ? "" : "s"}.`;
  }
  function seasonEnd() {
    const sum = League.endSeason(S.lg, S.rating.r);
    const prize = { champion: 500, up: 250, stay: 75, down: 25 }[sum.out] + (sum.pos === 1 && sum.out === "up" ? 150 : 0);
    S.lastSeason = Object.assign(sum, { prize, seen: false });
    S.cup = League.newCup(S.lg); S.cups = {}; ensureCups();
    earn(prize, "end of season prize money");
    awards(); save();
    const what = { champion: "Champions of the Premier League!", up: sum.pos === 1 ? "Champions, and promoted!" : "Promoted!", stay: "You stay up.", down: "Relegated, but you'll bounce back." }[sum.out];
    return `That's the season over: you finished ${ord(sum.pos)} in ${sum.divName}. ${what}`;
  }
  function cupDrawn(G) {
    S.pens = { opp: G.opp, oppR: G.oppR, cupKey: G.cupKey, season: G.season, round: G.round, me: [], them: [], used: [] };
    save();
    return "It's a draw, so it goes to penalties: five checkmate-in-one puzzles each, and they take theirs too.";
  }
  const allCups = () => [S.cup].concat(Object.values(S.cups || {})).filter(Boolean);
  const cupBy = key => !key || key === "cup" ? S.cup : (S.cups || {})[key];
  /* the two newer cups, made for this season if they're not there yet (saves from before they existed) */
  function ensureCups() { if (!S.lg) return; S.cups = S.cups || {}; ["shield", "giants"].forEach(k => { if (!S.cups[k] || S.cups[k].season !== S.lg.season) S.cups[k] = League.newCup(S.lg, k); }); }
  function cupResult(win, how, key) {
    const cup = cupBy(key), spec = League.CUPS[key || "cup"], nm = spec.name.replace(/^The/, "the");
    if (!cup || !cup.alive) return "";
    League.playCupRound(S.lg, cup, { win, how }, S.rating.r);
    if (win === ME) { S.counts.cupTies++; if (how === "pens") S.counts.pens++; earn(spec.tie, "cup tie won"); }
    if (cup.winner === ME) earn(spec.win, spec.name.replace(/^The /, "") + " winners");
    awards(); save();
    return win === ME ? (cup.winner === ME ? `You've won ${nm}!` : `You're through to the ${League.roundName(key, cup.round).toLowerCase()}.`) : `You're out of ${nm}.`;
  }
  function cupTiles() {
    const lg = S.lg;
    return allCups().map(c => {
      const key = c.key || "cup", spec = League.CUPS[key];
      const st = c.winner ? `Won by ${esc(pName(c.winner))}.` : c.alive ? `You're in the ${League.roundName(key, c.round).toLowerCase()}${League.cupDue(lg, c) ? ", and it's next" : `, after matchday ${spec.after[c.round]}`}.` : `You're out. ${League.roundName(key, c.round) || "Final"} next.`;
      return `<a class="tile" href="#/cup/${key}"><span class="ic">${ICON.league}</span><span><b>${spec.name}</b><small>${st}</small></span><span class="meta">›</span></a>`;
    }).join("");
  }

  function playerSheet(id) {
    if (id === ME) return go("#/shop/club");
    const P = League.INFO[id], lg = S.lg, games = [];
    lg.fx.forEach((rounds, d) => rounds.forEach((round, md) => round.forEach(([w, b], i) => {
      if (!((w === ME && b === id) || (b === ME && w === id))) return;
      const r = lg.res[d][md][i];
      games.push(`${w === ME ? "You (White)" : "You (Black)"}: ${r ? ((r === "d") ? "drew" : (r === "w") === (w === ME) ? "won" : "lost") : `matchday ${md + 1}`}`);
    })));
    const past = S.history.filter(h => h.oppName === P.name), pw = past.filter(h => h.result === "w").length, pl = past.filter(h => h.result === "l").length;
    sheet(P.name, `Rating ${lg.ratings[id]}. ${STYLE[P.style]}.<br>“${esc(P.line)}”${games.length ? "<br><br>This season: " + games.join("; ") + "." : ""}${past.length ? `<br>All time against you: won ${pl}, lost ${pw}, drawn ${past.length - pw - pl}.` : ""}`, [{ label: "Close", value: null }]);
  }

  function tableHTML(d, highlight) {
    const lg = S.lg, t = League.table(lg, d, S.rating.r);
    return `<table class="ltable"><thead><tr><th class="ps" aria-label="Position">#</th><th class="nm">Player</th><th>P</th><th>W</th><th>D</th><th>L</th><th class="pt">Pts</th><th class="fm">Form</th></tr></thead><tbody>
      ${t.map(r => `<tr class="z-${League.zone(d, r.pos)} ${r.id === ME && highlight ? "me" : ""}" data-p="${r.id}"><td class="ps">${r.pos}</td><td class="nm"><span>${pMark(r.id, 22)}<span>${esc(pName(r.id))}<small>${League.rating(lg, r.id, S.rating.r)}</small></span></span></td>
        <td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td class="pt">${r.pts}</td><td class="fm">${r.form.map(x => `<i class="f-${x}">${x.toUpperCase()}</i>`).join("")}</td></tr>`).join("")}</tbody></table>
      <p class="muted small key">${d > 0 ? `<span class="k-up"></span>Top two go up. ` : `<span class="k-champ"></span>Top of the table are champions. `}${d < 3 ? `<span class="k-down"></span>Bottom two go down.` : ""} Tap a name to see them.</p>`;
  }

  function league(arg) {
    if (!S.lg) return leagueJoin();
    const lg = S.lg, d = League.myDiv(lg), n = nextUp(), myR = S.rating.r;
    const view_d = arg !== undefined && arg !== "" && !isNaN(+arg) ? Math.max(0, Math.min(3, +arg)) : d;
    const L = S.lastSeason && !S.lastSeason.seen ? S.lastSeason : null;
    const P = n && League.INFO[n.opp];
    const lastMd = lg.md - 1, lastRes = lastMd >= 0 ? lg.fx[d][lastMd].map(([w, b], i) => ({ w, b, r: lg.res[d][lastMd][i] })) : [];
    const mine = lg.fx[d].map((round, md) => { const i = round.findIndex(g => g.includes(ME)), [w, b] = round[i], r = lg.res[d][md][i]; return { md, w, b, r, opp: w === ME ? b : w, col: w === ME ? "w" : "b" }; });
    const cup = S.cup;
    view.innerHTML = `
      <header class="top"><h1>League</h1>${coinPill()}</header>
      ${L ? `<section class="card season-card ${L.out}"><div class="k">Season ${L.season} is over</div><h2>${{ champion: "Champions!", up: L.pos === 1 ? "Champions, and promoted!" : "Promoted!", stay: "Safe for another season", down: "Relegated" }[L.out]}</h2>
        <p>You finished ${ord(L.pos)} in ${esc(L.divName)} with ${L.pts} points (won ${L.w}, drew ${L.d}, lost ${L.l}). ${L.out === "down" ? "Next season's a chance to go straight back up." : L.out === "stay" ? "Finish in the top two next time to go up." : ""}</p>
        <p class="coin-line">${COIN} <b>+${L.prize}</b> prize money.</p><button class="btn" id="seen">Start season ${lg.season}</button></section>` : ""}
      ${n ? `<section class="card next-card"><div class="k">${n.kind === "carry" ? "In progress" : n.kind === "pens" ? "Penalties" : "Next match"}: ${esc(n.label)}</div>
        <div class="vs"><span class="side">${pMark(ME, 40)}<b>${esc(S.club.name || "You")}</b><small>${myR}${n.color ? `. ${n.color === "w" ? "White (home)" : "Black (away)"}` : ""}</small></span><span class="v">v</span>
          <span class="side" data-p="${n.opp}">${pMark(n.opp, 40)}<b>${esc(P.name)}</b><small>${lg.ratings[n.opp]}. ${esc(STYLE[P.style].split(":")[0])}</small></span></div>
        <button class="btn grow" id="play">${n.kind === "carry" ? "Carry on" : n.kind === "pens" ? "Take the penalties" : n.kind === "cup" ? "Play the cup tie" : "Play"}</button></section>` : ""}
      <h2 class="section-h">Season ${lg.season}</h2>
      <div class="seg div-seg" id="dv">${League.DIVS.map((nm, k) => `<button aria-pressed="${k === view_d}" data-d="${k}">${nm.replace(" League", "")}</button>`).join("")}</div>
      <div class="card table-card"><h3>${League.DIVS[view_d]}${view_d === d ? "" : ""}</h3>${tableHTML(view_d, view_d === d)}</div>
      ${lastRes.length ? `<h2 class="section-h">Matchday ${lastMd + 1} results</h2><ul class="results">${lastRes.map(x => `<li class="${x.w === ME || x.b === ME ? "me" : ""}"><span>${esc(pName(x.w))}</span><b>${score(x.r)}</b><span>${esc(pName(x.b))}</span></li>`).join("")}</ul>` : ""}
      <h2 class="section-h">Your fixtures</h2>
      <ul class="fixtures">${mine.map(x => `<li class="${x.md === lg.md ? "next" : ""}" data-p="${x.opp}"><span class="md">${x.md + 1}</span><span>${pMark(x.opp, 20)} ${esc(pName(x.opp))}<small>${x.col === "w" ? "White, home" : "Black, away"}</small></span><span class="res ${x.r ? (x.r === "d" ? "d" : (x.r === "w") === (x.col === "w") ? "w" : "l") : ""}">${x.r ? (x.r === "d" ? "D" : (x.r === "w") === (x.col === "w") ? "W" : "L") : x.md === lg.md ? "Next" : ""}</span></li>`).join("")}</ul>
      ${cupTiles()}
      ${lg.hist.length ? `<h2 class="section-h">Your seasons</h2><ul class="seasons">${lg.hist.slice().reverse().map(h => `<li><span>Season ${h.season}</span><span>${League.DIVS[h.div]}: ${ord(h.pos)}, ${h.pts} pts</span><span class="out ${h.out}">${{ champion: "Champions", up: "Promoted", stay: "", down: "Relegated" }[h.out]}</span></li>`).join("")}</ul>` : ""}
      <p class="muted small">Everyone plays everyone twice, once with White and once with Black. A win's 3 points, a draw 1. Your games are real; the others are worked out from the players' ratings. No takebacks in league or cup games, but the blunder warning and hints still work if you've got them switched on.</p>`;
    if ($("#seen")) $("#seen").addEventListener("click", () => { S.lastSeason.seen = true; save(); league(); });
    if ($("#play")) $("#play").addEventListener("click", startMatch);
    $("#dv").addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (b) location.replace("#/league/" + b.dataset.d); });
    const tap = e => { const r = e.target.closest("[data-p]"); if (r && !e.target.closest("#dv")) playerSheet(r.dataset.p); };
    view.addEventListener("click", tap);
    onLeave(() => view.removeEventListener("click", tap));
  }

  function leagueJoin() {
    view.innerHTML = `
      <header class="top"><h1>League</h1>${coinPill()}</header>
      <section class="card join">
        <div class="k">Four divisions, ten players each</div><h2>Join the league</h2>
        <p>You start in League Two with nine computer players, each with a name, a rating and a style of their own. Everyone plays everyone twice: once with White (home) and once with Black (away). That's 18 games a season.</p>
        <p>A win's 3 points, a draw 1, a loss 0. Finish in the top two and you go up a division; the bottom two go down. Work your way up to the Premier League, where the best players are.</p>
        <p>There are three cups as well: knockouts, one game a round, and if it's a draw you go to penalties, which are checkmate-in-one puzzles.</p>
        <p>Every game pays coins: the value of each piece you take, plus 50 for a win, 30 for a draw and 10 for a loss.</p>
        <label class="field"><span>Your club's name</span><input id="cn" maxlength="24" placeholder="For example: Somerset Knights" value="${esc(S.club.name)}"></label>
        <p class="muted small">You can change it, and your colours and crest, in the shop.</p>
        <button class="btn grow" id="join">Join League Two</button>
      </section>`;
    $("#join").addEventListener("click", () => {
      const nm = $("#cn").value.trim();
      S.club.name = nm || "You";
      S.club.short = (nm || "YOU").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "YOU";
      S.lg = League.newWorld(Date.now() % 1e9);
      S.cup = League.newCup(S.lg); S.cups = {}; ensureCups();
      save(); league();
    });
  }

  /* ---------- the cup ---------- */
  function cup(arg) {
    if (!S.lg || !S.cup) return go("#/league");
    ensureCups();
    const key = League.CUPS[arg] ? arg : "cup", c = cupBy(key), lg = S.lg, spec = League.CUPS[key], nm = spec.name.replace(/^The/, "the"), rn = k => League.roundName(key, k);
    const tie = (a, b, r) => `<li class="${a === ME || b === ME ? "me" : ""}"><span class="${r && r.win === a ? "won" : ""}">${pMark(a, 18)} ${esc(pName(a))}</span><span class="v">${r ? (r.how === "pens" ? "pens" : "v") : "v"}</span><span class="${r && r.win === b ? "won" : ""}">${esc(pName(b))} ${pMark(b, 18)}</span></li>`;
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="#/league" aria-label="Back to the league">${ICON.back}</a><h1>${spec.name}<small>Season ${c.season}. ${spec.blurb}</small></h1></div>
      <div class="seg div-seg" id="cupseg">${Object.values(League.CUPS).map(x => `<button aria-pressed="${x.key === key}" data-c="${x.key}">${x.short}</button>`).join("")}</div>
      <section class="card">${c.winner ? `<h2>${c.winner === ME ? `You won ${nm}!` : `${esc(pName(c.winner))} won ${nm}`}</h2>` : c.alive ? `<h2>You're in the ${rn(c.round).toLowerCase()}</h2><p>${League.cupDue(lg, c) ? "It's your next game." : `It comes up after league matchday ${spec.after[c.round]}.`} One game a round; a draw goes to penalties. Each round you win pays ${spec.tie} coins, and winning it pays ${spec.win}.</p>` : `<h2>You're out</h2><p>The rest of it carries on as the league goes.</p>`}</section>
      ${c.ties.length ? `<h2 class="section-h">${rn(c.round)}</h2><ul class="ties">${c.ties.map(([a, b]) => tie(a, b, null)).join("")}</ul>` : ""}
      ${c.rounds.map((rs, k) => ({ rs, k })).reverse().map(({ rs, k }) => `<h2 class="section-h">${rn(k)}</h2><ul class="ties">${rs.map(r => tie(r.a, r.b, r)).join("")}</ul>`).join("")}`;
    $("#cupseg").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b) location.replace("#/cup/" + b.dataset.c); });
  }

  /* ---------- cup penalties: checkmate in one, five each ---------- */
  function pens() {
    const Q = S.pens;
    if (!Q) return go("#/league");
    focusMode(true);
    const P = League.INFO[Q.opp], skill = League.penSkill(Q.oppR);
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="#/league" aria-label="Leave (the shootout's saved)">${ICON.back}</a><h1>Penalties<small>Against ${esc(P.name)}. One go at each: find the checkmate.</small></h1></div>
      <div class="shootout" id="so"></div>
      ${coachHTML()}
      <div class="board-wrap" id="bw"><div id="bd"></div></div>`;
    const board = new Board($("#bd"), { coords: S.settings.coords });
    let pos = null, busy = false;
    const total = a => a.filter(Boolean).length;
    function strip() {
      const n = Math.max(5, Q.me.length, Q.them.length + (Q.me.length > Q.them.length ? 1 : 0));
      const row = (who, arr) => `<div class="so-row"><span class="so-n">${who}</span>${Array.from({ length: n }, (_, i) => `<i class="${arr[i] === true ? "in" : arr[i] === false ? "out" : ""}">${arr[i] === true ? "✓" : arr[i] === false ? "✗" : ""}</i>`).join("")}<b>${total(arr)}</b></div>`;
      $("#so").innerHTML = row(esc(S.club.short || "You"), Q.me) + row(esc(P.name.split(" ")[0]), Q.them);
    }
    function decided() {
      const a = Q.me.length, b = Q.them.length, sa = total(Q.me), sb = total(Q.them);
      if (a <= 5 && b <= 5) {
        if (sa > sb + (5 - b)) return ME;
        if (sb > sa + (5 - a)) return Q.opp;
        if (a === 5 && b === 5 && sa !== sb) return sa > sb ? ME : Q.opp;
        return null;
      }
      return a === b && sa !== sb ? (sa > sb ? ME : Q.opp) : null;
    }
    function end(win) {
      const note = cupResult(win, "pens", Q.cupKey);
      S.pens = null; save();
      if (win === ME) { Sound.win(); Shop.celebrate(S.settings.fx === "topple" ? "confetti" : S.settings.fx, [S.club.c1, S.club.c2]); } else Sound.bad();
      later(700, async () => { await sheet(win === ME ? "You win on penalties!" : `${P.name} wins on penalties`, note, [{ label: League.cupName(Q.cupKey), value: 1 }]); go("#/cup/" + (Q.cupKey || "cup")); });
    }
    function theirKick() {
      busy = true;
      say(`${esc(P.name)} steps up…`);
      later(1100, () => {
        const goal = Math.random() < skill;
        Q.them.push(goal); save(); strip();
        say(goal ? `${esc(P.name)} finds it. Goal.` : `${esc(P.name)} misses!`, "", goal ? "bad" : "good");
        const w = decided();
        if (w) return end(w);
        later(1000, myKick);
      });
    }
    function myKick() {
      const pool = Puzzles.MATE.map((_, i) => i).filter(i => !Q.used.includes(i));
      const k = (pool.length ? pool : Puzzles.MATE.map((_, i) => i))[Math.floor(Math.random() * (pool.length || Puzzles.MATE.length))];
      Q.used.push(k); Q.cur = k; save();
      const z = Puzzles.MATE[k];
      pos = new Position(z.fen); (z.play || []).forEach(m => pos.play(m));
      board.position(pos.board); board.marks({ check: checkSq(pos) });
      busy = false;
      say(`Your penalty${Q.me.length >= 5 ? " (sudden death)" : ""}: White to move, checkmate in one. One go.`);
    }
    board.set({
      movable: sq => !busy && pos && pos.board[sq] && colorOf(pos.board[sq]) === pos.turn,
      targets: sq => unique(pos.moves(sq).map(m => m.to)),
      onIllegal: (from, to) => say(Coach.whyNot(pos, from, to), "That one doesn't count. Try a legal move.", "bad"),
      onMove: async (from, to, dragged) => {
        const cands = pos.moves(from).filter(m => m.to === to);
        let m = cands[0];
        if (cands.length > 1) { const p = await pickPromo($("#bw"), pos.turn); m = cands.find(x => typeOf(x.promo) === p); }
        busy = true;
        const res = Coach.checkGoal(pos, m, { mate: true });
        pos.make(m); moveSound(pos, m);
        board.position(pos.board, dragged ? null : animFor(m)); board.marks({ last: [m.from, m.to], check: checkSq(pos) });
        Q.me.push(!!res.ok); Q.cur = null; save(); strip();
        if (res.ok) { Sound.good(); say("Checkmate. Goal!", "", "good"); } else { Sound.bad(); say("No checkmate there. Missed.", "", "bad"); }
        const w = decided();
        if (w) return end(w);
        later(1200, theirKick);
      }
    });
    strip();
    if (Q.me.length > Q.them.length) theirKick(); else myKick();
  }

  /* ---------- the shop ---------- */
  function buy(kind, id, price, name) {
    return (async () => {
      if (S.owned[kind].includes(id)) return true;
      if (S.coins < price) { await sheet("Not enough coins yet", `${esc(name)} costs ${price}. You've got ${S.coins}, so ${price - S.coins} more to go. Every game pays: the pieces you take, plus 50 for a win.`, [{ label: "OK", value: null }]); return false; }
      if (!(await sheet(`Buy ${name}?`, `It costs ${price} coins. You've got ${S.coins}.`, [{ label: `Buy for ${price}`, value: true }, { label: "Not now", ghost: true, value: false }]))) return false;
      S.owned[kind].push(id); S.counts.bought++;
      earn(-price, `spent on ${name}`, true);
      Sound.good(); awards(); save();
      return true;
    })();
  }
  function shop(tab) {
    tab = ["board", "pieces", "club", "wins"].includes(tab) ? tab : "board";
    const has = (k, id) => S.owned[k].includes(id);
    const tag = (k, id, price, inUse) => inUse ? `<span class="ptag on">In use</span>` : has(k, id) ? `<span class="ptag">Owned</span>` : `<span class="ptag price">${COIN}${price}</span>`;
    const mini = b => `<div class="sw-board">${Array.from({ length: 16 }, (_, i) => `<i style="background:${((i >> 2) + i) % 2 ? b.d : b.l}"></i>`).join("")}</div>`;
    let body = "";
    if (tab === "board") body = `<div class="shop-grid">${Shop.BOARDS.map(b => `<button class="item" data-k="board" data-id="${b.id}">${mini(b)}<b>${b.name}</b>${tag("board", b.id, b.price, S.settings.theme === b.id)}</button>`).join("")}</div>`;
    if (tab === "pieces") body = `<div class="shop-grid">${Shop.PIECES.map(p => `<button class="item" data-k="pieces" data-id="${p.id}"><div class="sw-pieces" style="--pw-f:${p.wf};--pw-l:${p.wl};--pb-f:${p.bf};--pb-l:${p.bl}" data-set="${p.id}">${p.id === "pixel" ? ["K", "q", "N"].map(c => `<svg class="pc ${c === c.toUpperCase() ? "pw" : "pb"} px" viewBox="0 0 45 45">${Shop.PX_SVG[c.toLowerCase()]}</svg>`).join("") : ["K", "q", "N"].map(c => `<svg class="pc ${c === c.toUpperCase() ? "pw" : "pb"}" viewBox="0 0 45 45">${Pieces.SHAPES[c.toLowerCase()]}</svg>`).join("")}</div><b>${p.name}</b>${tag("pieces", p.id, p.price, S.settings.pieces === p.id)}</button>`).join("")}</div>`;
    if (tab === "wins") body = `<div class="shop-list">${Shop.FX.map(f => `<button class="item row-item" data-k="fx" data-id="${f.id}"><span><b>${f.name}</b><small>${f.desc}</small></span>${tag("fx", f.id, f.price, S.settings.fx === f.id)}</button>`).join("")}</div>
      <button class="btn ghost small" id="tryfx" style="margin-top:12px">Try the one in use</button>`;
    if (tab === "club") {
      const opt = (k, list, cur) => `<div class="opts">${list.map(([id, name, price]) => `<button class="opt ${cur === id ? "on" : ""}" data-k="${k}" data-id="${id}" data-price="${price}" data-name="${esc(name)}">${k === "shape" ? Shop.crest(Object.assign({}, S.club, { shape: id }), 30) : k === "pattern" ? Shop.crest(Object.assign({}, S.club, { pattern: id }), 30) : Shop.crest(Object.assign({}, S.club, { emblem: id }), 30)}<small>${name}${has(k, id) ? "" : `<em>${COIN}${price}</em>`}</small></button>`).join("")}</div>`;
      const sw = (which) => `<div class="swatches">${Shop.COLOURS.map(([c, price]) => `<button class="swatch ${S.club[which] === c ? "on" : ""}" data-k="colour" data-which="${which}" data-id="${c}" data-price="${price}" data-name="that colour" style="background:${c}" aria-label="${c}${price && !has("colour", c) ? `, ${price} coins` : ""}">${price && !has("colour", c) ? `<em>${price}</em>` : ""}</button>`).join("")}</div>`;
      body = `<section class="card club-card"><div class="club-top">${Shop.crest(S.club, 72)}<div><label class="field"><span>Club name</span><input id="cn" maxlength="24" value="${esc(S.club.name)}" placeholder="Your club's name"></label>
          <label class="field"><span>Short name (3 letters)</span><input id="cs" maxlength="3" value="${esc(S.club.short)}" placeholder="ABC"></label></div></div></section>
        <h3 class="sub-h">Main colour</h3>${sw("c1")}<h3 class="sub-h">Second colour</h3>${sw("c2")}
        <h3 class="sub-h">Shape</h3>${opt("shape", Shop.SHAPES, S.club.shape)}<h3 class="sub-h">Pattern</h3>${opt("pattern", Shop.PATTERNS, S.club.pattern)}<h3 class="sub-h">Badge</h3>${opt("emblem", Shop.EMBLEMS, S.club.emblem)}
        <p class="muted small">The name's free to change. Colours, shapes, patterns and badges with a price are yours for good once bought.</p>`;
    }
    view.innerHTML = `
      <header class="top"><a class="icon-btn back" href="#/you" aria-label="Back">${ICON.back}</a><h1>Shop</h1>${coinPill()}</header>
      <p class="muted">Earn coins by playing: the value of every piece you take, plus 50 for a win, 30 for a draw and 10 for a loss. Awards, the daily challenge, the league and the cup pay out too.</p>
      <div class="seg" id="tabs">${[["board", "Boards"], ["pieces", "Pieces"], ["club", "Your club"], ["wins", "Win effects"]].map(([k, t]) => `<button aria-pressed="${tab === k}" data-t="${k}">${t}</button>`).join("")}</div>
      ${tab === "board" || tab === "pieces" ? `<div class="board-wrap shop-prev"><div id="prev"></div></div>` : ""}
      ${body}`;
    if ($("#prev")) { const b = new Board($("#prev"), { coords: false }); b.position(new Position("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3").board); }
    $("#tabs").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (b) location.replace("#/shop/" + b.dataset.t); });
    view.querySelectorAll(".item").forEach(el => el.addEventListener("click", async () => {
      const k = el.dataset.k, id = el.dataset.id;
      const item = (k === "board" ? Shop.BOARDS : k === "pieces" ? Shop.PIECES : Shop.FX).find(x => x.id === id);
      if (!(await buy(k, id, item.price, item.name))) return;
      if (k === "board") S.settings.theme = id; else if (k === "pieces") S.settings.pieces = id; else S.settings.fx = id;
      save(); applyLook(); shop(tab);
      if (k === "fx") later(150, () => Shop.celebrate(id === "topple" ? "none" : id, [S.club.c1, S.club.c2]));
    }));
    if ($("#tryfx")) $("#tryfx").addEventListener("click", () => Shop.celebrate(S.settings.fx === "topple" ? "confetti" : S.settings.fx, [S.club.c1, S.club.c2]));
    if (tab === "club") {
      $("#cn").addEventListener("change", e => { S.club.name = e.target.value.trim().slice(0, 24); save(); });
      $("#cs").addEventListener("change", e => { S.club.short = e.target.value.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase(); save(); shop("club"); });
      view.querySelectorAll(".opt, .swatch").forEach(el => el.addEventListener("click", async () => {
        const k = el.dataset.k, id = el.dataset.id;
        if (!(await buy(k, id, +el.dataset.price, el.dataset.name))) return;
        if (k === "colour") S.club[el.dataset.which] = id; else S.club[k] = id;
        save(); shop("club");
      }));
    }
  }

  /* ---------- awards ---------- */
  function awardsPage() {
    const got = Rewards.AWARDS.filter(a => S.awards[a.id]).length;
    view.innerHTML = `
      <header class="top"><a class="icon-btn back" href="#/you" aria-label="Back">${ICON.back}</a><h1>Awards</h1>${coinPill()}</header>
      <p class="muted">${got} of ${Rewards.AWARDS.length} so far. Each one pays coins the moment you earn it.</p>
      <ul class="awards">${Rewards.AWARDS.map(a => `<li class="${S.awards[a.id] ? "got" : ""}"><span class="aw">${MEDAL}</span><span><b>${esc(a.name)}</b><small>${esc(a.desc)}${S.awards[a.id] ? ` Earned ${new Date(S.awards[a.id]).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}.` : ""}</small></span><span class="meta">${COIN}${a.coins}</span></li>`).join("")}</ul>`;
  }

  /* ---------- your mistakes, back as puzzles ---------- */
  function mistakes() {
    focusMode(true);
    const due = Rewards.dueMistakes(S);
    const open = S.mist.filter(m => !m.fixed), fixed = S.mist.filter(m => m.fixed).length;
    if (!due.length) {
      const next = open.slice().sort((a, b) => a.due - b.due)[0];
      const when = next ? Math.max(1, Math.round((next.due - Date.now()) / 36e5)) : 0;
      view.innerHTML = `<div class="lhead"><a class="icon-btn" href="#/practice" aria-label="Back to Practice">${ICON.back}</a><h1>Your mistakes<small>${open.length} on the go, ${fixed} fixed</small></h1></div>
        <section class="card empty"><h2>${open.length ? "All done for now" : S.history.length ? "Nothing to fix yet" : "Play a game first"}</h2>
        <p class="muted">${open.length ? `The next one comes back in about ${when < 24 ? when + " hour" + (when === 1 ? "" : "s") : Math.round(when / 24) + " day" + (Math.round(when / 24) === 1 ? "" : "s")}. Coming back to them later is what makes them stick.` : S.history.length ? "When a review finds a move that cost you, it turns up here as a puzzle." : "Finish a game against the computer and the moves that cost you will turn up here."}</p>
        <a class="btn" href="#/play">Play a game</a></section>`;
      return;
    }
    const m = due[0];
    const TAGS = { "missed-mate": "There was a checkmate on.", "allowed-mate": "That let them set up a checkmate.", hung: "It left a piece where it could be taken.", "missed-free": "There was a free piece to take.", blunder: "It was a big mistake.", mistake: "It cost you.", inaccuracy: "There was something better." };
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="#/practice" aria-label="Back to Practice">${ICON.back}</a><h1>Your mistakes<small>${due.length} to do. ${fixed} fixed so far</small></h1></div>
      ${coachHTML()}
      <div class="board-wrap" id="bw"><div id="bd"></div></div>
      <div class="controls" id="ctl"><button class="btn ghost small" data-a="hint">Hint</button><span class="grow"></span><button class="btn ghost small" data-a="skip">Skip</button></div>`;
    const pos = new Position(m.fen), board = new Board($("#bd"), { flip: m.color === "b", coords: S.settings.coords });
    let first = true, hints = 0, done = false;
    board.position(pos.board); board.marks({ check: checkSq(pos) });
    const ask = `Against ${esc(m.opp || "the computer")} you played <b>${esc(m.san)}</b> here. ${TAGS[m.tag] || ""} Find a better move${m.box ? ` (round ${m.box + 1} of 3)` : ""}.`;
    say(ask);
    const ctl = $("#ctl");
    ctl.addEventListener("click", e => {
      const a = (e.target.closest("[data-a]") || {}).dataset;
      if (!a || !a.a) return;
      if (a.a === "next" || a.a === "skip") { if (a.a === "skip") { m.due = Date.now() + 10 * 6e4; save(); } return mistakes(); }
      if (a.a === "hint" && !done) {
        hints++; first = false;
        const b = pos.find(m.best);
        if (hints === 1) { board.marks({ hint: [b.from], check: checkSq(pos) }); say(ask, `Try something with your ${NAME[typeOf(pos.board[b.from])]} on ${sqName(b.from)}.`); }
        else board.marks({ arrows: [[b.from, b.to]], check: checkSq(pos) });
      }
    });
    board.set({
      movable: sq => !done && pos.board[sq] && colorOf(pos.board[sq]) === pos.turn,
      targets: sq => unique(pos.moves(sq).map(x => x.to)),
      onIllegal: (from, to) => say(ask, Coach.whyNot(pos, from, to), "bad"),
      onMove: async (from, to, dragged) => {
        const cands = pos.moves(from).filter(x => x.to === to);
        let mv = cands[0];
        if (cands.length > 1) { const p = await pickPromo($("#bw"), pos.turn); mv = cands.find(x => typeOf(x.promo) === p); }
        const u = sqName(mv.from) + sqName(mv.to) + (mv.promo ? typeOf(mv.promo) : "");
        if (u === m.played && !first) { /* same slip again */ }
        const r = Rewards.mistakeCheck(pos, u);
        pos.make(mv); moveSound(pos, mv);
        board.position(pos.board, dragged ? null : animFor(mv)); board.marks({ last: [mv.from, mv.to], check: checkSq(pos) });
        if (r.ok) {
          done = true; Sound.good();
          const out = Rewards.mistakeResult(m, first);
          S.counts.fixes++;
          if (first) earn(5, "mistake fixed");
          save();
          say(`${u === m.best ? "That's the one." : "That works too."} ${out === "fixed" ? "Third time right: this one's fixed for good." : out === "later" ? `It'll come back ${m.box === 1 ? "tomorrow" : "in a few days"} to check it's stuck.` : "You got there. It'll come round again in a few minutes."}`, "", "good");
          ctl.innerHTML = `<span class="grow"></span><button class="btn" data-a="next">Next</button>`;
          happened({ type: "fix" });
          return;
        }
        Sound.bad(); first = false;
        say(ask, u === m.played ? "That's what you played in the game. Something else." : "Not that one. Have another look: checks, captures, threats.", "bad");
        later(1300, () => { pos.undo(); board.position(pos.board, [[mv.to, mv.from]]); board.marks({ check: checkSq(pos) }); });
      }
    });
  }

  /* ---------- Practice ---------- */
  const SETS = { mate: { title: "Checkmate in one", list: Puzzles.MATE, goal: { mate: true }, ask: "White to move. Find the checkmate.", icon: "Q" },
    mate2: { title: "Checkmate in two", list: Puzzles.MATE2, mateIn: 2, ask: "White to move. Force mate in two: you move, they reply, you checkmate.", icon: "R" },
    win: { title: "Win material", list: Puzzles.WIN, goal: { win: 2 }, ask: "White to move. Find the capture that comes out ahead.", icon: "N" } };

  function practice() {
    const best = S.practice.sq;
    view.innerHTML = `
      <header class="top"><h1>Practice</h1>${coinPill()}</header>
      ${mistakesTile()}
      ${Object.entries(SETS).map(([k, s]) => `<a class="tile" href="#/puzzle/${k}"><span class="ic">${Pieces.svg(s.icon)}</span><span><b>${s.title}</b><small>${{ mate: "Find the move that ends the game.", mate2: "Set it up, let them reply, then finish. The computer defends as well as it can.", win: "Spot the capture that wins points without losing more back." }[k]}</small></span><span class="meta">${(S.practice[k] || []).length}/${s.list.length}</span></a>`).join("")}
      <a class="tile" href="#/squares"><span class="ic">${Pieces.svg("P")}</span><span><b>Find the square</b><small>Twenty squares against the clock.</small></span><span class="meta">${best.off ? best.off.toFixed(1) + "s" : best.on ? best.on.toFixed(1) + "s" : ""}</span></a>
      <p class="muted">Puzzles you've solved stay ticked off. You can go back through them any time.</p>`;
  }

  function mistakesTile() {
    const open = S.mist.filter(m => !m.fixed), due = Rewards.dueMistakes(S).length;
    return `<a class="tile ${due ? "hot" : ""}" href="#/mistakes"><span class="ic">${Pieces.svg("K")}</span><span><b>Your mistakes</b><small>${open.length ? "Slips from your own games, back as puzzles. Get each one right three times, spread over a few days, and it's fixed." : "Once you've finished a game, the moves that cost you come back here as puzzles."}</small></span><span class="meta">${due ? `${due} to do` : open.length ? "All done for now" : ""}</span></a>`;
  }

  function puzzle(kind) {
    const set = SETS[kind];
    if (!set) return go("#/practice");
    focusMode(true);
    S.practice[kind] = S.practice[kind] || [];
    let idx = Math.max(0, set.list.findIndex((_, i) => !S.practice[kind].includes(i)));
    let left = 0;
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="#/practice" aria-label="Back to Practice">${ICON.back}</a><h1>${set.title}<small id="pz-n"></small></h1></div>
      ${coachHTML()}
      <div class="board-wrap" id="bw"><div id="bd"></div></div>
      <div class="controls" id="ctl"></div>`;
    const wrap = $("#bw");
    const board = new Board($("#bd"), { coords: S.settings.coords });
    let pos, done, hints, busy;
    const ctl = $("#ctl");
    window.__cur = { get pos() { return pos; } };
    function load() {
      const z = set.list[idx];
      pos = new Position(z.fen); (z.play || []).forEach(m => pos.play(m));
      done = false; hints = 0; busy = false; left = set.mateIn || 1;
      $("#pz-n").textContent = `Puzzle ${idx + 1} of ${set.list.length}${S.practice[kind].includes(idx) ? ". Solved before" : ""}`;
      const h = pos.hist[pos.hist.length - 1];
      board.position(pos.board); board.marks({ last: h ? [h.m.from, h.m.to] : [], check: checkSq(pos) });
      say(set.ask);
      buttons();
    }
    function buttons() {
      ctl.innerHTML = `<button class="btn ghost small" data-a="prev" ${idx ? "" : "disabled"}>Previous</button><button class="btn ghost small" data-a="hint">Hint</button><span class="grow"></span>${done ? `<button class="btn" data-a="next">${idx < set.list.length - 1 ? "Next puzzle" : "Back to Practice"}</button>` : `<button class="btn ghost small" data-a="skip" ${idx < set.list.length - 1 ? "" : "disabled"}>Skip</button>`}`;
    }
    ctl.addEventListener("click", e => {
      const a = (e.target.closest("[data-a]") || {}).dataset;
      if (!a || !a.a) return;
      if (a.a === "prev" && idx > 0) { idx--; load(); }
      if ((a.a === "next" || a.a === "skip")) { if (idx < set.list.length - 1) { idx++; load(); } else go("#/practice"); }
      if (a.a === "hint" && !done) {
        hints++;
        if (hints === 1) say(set.ask, set.list[idx].tip);
        else if (set.mateIn) { const r = Chess.findMate(pos, left, 3000); if (r.n) board.marks({ arrows: [[r.line[0].from, r.line[0].to]], check: checkSq(pos) }); }
        else { const s = Coach.solutions(pos, set.goal)[0]; board.marks({ arrows: [[s.from, s.to]], check: checkSq(pos) }); }
      }
    });
    board.set({
      movable: sq => !done && !busy && pos.board[sq] && colorOf(pos.board[sq]) === pos.turn,
      targets: sq => unique(pos.moves(sq).map(m => m.to)),
      onIllegal: (from, to) => say(set.ask, Coach.whyNot(pos, from, to), "bad"),
      onMove: async (from, to, dragged) => {
        const cands = pos.moves(from).filter(m => m.to === to);
        let m = cands[0];
        if (cands.length > 1) { const p = await pickPromo(wrap, pos.turn); m = cands.find(x => typeOf(x.promo) === p); }
        if (set.mateIn) {
          return mateStep(pos, m, left, dragged, {
            board, say: (t, cls) => say(set.ask, t, cls), good: () => { left--; }, wrong: () => Sound.bad(), setBusy: b => { busy = b; },
            solved: () => { done = true; Sound.win(); if (!S.practice[kind].includes(idx)) { S.practice[kind].push(idx); S.counts.pz++; save(); } say("Checkmate!", "Solved.", "good"); buttons(); happened({ type: "puzzle", kind }); }
          });
        }
        const res = Coach.checkGoal(pos, m, set.goal);
        pos.make(m); moveSound(pos, m);
        board.position(pos.board, dragged ? null : animFor(m)); board.marks({ last: [m.from, m.to], check: checkSq(pos) });
        if (res.ok) {
          done = true; Sound.good();
          if (!S.practice[kind].includes(idx)) { S.practice[kind].push(idx); S.counts.pz++; save(); }
          say(kind === "mate" ? "Checkmate!" : "That wins material.", "Solved.", "good");
          happened({ type: "puzzle", kind });
          buttons();
          return;
        }
        Sound.bad(); busy = true;
        const arrows = res.back ? [[res.back.from, res.back.to, "bad"]] : [];
        board.marks({ last: [m.from, m.to], check: checkSq(pos), arrows });
        say(set.ask, res.why === "stalemate" ? "That's stalemate, a draw. Try again." : res.why === "check-not-mate" ? "Check, but not mate: they can get out. Try again." : res.why === "win-protected" ? "That one's protected, so you'd lose it back. Try again." : res.why === "win-nocapture" ? "That doesn't capture anything." : "Not quite. Try again.", "bad");
        later(arrows.length ? 2000 : 1200, () => { pos.undo(); busy = false; board.position(pos.board, [[m.to, m.from]]); const h = pos.hist[pos.hist.length - 1]; board.marks({ last: h ? [h.m.from, h.m.to] : [], check: checkSq(pos) }); });
      }
    });
    load();
  }

  function squares() {
    focusMode(true);
    let labels = false, list = [], k = 0, t0 = 0, slips = 0, timer = null, running = false;
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="#/practice" aria-label="Back to Practice">${ICON.back}</a><h1>Find the square<small>Twenty squares, as fast as you can</small></h1></div>
      ${coachHTML()}
      <div class="board-wrap" id="bw"><div id="bd"></div></div>
      <div class="controls" id="ctl"></div>`;
    const board = new Board($("#bd"), { coords: labels });
    board.position(new Array(64).fill(null));
    const best = () => S.practice.sq[labels ? "on" : "off"];
    const ctl = $("#ctl");
    function idle(msg) {
      running = false; clearInterval(timer);
      say(msg || `Tap each square I name. ${best() ? `Your best ${labels ? "with" : "without"} labels is ${best().toFixed(1)} seconds.` : "Labels are off, so count from the corners: a1 is bottom-left."}`);
      ctl.innerHTML = `<label class="switch" style="border:0;flex:1"><span>Show labels</span><input type="checkbox" id="lab" ${labels ? "checked" : ""}></label><button class="btn" id="go">Start</button>`;
      $("#lab").addEventListener("change", e => { labels = e.target.checked; board.set({ coords: labels }); idle(); });
      $("#go").addEventListener("click", start);
    }
    function start() {
      const all = Array.from({ length: 64 }, (_, i) => i);
      list = []; while (list.length < 20) { const q = all.splice(Math.floor(Math.random() * all.length), 1)[0]; list.push(q); }
      k = 0; slips = 0; t0 = Date.now(); running = true;
      ctl.innerHTML = `<span class="timer" id="tm">0.0</span><span class="info" id="cnt"></span>`;
      timer = setInterval(() => { const el = $("#tm"); if (el) el.textContent = ((Date.now() - t0) / 1000).toFixed(1); }, 100);
      onLeave(() => clearInterval(timer));
      ask();
    }
    const ask = () => { say(`Tap <b>${sqName(list[k])}</b>`); const c = $("#cnt"); if (c) c.textContent = `${k + 1} of 20`; };
    board.set({ onTap: sq => {
      if (!running) return;
      if (sq === list[k]) {
        board.flash(sq, "good"); Sound.move(); k++;
        if (k >= list.length) {
          const t = (Date.now() - t0) / 1000 + slips * 2, key = labels ? "on" : "off", prev = S.practice.sq[key];
          const rec = !prev || t < prev;
          if (rec) { S.practice.sq[key] = t; save(); Sound.win(); } else Sound.good();
          happened({ type: "squares", t });
          idle(`${t.toFixed(1)} seconds${slips ? ` (including ${slips * 2}s for ${slips} wrong tap${slips > 1 ? "s" : ""})` : ""}. ${rec ? "That's your best yet." : `Your best is ${prev.toFixed(1)}.`}`);
        } else ask();
      } else { slips++; board.flash(sq, "bad"); Sound.bad(); say(`Tap <b>${sqName(list[k])}</b>`, `That's ${sqName(sq)}. Wrong taps add 2 seconds.`, "bad"); }
    } });
    idle();
  }

  /* ---------- You: rating, skills, goals and your games ---------- */
  function you() {
    const H = S.history, sk = skills(), R = S.rating.r, rk = rankOf(R), next = RANKS[rk + 1];
    const res = { w: "Won", l: "Lost", d: "Draw" };
    const date = iso => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const goalRecord = k => { const g = GOALS.find(x => x.k === k); return H.filter(h => h.an).slice(-5).map(h => g.test(h.an)); };
    const weak = sk.list.filter(x => x.v !== null && x.v < 75).sort((a, b) => a.v - b.v).slice(0, 2);
    // a nudge on which opponent to play next, from the last five games at your usual level
    const recent = H.filter(h => h.level === S.level).slice(-5), wins = recent.filter(h => h.result === "w").length, losses = recent.filter(h => h.result === "l").length;
    const lvNote = recent.length >= 3 && wins >= 3 && LEVELS[S.level] ? `You're beating ${LEVELS[S.level - 1].name} most games. Time to try ${LEVELS[S.level].name}.`
      : recent.length >= 4 && losses >= 4 && S.level > 1 ? `${LEVELS[S.level - 1].name} is winning most of your games. A few against ${LEVELS[S.level - 2].name} while you work on the points below won't hurt.` : "";
    view.innerHTML = `
      <header class="top"><h1>You</h1>${coinPill()}</header>
      <section class="rank card">
        <div class="rank-ic">${Pieces.svg(RANKS[rk][2])}</div>
        <div><div class="rank-n">${RANKS[rk][1]}</div><div class="rank-r">${R}<small> rating</small></div></div>
        ${next ? `<div class="rank-next"><div class="sk-bar"><i style="width:${Math.round(100 * (R - RANKS[rk][0]) / (next[0] - RANKS[rk][0]))}%"></i></div><small>${next[0] - R} to ${next[1]}</small></div>` : ""}
        <p class="muted">${H.length ? `Estimated from ${H.length} game${H.length > 1 ? "s" : ""} against the computer, on this app's own scale.${H.length < 10 ? " It settles down after about 10 games." : ""}` : "Your rating starts at 400 and moves with every game you finish against the computer."}</p>
      </section>
      ${youExtras()}
      ${!H.length ? `<section class="card empty"><h2>Your profile builds as you play</h2><p class="muted">Finish a game against the computer and I'll review it: who was ahead, your best and worst moves, and a rating. After a few games you'll see your strengths and what to work on.</p><a class="btn" href="#/play">Play a game</a></section>` : `
      ${H.length >= 2 ? `<h2 class="section-h">Rating</h2><div class="card chart-card"><div id="rc"></div></div>` : ""}
      <h2 class="section-h">Strengths and weak spots</h2>
      <div class="card">${sk.list.map(x => `<div class="skill"><div class="sk-top"><span>${x.name}</span>${x.v === null ? `<span class="muted">Not enough yet</span>` : `<b>${x.v}</b>`}</div>
        <div class="sk-bar" role="img" aria-label="${x.name}: ${x.v === null ? "not enough games yet" : x.v + " out of 100"}"><i style="width:${x.v || 0}%"></i></div><small>${x.about}</small></div>`).join("")}
        <p class="muted small">From your last ${sk.games} reviewed game${sk.games === 1 ? "" : "s"}. Scores are out of 100.</p></div>
      <h2 class="section-h">What to work on</h2>
      ${weak.length || lvNote ? "" : `<div class="card"><p>Nothing stands out as a weak spot right now. ${LEVELS[S.level] ? `Try ${LEVELS[S.level].name} for a tougher game.` : "Keep playing Vera, and try to raise your accuracy."}</p></div>`}
      ${lvNote ? `<div class="card fix"><p>${esc(lvNote)}</p><a class="btn small" href="#/play">Play</a></div>` : ""}
      ${weak.map(x => `<div class="card fix"><h3>${x.name}: ${x.v}</h3><p>${FIX[x.k].text}</p><div class="row">${FIX[x.k].links.map(([h, t]) => `<a class="btn ghost small" href="${h}">${t}</a>`).join("")}</div></div>`).join("")}`}
      <h2 class="section-h">Goals</h2>
      <p class="muted">Pick up to three. I'll remind you at the start of each game and check them in every review.</p>
      <div class="goals" id="goals">${GOALS.map(g => { const on = S.goals.includes(g.k), rec = goalRecord(g.k); return `<button class="goal" aria-pressed="${on}" data-g="${g.k}"><span>${g.name}</span>${on && rec.length ? `<span class="dots" aria-label="Last ${rec.length} games: ${rec.filter(Boolean).length} hit">${rec.map(x => `<i class="${x ? "hit" : "miss"}">${x ? "✓" : "✗"}</i>`).join("")}</span>` : ""}</button>`; }).join("")}</div>
      ${H.length ? `<h2 class="section-h">Your games</h2>
      <ul class="games">${H.slice().reverse().map(h => `<li><a href="#/review/${h.id}"><span class="res ${h.result}">${res[h.result]}</span><span><b>${esc(oppName(h))}</b><small>${h.comp === "league" ? "League. " : h.comp === "cup" ? "Cup. " : ""}${date(h.at)}. ${Math.ceil(h.moves.length / 2)} moves${h.reason === "resign" ? ", resigned" : ""}. Rating ${h.r}</small></span><span class="meta">${h.an ? h.an.accuracy + "%" : `<span class="muted">Reviewing</span>`}</span></a></li>`).join("")}</ul>` : ""}`;
    if ($("#rc")) ratingChart($("#rc"), S.rating.hist.filter(x => H.some(h => h.id === x.id)));
    $("#goals").addEventListener("click", e => {
      const b = e.target.closest("[data-g]"); if (!b) return;
      const k = b.dataset.g;
      if (S.goals.includes(k)) S.goals = S.goals.filter(x => x !== k);
      else if (S.goals.length < 3) S.goals.push(k);
      else { b.animate && b.animate([{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "none" }], 200); return; }
      save(); you();
    });
    Review.watch = (id, p, done) => { if (done && current === "you") you(); };
    onLeave(() => { Review.watch = null; });
  }

  /* ---------- your career: totals, records and who you've played ---------- */
  function careerPage() {
    const C = career(), lg = S.lg, pct = (a, n) => n ? Math.round(100 * a / n) + "%" : "–";
    const date = iso => iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
    const wdl = r => `${r.w}–${r.d}–${r.l}`, tot = r => r.w + r.d + r.l;
    const opps = Object.entries(C.opp).map(([name, o]) => Object.assign({ name }, o));
    const pick = (f, min) => opps.filter(o => f(o) >= (min || 1)).sort((a, b) => f(b) - f(a) || b.g - a.g)[0];
    const fav = pick(o => o.w), bogey = pick(o => o.l), most = pick(o => o.g);
    const rec = (k, v, sub) => `<li><span class="rk">${k}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ""}</li>`;
    const stat = (v, k, cls) => `<div class="cs ${cls || ""}"><b>${v}</b><small>${k}</small></div>`;
    const bar = r => { const n = tot(r) || 1; return `<span class="wdl-bar" role="img" aria-label="Won ${r.w}, drew ${r.d}, lost ${r.l}"><i class="w" style="width:${100 * r.w / n}%"></i><i class="d" style="width:${100 * r.d / n}%"></i><i class="l" style="width:${100 * r.l / n}%"></i></span>`; };
    const split = (name, r) => `<li><span>${name}</span>${bar(r)}<b>${wdl(r)}</b><small>${pct(r.w, tot(r))} won</small></li>`;
    const H = lg ? lg.hist : [], T = lg ? lg.trophies : [];
    const best = H.slice().sort((a, b) => a.div - b.div || a.pos - b.pos)[0];
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="#/you" aria-label="Back to You">${ICON.back}</a><h1>Your career<small>${C.g ? `Every game since ${date(C.first)}.` : "It starts with your first finished game."}</small></h1></div>
      ${!C.g ? `<section class="card empty"><h2>Nothing in the book yet</h2><p class="muted">Finish a game against the computer and your records start here: wins, runs, biggest scalps and who you beat most.</p><a class="btn" href="#/play">Play a game</a></section>` : `
      <div class="cs-grid">${stat(C.g, "games")}${stat(C.w, "won", "w")}${stat(C.d, "drawn", "d")}${stat(C.l, "lost", "l")}${stat(pct(C.w, C.g), "win rate")}${stat(C.peak, "highest rating")}</div>
      <h2 class="section-h">Records</h2>
      <ul class="card recs">
        ${C.bestWin ? rec("Biggest win", esc(C.bestWin.name), `Rated ${C.bestWin.r} when you were ${C.bestWin.myR}${C.bestWin.gap > 0 ? `, ${C.bestWin.gap} above you` : ""}. ${date(C.bestWin.at)}`) : rec("Biggest win", "Not yet", "Your first win goes here.")}
        ${C.quick ? rec("Quickest checkmate", `${C.quick.n} moves`, `Against ${esc(C.quick.name)}. ${date(C.quick.at)}`) : ""}
        ${rec("Best winning run", `${C.bestRun} in a row`, C.run > 1 ? `You're on ${C.run} right now.` : "")}
        ${C.long ? rec("Longest game", `${C.long.n} moves`, `${{ w: "A win", d: "A draw", l: "A loss" }[C.long.res]} against ${esc(C.long.name)}. ${date(C.long.at)}`) : ""}
        ${C.coins ? rec("Most coins from a game", `${C.coins.n}`, `Against ${esc(C.coins.name)}. ${date(C.coins.at)}`) : ""}
        ${rec("Checkmates delivered", `${C.mates}`, "")}
      </ul>
      <h2 class="section-h">Opponents</h2>
      <ul class="card recs">
        ${fav ? rec("Favourite opponent", esc(fav.name), `You've beaten them ${fav.w} time${fav.w === 1 ? "" : "s"} in ${fav.g} game${fav.g === 1 ? "" : "s"}.`) : ""}
        ${bogey ? rec("Bogey opponent", esc(bogey.name), `They've beaten you ${bogey.l} time${bogey.l === 1 ? "" : "s"} in ${bogey.g} game${bogey.g === 1 ? "" : "s"}.`) : ""}
        ${most ? rec("Most played", esc(most.name), `${most.g} game${most.g === 1 ? "" : "s"}: ${wdl(most)}.`) : ""}
        ${rec("Different opponents", `${opps.length}`, "")}
      </ul>
      <div class="card table-card"><h3>Head to head</h3><table class="h2h"><thead><tr><th>Opponent</th><th>P</th><th>W</th><th>D</th><th>L</th></tr></thead><tbody>
        ${opps.sort((a, b) => b.g - a.g || b.w - a.w).slice(0, 12).map(o => `<tr><td>${esc(o.name)}</td><td>${o.g}</td><td>${o.w}</td><td>${o.d}</td><td>${o.l}</td></tr>`).join("")}</tbody></table>
        ${opps.length > 12 ? `<p class="muted small">Your 12 most played, out of ${opps.length}.</p>` : ""}</div>
      <h2 class="section-h">How you've done</h2>
      <ul class="card splits">${split("As White", C.col.w)}${split("As Black", C.col.b)}${split("Friendlies", C.comp.friendly)}${split("League", C.comp.league)}${split("Cups", C.comp.cup)}</ul>
      <p class="muted small">Won–drawn–lost.</p>`}
      ${lg ? `<h2 class="section-h">League and cups</h2>
      <ul class="card recs">
        ${rec("Seasons finished", `${H.length}`, `Now in ${League.DIVS[League.myDiv(lg)]}, season ${lg.season}.`)}
        ${best ? rec("Best finish", `${ord(best.pos)} in ${League.DIVS[best.div]}`, `Season ${best.season}, ${best.pts} points.`) : ""}
        ${H.length ? rec("Promotions and relegations", `${H.filter(h => h.out === "up" || h.out === "champion").length} up, ${H.filter(h => h.out === "down").length} down`, "") : ""}
        ${rec("Trophies", `${T.length}`, T.length ? T.map(t => `${t.kind === "cup" ? League.cupName(t.cup).replace(/^The /, "") : League.DIVS[t.div]} (season ${t.season})`).join(", ") + "." : "The cabinet's empty for now.")}
        ${rec("Cup ties won", `${S.counts.cupTies || 0}`, S.counts.pens ? `${S.counts.pens} of them on penalties.` : "")}
      </ul>` : ""}`;
  }

  function youExtras() {
    const got = Rewards.AWARDS.filter(a => S.awards[a.id]).length, n = Rewards.streakNow(S), T = S.lg ? S.lg.trophies : [];
    return `<div class="you-row">
        <a class="mini-card" href="#/shop">${COIN}<b>${S.coins}</b><small>coins. Shop</small></a>
        <a class="mini-card" href="#/awards">${MEDAL}<b>${got}/${Rewards.AWARDS.length}</b><small>awards</small></a>
        <div class="mini-card">${FLAME}<b>${n}</b><small>day streak${S.streak.best > n ? `, best ${S.streak.best}` : ""}</small></div></div>
      <a class="tile" href="#/career"><span class="ic">${Pieces.svg("K")}</span><span><b>Your career</b><small>${(S.career && S.career.g) ? `${S.career.g} games, ${S.career.w} won. Records, runs and your favourite opponent.` : "Records, biggest wins and who you beat most."}</small></span><span class="meta">›</span></a>
      ${S.club.name ? `<a class="tile" href="#/shop/club"><span class="ic">${Shop.crest(S.club, 40)}</span><span><b>${esc(S.club.name)}</b><small>Your club. Change the colours, crest and badge in the shop.</small></span><span class="meta">›</span></a>` : ""}
      ${T.length ? `<h2 class="section-h">Trophy cabinet</h2><div class="trophies">${T.map(t => `<div class="trophy ${t.kind}">${ICON.league}<small>${t.kind === "cup" ? League.cupName(t.cup).replace(/^The /, "") : League.DIVS[t.div]}<br>Season ${t.season}</small></div>`).join("")}</div>` : ""}`;
  }

  /* ---------- reviewing one game ---------- */
  function review(id) {
    const g = S.history.find(h => h.id === id);
    if (!g) return go("#/you");
    focusMode(true);
    const opp = { name: oppName(g) };
    const resTxt = { w: "You won", l: `${opp.name} won`, d: "Draw" }[g.result] + ({ checkmate: " by checkmate", resign: ": you resigned", stalemate: " by stalemate", repetition: " by repetition", fifty: " by the 50-move rule", material: ": not enough pieces to mate" }[g.reason] || "");
    const head = `<div class="lhead"><a class="icon-btn" href="#/you" aria-label="Back">${ICON.back}</a><h1>You against ${esc(opp.name)}<small>${esc(resTxt)}. ${new Date(g.at).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</small></h1></div>`;
    if (!g.an) {
      view.innerHTML = `${head}<div class="card empty"><h2>Reviewing your game…</h2><p class="muted">I'm going through every move. It takes a few seconds.</p><div class="sk-bar big"><i id="rp" style="width:${Math.round(Review.running === id ? Review.progress * 100 : 0)}%"></i></div></div>`;
      analyse(id);
      Review.watch = (x, p, done) => { if (x !== id || current !== "review") return; if (done) review(id); else if ($("#rp")) $("#rp").style.width = Math.round(p * 100) + "%"; };
      onLeave(() => { Review.watch = null; });
      return;
    }
    const A = g.an, me = g.color;
    // every position in the game, for stepping through
    const P = [], p = new Position(g.start);
    P.push({ board: p.board.slice(), last: [], check: null, fen: p.fen() });
    const sans = [];
    for (const u of g.moves) { const m = p.find(u); sans.push({ san: p.san(m), text: Chess.describe(p, m), by: p.turn }); p.make(m); P.push({ board: p.board.slice(), last: [m.from, m.to], check: checkSq(p), fen: p.fen() }); }
    const noteAt = i => A.notes.find(n => n.ply === i - 1);
    const flagged = n => n && (n.cls === "blunder" || n.cls === "mistake" || n.cls === "inaccuracy" || n.tags.length);
    const key = A.notes.filter(n => n.cls === "blunder" || n.cls === "mistake" || n.tags.some(t => t === "missed-mate" || t === "allowed-mate" || t === "hung"));
    const count = c => A.notes.filter(n => n.cls === c).length;
    const goals = S.goals.map(k => GOALS.find(x => x.k === k)).filter(Boolean);
    const tagCount = t => A.notes.filter(n => n.tags.includes(t)).length;
    const focus = tagCount("hung") ? "safety" : tagCount("missed-mate") ? "finishing" : tagCount("missed-free") >= 2 ? "spotting" : (A.met.threats >= 2 && A.met.handled / A.met.threats < 0.6) ? "defence" : !A.met.castledAt ? "opening" : null;
    const CLS = { best: "Best move", good: "Good move", inaccuracy: "Inaccuracy", mistake: "Mistake", blunder: "Blunder" };
    const TAG = { "missed-mate": "You had a checkmate here!", "allowed-mate": "That let them checkmate you.", "hung": "It left a piece where it could be taken.", "missed-free": "There was a free piece to take." };
    view.innerHTML = `${head}
      <div class="stats">
        <div class="stat"><small>Accuracy</small><b>${A.accuracy}%</b></div>
        <div class="stat"><small>Best or good</small><b>${count("best") + count("good")}</b></div>
        <div class="stat"><small>Mistakes</small><b>${count("mistake") + count("inaccuracy")}</b></div>
        <div class="stat"><small>Blunders</small><b>${count("blunder")}</b></div>
      </div>
      <div class="card chart-card"><h3>Who was ahead</h3><p class="muted small">Above the line you were ahead, below it they were. Tap the graph to jump to a move.</p><div id="ec"></div>
        <div class="legend"><span><i class="lg-b"></i>Blunder</span><span><i class="lg-m"></i>Mistake</span><span><i class="lg-x"></i>Missed checkmate</span></div></div>
      <div class="board-wrap" id="bw"><div id="bd"></div></div>
      ${coachHTML()}
      <div class="controls replay"><button class="btn ghost small" data-r="first" aria-label="Start">⏮</button><button class="btn ghost small" data-r="prev" aria-label="Back one move">◀</button><button class="btn ghost small" data-r="next" aria-label="Forward one move">▶</button><button class="btn ghost small" data-r="last" aria-label="End">⏭</button><span class="grow"></span><button class="btn small" data-r="key" ${key.length ? "" : "disabled"}>Next key moment</button></div>
      <h2 class="section-h">Key moments</h2>
      ${key.length ? `<ul class="moments">${key.map(n => `<li><button data-ply="${n.ply + 1}"><span class="tag ${n.tags.includes("missed-mate") ? "x" : n.cls}">${n.tags.includes("missed-mate") ? "Missed mate" : CLS[n.cls] || "Slip"}</span><span>Move ${Math.floor(n.ply / 2) + 1}: you played ${esc(n.san)}. ${n.bestSan !== n.san ? `${esc(n.bestSan)} was better.` : ""}</span></button></li>`).join("")}</ul>` : `<p class="muted">No big mistakes in this one. Nice.</p>`}
      ${goals.length ? `<h2 class="section-h">Your goals</h2><ul class="goal-check">${goals.map(x => `<li class="${x.test(A) ? "hit" : "miss"}"><span>${x.test(A) ? "✓" : "✗"}</span>${x.name}</li>`).join("")}</ul>` : ""}
      ${focus ? `<h2 class="section-h">From this game</h2><div class="card fix"><p>${FIX[focus].text}</p><div class="row">${FIX[focus].links.map(([h, t]) => `<a class="btn ghost small" href="${h}">${t}</a>`).join("")}</div></div>` : ""}
      <div class="row" style="margin-top:18px"><a class="btn grow" href="#/play">Play again</a><a class="btn ghost grow" href="#/you">Your profile</a></div>`;
    const board = new Board($("#bd"), { flip: me === "b", coords: S.settings.coords });
    let i = 0;
    function show(k) {
      i = Math.max(0, Math.min(P.length - 1, k));
      evalChart($("#ec"), A.evals, A.notes, i, show);
      const n = noteAt(i), mv = sans[i - 1];
      if (i === 0) { board.position(P[0].board); board.marks({}); say("The start. Step through with the arrows, or jump to a key moment. I've marked the moves that mattered on the graph."); return; }
      const moveNo = Math.ceil(i / 2);
      if (mv.by === me && flagged(n)) {
        // show the position before your move: red is what you played, green is better
        const before = new Position(P[i - 1].fen), u = n.uci, b = n.bestUci;
        const pm = before.find(u), bm = before.find(b);
        board.position(P[i - 1].board);
        const arrows = [[pm.from, pm.to, "bad"]]; if (bm && n.bestSan !== n.san) arrows.push([bm.from, bm.to]);
        board.marks({ last: P[i - 1].last, check: P[i - 1].check, arrows });
        say(`Move ${moveNo}: you played <b>${esc(n.san)}</b>. <b>${CLS[n.cls]}.</b> ${n.tags.map(t => TAG[t]).filter(Boolean).join(" ")}${n.bestSan !== n.san ? ` Better was <b>${esc(n.bestSan)}</b> (green arrow).` : ""}<br><span class="muted">After your move, ${esc(evalWords(n.eval))}.</span>`);
      } else {
        board.position(P[i].board, [[P[i].last[0], P[i].last[1]]]);
        board.marks({ last: P[i].last, check: P[i].check });
        say(mv.by === me ? `Move ${moveNo}: you played <b>${esc(mv.san)}</b>. ${n ? CLS[n.cls] + "." : ""} <span class="muted">Now ${esc(evalWords(A.evals[i] || 0))}.</span>`
          : `Move ${moveNo}: ${esc(opp.name)} played <b>${esc(mv.san)}</b> (${esc(mv.text.charAt(0).toLowerCase() + mv.text.slice(1))}). <span class="muted">Now ${esc(evalWords(A.evals[i] || 0))}.</span>`);
      }
    }
    view.querySelector(".replay").addEventListener("click", e => {
      const b = e.target.closest("[data-r]"); if (!b) return;
      const r = b.dataset.r;
      if (r === "first") show(0); else if (r === "prev") show(i - 1); else if (r === "next") show(i + 1); else if (r === "last") show(P.length - 1);
      else if (r === "key") { const nx = key.find(n => n.ply + 1 > i) || key[0]; if (nx) show(nx.ply + 1); }
    });
    view.querySelector(".moments") && view.querySelector(".moments").addEventListener("click", e => { const b = e.target.closest("[data-ply]"); if (b) { show(+b.dataset.ply); window.scrollTo({ top: $("#ec").getBoundingClientRect().top + scrollY - 20, behavior: "smooth" }); } });
    window.__review = { show, get i() { return i; } };
    show(key.length ? key[0].ply + 1 : 0);
  }

  /* ---------- the pieces guide ---------- */
  function pieces() {
    const P = [
      ["K", "King", "Priceless", "One square in any direction. He can't move onto a square where he'd be attacked, and once in a game he can castle. Lose him to checkmate and the game's over.", "8/8/8/8/3K4/8/8/8 w - - 0 1", "d4"],
      ["Q", "Queen", "9 points", "Any distance in a straight line or diagonal. The strongest piece by a long way.", "8/8/8/8/3Q4/8/8/8 w - - 0 1", "d4"],
      ["R", "Rook", "5 points", "Any distance up, down, left or right. Strongest on open files with nothing in the way.", "8/8/8/8/3R4/8/8/8 w - - 0 1", "d4"],
      ["B", "Bishop", "3 points", "Any distance diagonally. Each bishop stays on one colour all game.", "8/8/8/8/3B4/8/8/8 w - - 0 1", "d4"],
      ["N", "Knight", "3 points", "An L shape: two squares one way, then one to the side. The only piece that jumps over others.", "8/8/8/8/3N4/8/8/8 w - - 0 1", "d4"],
      ["P", "Pawn", "1 point", "Forward one square, or two on its first move. Captures one square diagonally forward. Becomes a queen (or anything else) at the far end.", "8/8/8/3p1p2/8/8/4P3/8 w - - 0 1", "e2"]
    ];
    view.innerHTML = `
      <header class="top"><h1>Pieces</h1></header>
      ${P.map(([p, n, v, d], i) => `<article class="piece-card"><div class="ic">${Pieces.svg(p)}</div><div><h3>${n} <span>${v}</span></h3><p>${d}</p></div><div class="demo"><div id="pd${i}"></div></div></article>`).join("")}
      <h2 class="section-h">The rules on one page</h2>
      <ul class="rules">
        <li>White moves first, then you take turns. You can't pass.</li>
        <li>You capture by moving onto an enemy piece. You can't jump over pieces, except with a knight.</li>
        <li><b>Check</b>: your king is attacked. You must get out of it straight away by moving, blocking or capturing.</li>
        <li><b>Checkmate</b>: in check with no way out. That's a win.</li>
        <li><b>Stalemate</b>: not in check, but no legal moves. That's a draw.</li>
        <li><b>Castling</b>: king two squares towards a rook, rook hops over. Only if neither has moved, nothing's between them, and the king isn't in, passing through or landing in check.</li>
        <li><b>Promotion</b>: a pawn reaching the far end becomes a queen, rook, bishop or knight.</li>
        <li><b>En passant</b>: if a pawn moves two squares and lands beside your pawn, you can take it as if it had moved one, but only straight away.</li>
        <li>Other draws: agreement, the same position three times, 50 moves each with no capture or pawn move, or not enough pieces left to checkmate.</li>
      </ul>`;
    P.forEach(([, , , , fen, sq], i) => {
      const b = new Board($("#pd" + i), { coords: false });
      const p = new Position(fen), from = sqIdx(sq), m = { dots: [], caps: [], hl: [from] };
      p.moves(from).forEach(mv => (p.board[mv.to] ? m.caps : m.dots).push(mv.to));
      b.position(p.board); b.marks(m);
    });
  }

  /* ---------- settings and patch notes ---------- */
  function settings() {
    const v = Notes.PATCH[0].v;
    view.innerHTML = `
      <header class="top"><a class="icon-btn back" href="#/" aria-label="Back">${ICON.back}</a><h1>Settings</h1></header>
      <h2 class="section-h">Board style</h2>
      <div class="seg owned-seg" id="th">${Shop.BOARDS.filter(b => S.owned.board.includes(b.id)).map(b => `<button aria-pressed="${S.settings.theme === b.id}" data-t="${b.id}">${b.name}</button>`).join("")}</div>
      <p class="muted small">More boards, piece sets and win effects in the <a href="#/shop">shop</a>.</p>
      <div class="board-wrap" style="width:min(100%,220px);margin-top:14px"><div id="prev"></div></div>
      <h2 class="section-h">Options</h2>
      <label class="switch"><span>Square labels<small>Letters and numbers round the edge of the board.</small></span><input type="checkbox" id="co" ${S.settings.coords ? "checked" : ""}></label>
      <label class="switch"><span>Sound</span><input type="checkbox" id="so" ${S.settings.sound ? "checked" : ""}></label>
      <h2 class="section-h">About</h2>
      <a class="tile" href="#/notes"><span class="ic">${Pieces.svg("B")}</span><span><b>What's new</b><small>Patch notes for every version.</small></span><span class="meta">v${v}${IN_APP ? "" : ""}</span></a>
      ${IN_APP ? `<button class="tile" style="width:100%;border:0;text-align:left;cursor:pointer" id="upd"><span class="ic">${Pieces.svg("R")}</span><span><b>Check for updates</b><small>The app checks by itself each time it opens.</small></span><span class="meta">v${esc(window.AndroidApp.version())}</span></button>`
        : `<button class="tile" style="width:100%;border:0;text-align:left;cursor:pointer" id="apk"><span class="ic">${Pieces.svg("R")}</span><span><b>Get the Android app</b><small>Works with no signal and keeps itself up to date.</small></span><span class="meta"></span></button>`}
      <p class="muted">The lessons, puzzles and computer opponent were written by Claude, Anthropic's AI. Your progress is saved on this device only.</p>
      <button class="btn ghost" id="reset" style="margin-top:8px">Reset all progress</button>`;
    const b = new Board($("#prev"), { coords: S.settings.coords });
    b.position(new Position(Course.START).board);
    $("#th").addEventListener("click", e => { const x = e.target.closest("[data-t]"); if (!x) return; S.settings.theme = x.dataset.t; save(); applyLook(); $("#th").querySelectorAll("button").forEach(y => y.setAttribute("aria-pressed", y === x)); });
    $("#co").addEventListener("change", e => { S.settings.coords = e.target.checked; b.set({ coords: e.target.checked }); save(); });
    $("#so").addEventListener("change", e => { S.settings.sound = e.target.checked; save(); if (e.target.checked) Sound.good(); });
    if ($("#upd")) $("#upd").addEventListener("click", () => window.AndroidApp.checkUpdates());
    if ($("#apk")) $("#apk").addEventListener("click", async () => {
      const meta = $("#apk .meta"); meta.textContent = "Finding it…";
      try {
        const r = await fetch("https://api.github.com/repos/russjcoles-hue/CI/releases?per_page=50");
        const rel = (await r.json()).filter(x => /^chess-v/.test(x.tag_name))[0];
        const a = rel && rel.assets.find(x => /\.apk$/.test(x.name));
        if (a) { location.href = a.browser_download_url; meta.textContent = rel.tag_name.replace("chess-", ""); return; }
      } catch (e) {}
      meta.textContent = ""; location.href = "https://github.com/russjcoles-hue/CI/releases";
    });
    $("#reset").addEventListener("click", async () => {
      if (await sheet("Reset all progress?", "This clears your lessons, stars, puzzles and saved game on this device. Settings stay.", [{ label: "Reset", value: true }, { label: "Cancel", ghost: true, value: false }])) {
        Object.assign(S, fresh(), { settings: S.settings }); save(); go("#/");
      }
    });
  }

  function notes() {
    view.innerHTML = `
      <header class="top"><a class="icon-btn back" href="#/settings" aria-label="Back">${ICON.back}</a><h1>What's new</h1></header>
      <div class="notes">${Notes.PATCH.map(p => `<section><h3>v${esc(p.v)}: ${esc(p.title)} <small>${esc(p.date)}</small></h3><p>${esc(p.sum)}</p>
        ${[["major", "Major"], ["minor", "Minor"], ["small", "Insignificant"]].filter(([k]) => p[k] && p[k].length).map(([k, t]) => `<h4>${t}</h4><ul>${p[k].map(x => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}</section>`).join("")}</div>`;
  }

  Board.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  Board.lines = S.helpers.lines;
  route();
  S.history.filter(h => !h.an).forEach(h => analyse(h.id));
})();
