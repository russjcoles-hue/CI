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
  const fresh = () => ({ v: 1, done: {}, settings: { sound: true, coords: true, theme: "wood" }, helpers: { dots: true, warn: true, threats: true },
    level: 1, color: "w", game: null, stats: {}, practice: { mate: [], win: [], sq: {} } });
  const S = (() => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d && d.v === 1) { const f = fresh(); return Object.assign(f, d, { settings: Object.assign(f.settings, d.settings), helpers: Object.assign(f.helpers, d.helpers), practice: Object.assign(f.practice, d.practice) }); }
    } catch (e) {}
    return fresh();
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  document.body.dataset.theme = S.settings.theme;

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
    back: `<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>`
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
  const AI = (() => {
    let worker = null, n = 0;
    const waiting = {};
    try {
      worker = new Worker("js/ai-worker.js");
      worker.onmessage = e => { const w = waiting[e.data.id]; delete waiting[e.data.id]; if (w) w.done(e.data); };
      worker.onerror = () => { worker = null; Object.keys(waiting).forEach(k => { const w = waiting[k]; delete waiting[k]; w.done(local(w.pos, w.level)); }); };
    } catch (e) { worker = null; }
    function local(pos, level) { const c = new Position(pos.fen()); c.keys = pos.keys.slice(); const m = Chess.computerMove(c, level); return { from: m.from, to: m.to, promo: m.promo }; }
    function move(pos, level) {
      return new Promise(res => {
        const t0 = Date.now();
        const done = d => setTimeout(() => res(pos.moves().find(m => m.from === d.from && m.to === d.to && (!m.promo || m.promo === d.promo)) || pos.moves()[0]), Math.max(0, 500 - (Date.now() - t0)));
        if (worker) { const id = ++n; waiting[id] = { done, pos, level }; worker.postMessage({ id, fen: pos.fen(), keys: pos.keys, level }); }
        else setTimeout(() => done(local(pos, level)), 30);
      });
    }
    return { move };
  })();

  /* ---------- routing ---------- */
  let leaving = [];
  const onLeave = fn => leaving.push(fn);
  const ROUTES = { "": home, lesson: lesson, play: playSetup, game: game, practice: practice, puzzle: puzzle, squares: squares, pieces: pieces, settings: settings, notes: notes };
  const PARENT = { lesson: "", play: "", game: "play", practice: "", puzzle: "practice", squares: "practice", pieces: "", settings: "", notes: "settings" };
  const TAB = { "": "learn", lesson: "learn", settings: "learn", notes: "learn", play: "play", game: "play", practice: "practice", puzzle: "practice", squares: "practice", pieces: "pieces" };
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

  $(".tabs nav").innerHTML = [["learn", "#/", "Learn"], ["play", "#/play", "Play"], ["practice", "#/practice", "Practice"], ["pieces", "#/pieces", "Pieces"]]
    .map(([k, h, t]) => `<a href="${h}" data-tab="${k}">${ICON[k]}<span>${t}</span></a>`).join("");

  /* ---------- Learn: the course ---------- */
  const lessonStars = id => S.done[id] || 0;
  const nextLesson = () => LESSONS.find(l => !S.done[l.id]) || null;
  function firstBoard(l) { const s = l.steps.find(x => x.fen && boardPos(x).board.some(Boolean)); return s ? boardPos(s) : new Position(Course.START); }
  function boardPos(s) { const p = new Position(s.fen || Course.EMPTY); (s.play || []).forEach(m => p.play(m)); return p; }

  function home() {
    const next = nextLesson();
    const done = LESSONS.filter(l => S.done[l.id]).length;
    const total = LESSONS.reduce((n, l) => n + lessonStars(l.id), 0);
    view.innerHTML = `
      <header class="top"><h1>Chess Coach</h1><a class="icon-btn" href="#/settings" aria-label="Settings">${ICON.gear}</a></header>
      <section class="hero">
        <div class="mini"><div id="mini"></div></div>
        <div>
          <div class="k">${next ? (done ? `Lesson ${next.n} of ${LESSONS.length}` : "New to chess? Start here") : "Course complete"}</div>
          <h2>${next ? esc(next.title) : "You've done the lot"}</h2>
          <p>${next ? esc(next.blurb) : "Play the computer, try the puzzles, or go back over any lesson."}</p>
          <a class="btn" href="${next ? "#/lesson/" + next.id : "#/play"}">${next ? (done ? "Carry on" : "Start lesson 1") : "Play a game"}</a>
        </div>
      </section>
      <div class="progress-line"><span>${done} of ${LESSONS.length} lessons done</span><span>${stars(1, 1)} ${total} of ${LESSONS.length * 3}</span></div>
      ${UNITS.map((u, i) => `<section class="unit"><h2><span class="n">${i + 1}</span>${esc(u.title)}</h2><ol class="lessons">${u.lessons.map(l => {
        const st = lessonStars(l.id), cls = st ? "done" : next && next.id === l.id ? "next" : "";
        return `<li class="${cls}"><a href="#/lesson/${l.id}"><span class="num">${st ? "✓" : l.n}</span><span><span class="t">${esc(l.title)}</span><span class="b">${esc(l.blurb)}</span></span>${st ? stars(st) : ""}</a></li>`;
      }).join("")}</ol></section>`).join("")}`;
    const b = new Board($("#mini"), { coords: false });
    const p = next ? firstBoard(next) : new Position(Course.START);
    b.position(p.board);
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
      <header class="top"><h1>Play</h1></header>
      ${g ? `<a class="tile" href="#/game"><span class="ic">${Pieces.svg(g.color === "w" ? "K" : "k")}</span><span><b>Carry on</b><small>Your game against ${esc(LEVELS[g.level - 1].name)}, ${g.moves.length} moves in.</small></span><span class="meta">›</span></a>` : ""}
      <h2 class="section-h">Who do you want to play?</h2>
      <div class="cards" id="lv">${LEVELS.map(l => `<button class="pick" aria-pressed="${S.level === l.id}" data-l="${l.id}"><span class="face">${Pieces.svg("pnbr"[l.id - 1])}</span><span><b>${l.name}</b><small>Level ${l.id}. ${esc(l.blurb)}</small></span><span class="rec">${rec(l.id)}</span></button>`).join("")}</div>
      <h2 class="section-h">You play</h2>
      <div class="seg" id="col">${[["w", "White"], ["b", "Black"], ["r", "Either"]].map(([v, t]) => `<button aria-pressed="${S.color === v}" data-c="${v}">${t}</button>`).join("")}</div>
      <h2 class="section-h">Coach helpers</h2>
      ${[["dots", "Show where pieces can go", "Dots appear when you pick up a piece."], ["warn", "Warn me before a blunder", "If a move hangs a piece or lets them checkmate you, I'll ask first."], ["threats", "Point out threats", "After their move, I'll tell you if something of yours is under attack."]]
        .map(([k, t, d]) => `<label class="switch"><span>${t}<small>${d}</small></span><input type="checkbox" data-h="${k}" ${S.helpers[k] ? "checked" : ""}></label>`).join("")}
      <div class="row" style="margin-top:22px"><button class="btn grow" id="start">${g ? "Start a new game" : "Start the game"}</button></div>`;
    $("#lv").addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (!b) return; S.level = +b.dataset.l; save(); $("#lv").querySelectorAll(".pick").forEach(x => x.setAttribute("aria-pressed", x === b)); });
    $("#col").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; S.color = b.dataset.c; save(); $("#col").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); });
    view.querySelectorAll("[data-h]").forEach(i => i.addEventListener("change", () => { S.helpers[i.dataset.h] = i.checked; save(); }));
    $("#start").addEventListener("click", async () => {
      if (S.game && !(await sheet("Start a new game?", "Your game in progress will be lost.", [{ label: "Start new", value: true }, { label: "Keep it", ghost: true, value: false }]))) return;
      const color = S.color === "r" ? (Math.random() < 0.5 ? "w" : "b") : S.color;
      S.game = { start: Course.START, moves: [], level: S.level, color };
      save(); go("#/game");
    });
  }

  /* ---------- Play: the game ---------- */
  function game() {
    if (!S.game) return go("#/play");
    focusMode(true);
    const G = S.game, opp = LEVELS[G.level - 1], me = G.color, them = Chess.other(me);
    const pos = new Position(G.start);
    const list = [];
    for (const u of G.moves) { const m = pos.find(u); list.push({ by: pos.turn, san: pos.san(m), text: Chess.describe(pos, m), cap: m.captured }); pos.make(m); }
    let busy = false, over = null, hints = 0;
    window.__game = { pos, get busy() { return busy; }, get over() { return over; } };
    view.innerHTML = `
      <div class="lhead"><a class="icon-btn" href="#/play" aria-label="Leave the game (it's saved)">${ICON.back}</a><h1>You against ${esc(opp.name)}<small>Level ${opp.id}. Your game saves as you go.</small></h1></div>
      <div class="player" id="pt"></div>
      <div class="board-wrap" id="bw"><div id="bd"></div></div>
      <div class="player" id="pb"></div>
      <div class="game-coach">${coachHTML()}</div>
      <div class="controls"><button class="btn ghost small" id="undo">Undo</button><button class="btn ghost small" id="hint">Hint</button><span class="grow"></span><button class="btn ghost small" id="more">Resign or new game</button></div>
      <div class="movelist" id="ml" aria-label="Moves so far"></div>`;
    const wrap = $("#bw");
    const board = new Board($("#bd"), { flip: me === "b", coords: S.settings.coords, dots: S.helpers.dots });
    const uci = m => sqName(m.from) + sqName(m.to) + (m.promo ? typeOf(m.promo) : "");
    const capsOf = color => list.filter(x => x.by === color && x.cap).map(x => x.cap);
    function strips(thinking) {
      const adv = pos.material(me) - pos.material(them);
      const strip = (color, name, extra) => `<b>${name}</b><span class="caps">${capsOf(color).sort((a, b) => VALUE[typeOf(b)] - VALUE[typeOf(a)]).map(p => Pieces.svg(p)).join("")}</span>${extra}`;
      $("#pt").innerHTML = strip(them, opp.name, thinking ? `<span class="think">thinking…</span>` : adv < 0 ? `<span class="adv">+${-adv}</span>` : "");
      $("#pb").innerHTML = strip(me, "You", adv > 0 ? `<span class="adv">+${adv}</span>` : "");
    }
    function moveList() {
      $("#ml").innerHTML = list.length ? list.map((x, i) => `<div><span class="n">${i % 2 === 0 ? (i / 2 + 1) + "." : ""}</span><span>${x.by === me ? "You" : esc(opp.name)}: ${esc(x.text)} <span class="s">${esc(x.san)}</span></span></div>`).join("") : `<div><span></span><span class="muted">No moves yet. ${me === "w" ? "You're White, so you go first." : "You're Black, so " + esc(opp.name) + " goes first."}</span></div>`;
      $("#ml").scrollTop = 1e6;
    }
    const lastMarks = extra => { const h = pos.hist[pos.hist.length - 1]; return Object.assign({ last: h ? [h.m.from, h.m.to] : [], check: checkSq(pos) }, extra || {}); };
    function draw(anim) { board.position(pos.board, anim); board.marks(lastMarks()); strips(busy); moveList(); }
    function persist() { G.moves = pos.hist.map(h => uci(h.m)); save(); }

    function commit(m, dragged) {
      list.push({ by: pos.turn, san: pos.san(m), text: Chess.describe(pos, m), cap: m.captured });
      pos.make(m); moveSound(pos, m); hints = 0;
      persist(); draw(dragged ? null : animFor(m));
    }

    function threatNote() {
      if (pos.inCheck()) return { text: "Check! Get out of it: move the king, block, or take the piece giving check." };
      if (!S.helpers.threats) return null;
      const h = Chess.hanging(pos, me, 2)[0];
      if (!h) return null;
      return { text: `Heads up: your ${NAME[typeOf(pos.board[h.sq])]} on ${sqName(h.sq)} is under attack.`, arrow: [h.by, h.sq, "bad"] };
    }

    function checkOver() {
      const st = pos.status();
      if (!st) return false;
      over = st;
      const r = S.stats[G.level] = S.stats[G.level] || { w: 0, l: 0, d: 0 };
      const result = st.winner === me ? "w" : st.winner === them ? "l" : "d";
      r[result]++;
      S.game = null; save();
      const why = { checkmate: "Checkmate.", stalemate: "Stalemate: no legal moves, but not in check.", repetition: "The same position came up three times.", fifty: "Fifty moves each with no capture or pawn move.", material: "Neither side has enough pieces left to checkmate." }[st.reason];
      if (result === "w") Sound.win(); else if (result === "l") Sound.bad();
      say(result === "w" ? "You won! " + why : result === "l" ? `${opp.name} won. ${why}` : "It's a draw. " + why);
      later(700, async () => {
        const nextLv = LEVELS[G.level];
        const choice = await sheet(result === "w" ? "You won!" : result === "l" ? `${opp.name} won` : "It's a draw",
          result === "w" ? `${why} ${nextLv ? `Ready to try ${nextLv.name}?` : "You've beaten the strongest level."}` : result === "l" ? `${why} Use Undo to go back and see where it turned, or start again.` : why,
          [...(result === "w" && nextLv ? [{ label: `Play ${nextLv.name}`, value: "up" }] : []), ...(result === "l" ? [{ label: "Undo", value: "undo" }] : []), { label: "New game", value: "new", ghost: result === "w" && !!nextLv }, { label: "Close", value: null, ghost: true }]);
        if (choice === "undo") { S.game = G; r.l--; save(); over = null; undo(); }
        else if (choice === "new" || choice === "up") { if (choice === "up") S.level = G.level + 1; S.game = { start: Course.START, moves: [], level: S.level, color: G.color }; save(); go("#/game"); }
      });
      return true;
    }

    async function computerTurn() {
      if (over || pos.turn === me) return;
      busy = true; strips(true);
      const m = await AI.move(pos, G.level);
      if (current !== "game" || S.game !== G) return;
      busy = false;
      const text = Chess.describe(pos, m);
      commit(m, false);
      if (checkOver()) return;
      const t = threatNote();
      say(`${esc(opp.name)}: ${esc(text)}.` + (t ? "<br>" + t.text : ""));
      if (t && t.arrow) board.marks(lastMarks({ arrows: [t.arrow] }));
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
      if (pos.turn !== me) computerTurn();
    }

    board.set({
      movable: sq => !busy && !over && pos.turn === me && pos.board[sq] && colorOf(pos.board[sq]) === me,
      targets: sq => unique(pos.moves(sq).map(m => m.to)),
      onMove: userMove,
      onIllegal: (from, to) => say(Coach.whyNot(pos, from, to))
    });
    $("#undo").addEventListener("click", undo);
    $("#hint").addEventListener("click", () => {
      if (busy || over || pos.turn !== me) return;
      const h = Chess.hint(pos);
      if (!h) return;
      board.marks(lastMarks({ arrows: [[h.move.from, h.move.to]] }));
      say(`Try ${esc(Chess.describe(pos, h.move).charAt(0).toLowerCase() + Chess.describe(pos, h.move).slice(1))}. ${h.why}`);
    });
    $("#more").addEventListener("click", async () => {
      if (over) return;
      const c = await sheet("Resign or start again?", "Resigning counts as a loss. Starting again just wipes this game.", [{ label: "Resign", value: "resign" }, { label: "New game", value: "new", ghost: true }, { label: "Keep playing", value: null, ghost: true }]);
      if (c === "resign") { const r = S.stats[G.level] = S.stats[G.level] || { w: 0, l: 0, d: 0 }; r.l++; S.game = null; save(); over = { reason: "resign" }; say(`You resigned. ${esc(opp.name)} takes this one.`); later(600, () => go("#/play")); }
      if (c === "new") { S.game = { start: Course.START, moves: [], level: G.level, color: G.color }; save(); go("#/game"); }
    });
    onLeave(() => { busy = false; });
    draw();
    if (!checkOver()) {
      const t = pos.turn === me ? threatNote() : null;
      say(list.length ? (pos.turn === me ? "Your move." + (t ? "<br>" + t.text : "") : `${esc(opp.name)} is thinking.`) : me === "w" ? "You're White, so you go first. Remember: centre, develop, castle." : `You're Black. ${esc(opp.name)} goes first.`);
      computerTurn();
    }
  }

  /* ---------- Practice ---------- */
  const SETS = { mate: { title: "Checkmate in one", list: Puzzles.MATE, goal: { mate: true }, ask: "White to move. Find the checkmate.", icon: "Q" },
    win: { title: "Win material", list: Puzzles.WIN, goal: { win: 2 }, ask: "White to move. Find the capture that comes out ahead.", icon: "N" } };

  function practice() {
    const best = S.practice.sq;
    view.innerHTML = `
      <header class="top"><h1>Practice</h1></header>
      ${Object.entries(SETS).map(([k, s]) => `<a class="tile" href="#/puzzle/${k}"><span class="ic">${Pieces.svg(s.icon)}</span><span><b>${s.title}</b><small>${k === "mate" ? "Find the move that ends the game." : "Spot the capture that wins points without losing more back."}</small></span><span class="meta">${S.practice[k].length}/${s.list.length}</span></a>`).join("")}
      <a class="tile" href="#/squares"><span class="ic">${Pieces.svg("P")}</span><span><b>Find the square</b><small>Twenty squares against the clock.</small></span><span class="meta">${best.off ? best.off.toFixed(1) + "s" : best.on ? best.on.toFixed(1) + "s" : ""}</span></a>
      <p class="muted">Puzzles you've solved stay ticked off. You can go back through them any time.</p>`;
  }

  function puzzle(kind) {
    const set = SETS[kind];
    if (!set) return go("#/practice");
    focusMode(true);
    let idx = Math.max(0, set.list.findIndex((_, i) => !S.practice[kind].includes(i)));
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
      done = false; hints = 0; busy = false;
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
        const res = Coach.checkGoal(pos, m, set.goal);
        pos.make(m); moveSound(pos, m);
        board.position(pos.board, dragged ? null : animFor(m)); board.marks({ last: [m.from, m.to], check: checkSq(pos) });
        if (res.ok) {
          done = true; Sound.good();
          if (!S.practice[kind].includes(idx)) { S.practice[kind].push(idx); save(); }
          say(kind === "mate" ? "Checkmate!" : "That wins material.", "Solved.", "good");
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
          idle(`${t.toFixed(1)} seconds${slips ? ` (including ${slips * 2}s for ${slips} wrong tap${slips > 1 ? "s" : ""})` : ""}. ${rec ? "That's your best yet." : `Your best is ${prev.toFixed(1)}.`}`);
        } else ask();
      } else { slips++; board.flash(sq, "bad"); Sound.bad(); say(`Tap <b>${sqName(list[k])}</b>`, `That's ${sqName(sq)}. Wrong taps add 2 seconds.`, "bad"); }
    } });
    idle();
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
      <div class="seg" id="th">${[["wood", "Wood"], ["tournament", "Tournament"], ["slate", "Slate"]].map(([k, t]) => `<button aria-pressed="${S.settings.theme === k}" data-t="${k}">${t}</button>`).join("")}</div>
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
    $("#th").addEventListener("click", e => { const x = e.target.closest("[data-t]"); if (!x) return; S.settings.theme = x.dataset.t; document.body.dataset.theme = x.dataset.t; save(); $("#th").querySelectorAll("button").forEach(y => y.setAttribute("aria-pressed", y === x)); });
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
  route();
})();
