/* CI Game app skin: makes the game look and feel like an app. Loaded after the game; it only adds to it.
   - a big dice-tray moment when you roll, with your character throwing
   - a face for every team (yours is your own character), on the scores and the turn panel
   - "Your turn" banner, app-style buttons with haptics, a splash screen
   - the cast: the Auditor pops in when things go wrong, a man who says he's the CEO wanders about saying "good job"
   - a picture on every Kaizen and Firefighting card */
(function () {
  "use strict";
  if (window.__ciSkin || typeof G === "undefined") return;
  window.__ciSkin = true;
  const $ = s => document.querySelector(s);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const e$ = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const still = typeof RM !== "undefined" ? RM : matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const SK = { haptics: true };
  try { SK.haptics = localStorage.getItem("ci-app-haptics") !== "off"; } catch (e) {}
  const buzz = p => { if (!SK.haptics) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  const snd = n => { try { sfx(n); } catch (e) {} };
  const inGame = () => !!(G.cfg && !(typeof HOME !== "undefined" && HOME.on));
  const story = () => typeof isStory === "function" && isStory();
  const quiet = () => (typeof FX !== "undefined" && FX.active) || !$("#ov").hidden;

  /* ---------- a face for every team ---------- */
  const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const looks = {};
  const humans = () => G.cfg ? Array.from({ length: G.cfg.teams }, (_, i) => i + 1).filter(t => !isBot(t)) : [];
  function lookFor(t) {
    const name = teamName(t) || "Team " + t, me = typeof appMe === "function" && appMe();
    const own = G.cfg && G.cfg.chars && G.cfg.looks && G.cfg.looks[name];  // Characters on: the one this team made for this game
    if (own) return own;
    const mine = me && me.look && !isBot(t) && (name === me.name || humans().length === 1 || humans()[0] === t && !humans().some(h => teamName(h) === me.name));
    if (mine) return Object.assign({}, me.look, { belt: typeof appBelt === "function" ? appBelt() : null });
    if (!looks[name]) {  // the same made-up character for the same team name, every game
      let s = hash(name) % 2147483646 + 1; const r = Math.random;
      Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
      try { looks[name] = CH.random(); } finally { Math.random = r; }
    }
    return looks[name];
  }
  function moodFor(t) {
    if (!G.S || !G.cfg) return "happy";
    const cash = G.S.cash[t];
    if (cash < 0) return "worried";
    const top = Math.max(...G.S.cash.slice(1, G.cfg.teams + 1));
    return cash === top && G.S.A > 0 ? "smug" : "happy";
  }
  const faceCache = {};
  function face(t, mood, crop) {
    if (typeof CH === "undefined") return "";
    const key = [teamName(t), mood, crop, JSON.stringify(lookFor(t))].join("|");
    return faceCache[key] || (faceCache[key] = CH.svg(lookFor(t), { crop: crop || "head", mood: mood || "happy" }));
  }
  // swap the little piece icon for the team's face wherever a token shows up (not the tiny ones on the board)
  function faceTokens(root) {
    if (!G.cfg || typeof CH === "undefined") return;
    (root.querySelectorAll ? root.querySelectorAll(".tok:not(.faced)") : []).forEach(el => {
      if (el.closest(".tokens") || el.closest(".rc-dice")) return;
      const t = G.cfg.names.indexOf(el.getAttribute("aria-label")) + 1;
      if (t < 1 || t > G.cfg.teams) return;
      el.classList.add("faced");
      el.innerHTML = `<span class="tok-face">${face(t, moodFor(t))}</span>`;
    });
  }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) faceTokens(n.classList && n.classList.contains("tok") ? n.parentNode || n : n); })
    .observe(document.body, { childList: true, subtree: true });

  /* ---------- the big roll ---------- */
  const PRE = ["Come on…", "Big numbers, please.", "Feeling lucky.", "Gemba, here I come.", "No waste squares. No waste squares.", "Blow on them for luck?", "Let's go!"];
  const HIGH = ["Get in!", "Yes!", "Lovely.", "Now we're talking."], LOW = ["Meh.", "That'll do. I suppose.", "Hmm.", "Baby steps."], MID = ["Fair enough.", "I'll take it.", "OK, OK."];
  const DBL = ["Doubles!", "Twice the fun!", "Go again!"];
  const origSpin = window.spinDice;
  window.spinDice = async function (a, b, fast) {
    const P = G.P;
    const big = P && !fast && FX.on && !isBot(P.team) && !story() && !(typeof TEST !== "undefined" && TEST.on) && !still && !document.hidden;
    if (!big) return origSpin.apply(this, arguments);
    await bigRoll(P.team, a, b);
    ["#d1", "#d2"].forEach((id, k) => { setDie(id, k ? b : a); const d = $(id); if (d) d.classList.remove("idle"); });
  };
  function bigRoll(team, a, b) {
    return new Promise(done => {
      const el = document.createElement("div");
      el.className = "br";
      el.style.setProperty("--c", teamHex(team));
      el.innerHTML = `<div class="br-bg"></div>
        <div class="br-stage"><div class="br-tray"><div class="br-felt"></div>
          ${[0, 1].map(k => `<div class="br-slot br-s${k}"><div class="br-shadow"></div><div class="die br-die"></div></div>`).join("")}</div>
          <div class="br-total" aria-live="polite"></div></div>
        <div class="br-who"><div class="br-say">${e$(pick(PRE))}</div><div class="br-char">${face(team, "smug", "bust")}</div><div class="br-name">${e$(teamName(team))}</div></div>
        <div class="br-skip">Tap to skip</div>`;
      document.body.appendChild(el);
      el.querySelectorAll(".br-die").forEach((d, k) => { d.innerHTML = dieHtml(); d.querySelector(".cube").style.transform = dieRot(k ? b : a); });
      buzz(10);
      const tray = el.querySelector(".br-tray").getBoundingClientRect(), W = tray.width, H = tray.height;
      const anims = [];
      let finished = false, closing = false;
      const throwOne = (k, v) => {
        const slot = el.querySelector(".br-s" + k), cube = slot.querySelector(".cube"), sh = slot.querySelector(".br-shadow");
        const dur = 1250 + k * 170, sx = -W * (.62 + k * .08), sy = H * (.75 + k * .1);
        const spins = [720 + 90 * Math.floor(Math.random() * 3), 540 + 90 * Math.floor(Math.random() * 3)].map(x => (Math.random() < .5 ? -1 : 1) * x);
        const path = [
          { transform: `translate(${sx}px, ${sy}px) scale(.55)`, offset: 0 },
          { transform: `translate(${sx * .45}px, ${-H * .42}px) scale(1.32)`, offset: .36 },
          { transform: `translate(${W * .03}px, 0px) scale(1)`, offset: .62 },
          { transform: `translate(${W * .06 - k * W * .02}px, ${-H * .13}px) scale(1.08)`, offset: .78 },
          { transform: `translate(0px, 0px) scale(1)`, offset: 1 }];
        anims.push(slot.animate(path, { duration: dur, easing: "cubic-bezier(.3,.65,.35,1)", delay: k * 70, fill: "backwards" }));
        anims.push(cube.animate([{ transform: dieRot(v, spins[0], spins[1]) }, { transform: dieRot(v) }], { duration: dur * .95, easing: "cubic-bezier(.15,.6,.25,1)", delay: k * 70, fill: "backwards" }));
        anims.push(sh.animate([{ opacity: 0, transform: "scale(.3)", offset: 0 }, { opacity: .15, transform: "scale(.5)", offset: .36 }, { opacity: .55, transform: "scale(1)", offset: .62 }, { opacity: .35, transform: "scale(.85)", offset: .78 }, { opacity: .55, transform: "scale(1)", offset: 1 }],
          { duration: dur, delay: k * 70, fill: "backwards" }));
        const hit = setTimeout(() => { if (!finished) { snd("step"); buzz(14); } }, k * 70 + dur * .62), rest = setTimeout(() => { if (!finished) snd("tick"); }, k * 70 + dur * .98);
        timers.push(hit, rest);
      };
      const timers = [];
      throwOne(0, a); throwOne(1, b);
      const result = () => {
        if (finished) return; finished = true;
        anims.forEach(x => { try { x.finish(); } catch (e) {} });
        const tot = a + b, dbl = a === b;
        const name = tot === 2 ? "Snake eyes!" : tot === 12 ? "Boxcars!" : dbl ? "Doubles!" : "";
        el.querySelector(".br-total").innerHTML = `<b>${tot}</b><span>${a} + ${b}</span>${name ? `<em>${name}</em>` : ""}`;
        el.classList.add("show");
        el.querySelector(".br-char").innerHTML = face(team, dbl ? "shock" : tot >= 9 ? "happy" : tot <= 4 ? "worried" : "neutral", "bust");
        el.querySelector(".br-say").textContent = dbl ? pick(DBL) : tot >= 9 ? pick(HIGH) : tot <= 4 ? pick(LOW) : pick(MID);
        if (dbl) { snd("tada"); buzz([20, 40, 30]); try { confetti(["#B4F03C", "#FFD23F", "#EEF1FA", teamHex(team)], 70); } catch (e) {} }
        else if (tot >= 10) snd("sparkle");
      };
      const close = () => {
        if (closing) return; closing = true;
        timers.forEach(clearTimeout);
        el.classList.add("out");
        setTimeout(() => { el.remove(); done(); }, 230);
      };
      timers.push(setTimeout(result, 1560), setTimeout(close, 2900));
      el.addEventListener("pointerdown", () => { if (!finished) { result(); timers.push(setTimeout(close, 650)); } else close(); });
    });
  }

  /* ---------- "Your turn" ---------- */
  const TURN = { last: "" };
  const origRenderTurn = window.renderTurn;
  window.renderTurn = function () {
    const r = origRenderTurn.apply(this, arguments);
    try { maybeBanner(); } catch (e) {}
    return r;
  };
  function maybeBanner() {
    if (!inGame() || story() || G.P || G.busy || isOver() || (typeof TEST !== "undefined" && TEST.on)) return;
    const t = E.peek(G.S, G.cfg).team;
    if (isBot(t)) return;
    const key = G.S.A + ":" + t;
    if (key === TURN.last) return;
    if (quiet()) { clearTimeout(TURN.retry); TURN.retry = setTimeout(maybeBanner, 700); return; }
    TURN.last = key;
    const many = humans().length > 1, el = document.createElement("div");
    el.className = "yt";
    el.style.setProperty("--c", teamHex(t));
    el.innerHTML = `<div class="yt-band"><div class="yt-char">${face(t, "happy", "bust")}</div><div class="yt-txt"><b>${many ? e$(teamName(t)) + "'s turn" : "Your turn"}</b><span>${G.S.bonusPrev ? "Bonus roll for doubles!" : "Roll when you're ready"}</span></div></div>`;
    document.body.appendChild(el);
    snd("whoosh"); buzz(12);
    // any tap clears it, and still reaches the game (so a quick tap on Roll isn't swallowed by the banner)
    const gone = () => { el.remove(); document.removeEventListener("pointerdown", gone, true); };
    document.addEventListener("pointerdown", gone, { capture: true, passive: true });
    setTimeout(() => el.classList.add("out"), 1500);
    setTimeout(gone, 1900);
    if (Math.random() < .12) setTimeout(() => ceoWalk(), 2600);
  }

  /* ---------- the cast ---------- */
  const AUD = {
    waste: ["Tut. That's waste, that is.", "I'm writing that down.", "Waste? On my watch?"],
    slip: ["Slipped back a rung. I did warn you.", "Sustain is the hardest S, isn't it?"],
    escalated: ["Escalated? I'll add it to the agenda. For next quarter.", "Steering Committee. Lovely. Bring biscuits."],
    cameback: ["It came back. They always come back.", "Quick fix, was it?"],
    half: ["Half fixed is half broken.", "Better. Not good. Better."],
    held: ["It held. I'm almost impressed.", "…Fine. That one's sorted."],
    speed: ["Three doubles? Slow down. Paperwork."],
    blocked: ["A countermeasure? …Carry on."]
  };
  const CEO_LINES = {
    jackpot: ["Fantastic! I'm the CEO, by the way.", "Love it. Put it in the newsletter."],
    toprung: ["Top rung! Very lean. I'll mention it on LinkedIn.", "Built into the work. Love that phrase. Is it mine?"],
    set: ["A full set? Great job, everyone. Especially me.", "That's what I call synergy."],
    payday: ["Payday! Don't spend it all on sticky notes.", "Money! Love money."],
    card: ["Great idea. I'll say I had it.", "Kaizen! Is that a new supplier?"],
    gemba: ["A gemba walk? I do one every year. At the Christmas party.", "Going to see the work? Bold."],
    spotpass: ["Passed the audit? Knew you would. Who are you again?"],
    held: ["It held! Good job, er… team."],
    random: ["Good job, team!", "Keep doing what you're doing. Whatever it is.", "Love the energy in here.", "Synergy!", "Great work. Has anyone seen my lanyard?",
      "Just passing through. Carry on.", "Is this the CI thing? Love the CI thing.", "Who's winning? Doesn't matter. We all win.", "Fantastic. Really. I'm the CEO.",
      "Big fan of improvement. Huge fan.", "Let's circle back on this. Never."]
  };
  const GUARD_LINES = ["Sorry, has anyone seen a bloke in a suit saying he's the CEO?", "Grey hair, coffee, VISITOR badge? He's not the CEO.", "If he says he's the CEO again, ring me."];
  let castBusy = false;

  async function auditorPop(line) {
    if (castBusy || typeof auditorFig !== "function") return;
    castBusy = true;
    const el = document.createElement("div");
    el.className = "cast aud";
    el.innerHTML = `<div class="cast-say"><small>${e$(typeof audName === "function" ? audName() : "The Auditor")}</small>${e$(line)}</div><svg viewBox="-62 30 124 200" class="cast-fig" aria-hidden="true">${auditorFig("AUDIT")}</svg>`;
    document.body.appendChild(el);
    snd("whoosh"); buzz(18);
    await wait(2900);
    el.classList.add("out");
    await wait(320);
    el.remove(); castBusy = false;
  }

  const CEO = { pending: null, walks: 0 };
  function queueCeo(line) {
    CEO.pending = line;
    clearTimeout(CEO.t);
    const tryIt = () => { if (quiet()) { CEO.t = setTimeout(tryIt, 600); return; } const l = CEO.pending; CEO.pending = null; if (l) ceoWalk(l); };
    CEO.t = setTimeout(tryIt, 500);
  }
  async function ceoWalk(line, guard) {
    if (castBusy || !inGame() || !window.SkinArt || quiet()) return;
    castBusy = true;
    const W = innerWidth, el = document.createElement("div");
    el.className = "cast walk " + (guard ? "guard" : "ceo");
    el.innerHTML = `<div class="cast-say" hidden>${e$(line || pick(guard ? GUARD_LINES : CEO_LINES.random))}</div>${guard ? SkinArt.GUARD() : SkinArt.CEO()}`;
    document.body.appendChild(el);
    const fig = el.querySelector(".walker"), w = el.getBoundingClientRect().width || 120;
    const from = guard ? W + 20 : -w - 20, to = guard ? -w - 20 : W + 20, mid = guard ? W * .7 - w / 2 : Math.max(8, W * .14 - w / 4);
    fig.classList.add("walking");
    el.style.transform = `translateX(${from}px)`;
    // if a card, a choice or a sheet comes up while he's out, he slips away rather than stand in front of it
    let bail = false, kick;
    const bailed = new Promise(r => kick = r);
    const watch = setInterval(() => { if (!bail && (quiet() || !inGame())) { bail = true; kick(); } }, 150);
    const step = (a, b, ms) => Promise.race([el.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], { duration: ms, easing: "linear", fill: "forwards" }).finished, bailed]);
    const pause = ms => Promise.race([wait(ms), bailed]);
    const say = el.querySelector(".cast-say");
    // tap him for another line. The tap still goes through to whatever's underneath (the Roll button, say), so he never blocks the game
    const hear = ev => { const r = fig.getBoundingClientRect(); if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) { say.hidden = false; say.textContent = pick(guard ? GUARD_LINES : CEO_LINES.random); buzz(10); snd("tick"); } };
    document.addEventListener("pointerdown", hear, { capture: true, passive: true });
    try {
      await step(from, mid, Math.abs(mid - from) / W * 2600); if (bail) throw 0;
      fig.classList.remove("walking"); fig.classList.add("wave");
      say.hidden = false; snd(guard ? "tick" : "pass");
      await pause(2300); if (bail) throw 0;
      say.hidden = true; fig.classList.remove("wave"); fig.classList.add("walking");
      await step(mid, to, Math.abs(to - mid) / W * 2600);
    } catch (e) {}
    clearInterval(watch);
    document.removeEventListener("pointerdown", hear, { capture: true });
    if (bail) { el.style.transition = "opacity .2s"; el.style.opacity = "0"; await wait(220); }
    el.remove(); castBusy = false;
    CEO.walks++;
    if (!guard && !bail && Math.random() < .25) setTimeout(() => { if (!quiet()) ceoWalk(null, true); }, 1800);
  }

  const origMoment = window.moment;
  window.moment = function (kind, d) {
    const p = origMoment.apply(this, arguments);
    try {
      if (FX.on && AUD[kind]) setTimeout(() => { if (FX.active) auditorPop(pick(AUD[kind])); }, 650);
      const kz = kind === "card" && d && d.deck === 1 && (d.cardc || 0) >= 0;
      const want = { jackpot: 1, toprung: 1, set: 1, spotpass: .6, held: .4, gemba: .5, payday: .2 }[kind] || (kz ? .3 : 0);
      if (want && Math.random() < want) queueCeo(pick(CEO_LINES[kind] || CEO_LINES.random));
    } catch (e) {}
    return p;
  };

  /* ---------- pictures on the cards ---------- */
  if (typeof MOMENTS !== "undefined" && MOMENTS.card) {
    const origCard = MOMENTS.card;
    MOMENTS.card = function (P) {
      const M = origCard.apply(this, arguments);
      try {
        const art = window.SkinArt && (P.deck === 1 ? SkinArt.kaizen(P.card) : SkinArt.fire(P.card));
        if (art && M.card) M.card = M.card.replace(/<div class="art">[\s\S]*?<\/svg><\/div>/, `<div class="art">${art}</div>`);
      } catch (e) {}
      return M;
    };
  }
  if (typeof cardFace === "function") {
    const origFace = window.cardFace;
    window.cardFace = function (P) {
      const h = origFace.apply(this, arguments);
      try {
        if (!window.SkinArt || !P || (P.deck !== 1 && P.deck !== 2)) return h;
        const art = P.deck === 1 ? SkinArt.kaizen(P.card) : SkinArt.fire(P.card);
        return art ? h.replace('<div class="cf-head">', `<div class="cf-art">${art}</div><div class="cf-head">`) : h;
      } catch (e) { return h; }
    };
  }

  /* ---------- buttons, icons, haptics ---------- */
  const ICONS = {
    home: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.2 12 4l8.5 7.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10v9.2h4.4v-5.2h3.2v5.2H18V10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`
  };
  function icons() {
    const h = $("#b-home"); if (h && !h.dataset.sk) { h.dataset.sk = 1; h.innerHTML = ICONS.home; }
    const m = $("#b-menu"); if (m && !m.dataset.sk) { m.dataset.sk = 1; m.innerHTML = ICONS.menu + "<span>Menu</span>"; }
  }
  icons();
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest("button, .btn, .chip, [data-act], [data-home]");
    if (!b || b.disabled) return;
    buzz(b.classList.contains("primary") ? 12 : 6);
    b.classList.remove("sk-press"); void b.offsetWidth; b.classList.add("sk-press");
  }, { passive: true });

  /* ---------- splash ---------- */
  (function splash() {
    let seen = false;
    try { seen = sessionStorage.getItem("ci-skin-splash") === "1"; sessionStorage.setItem("ci-skin-splash", "1"); } catch (e) {}
    if (seen || still) return;
    const el = document.createElement("div");
    el.className = "splash";
    const gear = (cx, cy, r, t, c, cls) => typeof gearPath === "function" ? `<g class="${cls}" style="transform-origin:${cx}px ${cy}px"><path d="${gearPath(cx, cy, r, t)}" fill="${c}" stroke="#141B3A" stroke-width="5" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="${r * .32}" fill="#141B3A"/></g>` : "";
    el.innerHTML = `<div class="sp-in"><svg viewBox="0 0 240 150" class="sp-gears" aria-hidden="true">${gear(86, 78, 46, 10, "#B4F03C", "sp-g1")}${gear(160, 56, 30, 8, "#FFD23F", "sp-g2")}${gear(168, 116, 22, 7, "#7DB3F5", "sp-g1")}</svg>
      <div class="sp-word"><span>THE</span> <b>CI</b> <span>GAME</span></div><div class="sp-bar"><i></i></div></div>`;
    document.body.appendChild(el);
    const off = () => { el.classList.add("out"); setTimeout(() => el.remove(), 350); };
    el.addEventListener("pointerdown", off);
    setTimeout(off, 1500);
  })();

  /* ---------- cash: notes, not coins ----------
     Only when the board counts money (pounds, dollars, euros). Points (the Safety board's default) and stars stay as they are. */
  const isCash = () => { try { return !story() && ["gbp", "usd", "eur"].includes(curKey()); } catch (e) { return false; } };
  const cashMark = () => document.documentElement.classList.toggle("sk-cash", isCash());
  const origAll = window.renderAll;
  if (typeof origAll === "function") window.renderAll = function () { try { cashMark(); } catch (e) {} return origAll.apply(this, arguments); };
  cashMark();

  function pop(el, d, delay) {  // "+£200" rises off a team's money (or the pot) and fades
    if (still || !el || !d) return;
    setTimeout(() => {
      const r = el.getBoundingClientRect(); if (!r.width) return;
      const p = document.createElement("div");
      p.className = "sk-pop " + (d > 0 ? "up" : "down");
      p.textContent = signed(d);
      const below = r.top < 150;  // the phone's team strip sits at the top: drop down over the board instead of up into the header
      if (below) p.classList.add("below");
      p.style.left = Math.max(40, Math.min(innerWidth - 40, r.left + r.width / 2)) + "px";
      p.style.top = (below ? r.bottom + 4 : Math.max(30, r.top)) + "px";
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1600);
    }, delay);
  }
  const origMoves = window.moneyMoves;
  if (typeof origMoves === "function") window.moneyMoves = function (c0, p0, c1, p1, e) {
    const r = origMoves.apply(this, arguments);
    try {
      if (G.cfg && !story()) {
        const order = Array.from({ length: G.cfg.teams }, (_, i) => i + 1).sort((a, b) => (b === (e && e.team)) - (a === (e && e.team)));
        let k = 0;
        order.forEach(t => { const d = (c1[t] || 0) - (c0[t] || 0); if (d) pop(document.querySelector(`.team[data-team="${t}"] .t-cash`), d, 150 + 160 * k++); });
        if (p1 !== p0) pop(document.getElementById("pot"), p1 - p0, 150 + 160 * k);
        if (isCash() && order.some(t => (c1[t] || 0) !== (c0[t] || 0))) buzz([8, 30, 8]);
      }
    } catch (err) {}
    return r;
  };

  // the big money moments: a shower of notes (and a few coins) instead of just coins
  const origBurst = window.coinBurst;
  const NOTE = [["#5DBB8A", "#2C7A55"], ["#5DBB8A", "#2C7A55"], ["#A07BE0", "#6440A8"], ["#F0A45C", "#B4621F"]];
  function noteBurst(from, n) {
    const r0 = from.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height * .45;
    const cv = document.createElement("canvas"); cv.className = "confetti"; document.body.appendChild(cv);
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    const u = Math.max(11, Math.min(22, W / 55)), sym = (CURS[curKey()] || {}).coin || "£", ink = typeof INK !== "undefined" ? INK : "#141B3A";
    const ps = Array.from({ length: n }, (_, i) => ({ note: i % 4 !== 3, x: cx + (Math.random() - .5) * 40, y: cy, vx: (Math.random() - .5) * 15, vy: -Math.random() * 13 - 7,
      a: (Math.random() - .5) * 1.2, va: (Math.random() - .5) * .12, sp: Math.random() * 6, vs: .06 + Math.random() * .12, c: NOTE[i % NOTE.length], sw: Math.random() * 6 }));
    const t0 = performance.now(), D = 2600;
    const rr = (x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };
    (function frame(now) {
      const k = (now - t0) / D; ctx.clearRect(0, 0, W, H);
      ps.forEach(p => {
        p.sp += p.vs; p.sw += .07;
        if (p.note) { p.vy = Math.min(p.vy + .38, 2.6 + Math.sin(p.sw) * .8); p.vx *= .96; p.x += p.vx + Math.sin(p.sw) * 1.1; p.a += p.va + Math.sin(p.sw) * .01; }
        else { p.vy += .5; p.vx *= .99; p.x += p.vx; }
        p.y += p.vy;
        ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, k - .65) / .35);
        if (p.note) {
          const w = u * 2.3, h = u * 1.15; ctx.rotate(p.a); ctx.scale(1, Math.max(.18, Math.abs(Math.cos(p.sp))));
          const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, p.c[0]); g.addColorStop(1, p.c[1]);
          rr(-w / 2, -h / 2, w, h, 2.5); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.stroke();
          rr(-w / 2 + 3.5, -h / 2 + 3.5, w - 7, h - 7, 1.5); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.stroke();
          ctx.beginPath(); ctx.arc(-w * .24, 0, h * .26, 0, 6.283); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fill();
          ctx.fillStyle = "#F2FFF6"; ctx.font = `800 ${Math.round(h * .55)}px "Bricolage Grotesque", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(sym, w * .22, 1);
        } else {
          const r = u * .55; ctx.scale(Math.max(.15, Math.abs(Math.cos(p.sp))), 1);
          ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fillStyle = "#FFD23F"; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, r * .66, 0, 6.283); ctx.strokeStyle = "#D99A0B"; ctx.lineWidth = 2; ctx.stroke();
        }
        ctx.restore();
      });
      if (k < 1) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }
  if (typeof origBurst === "function") window.coinBurst = function (from, n) {
    if (from && isCash() && !still) { try { buzz([10, 40, 10, 40, 10]); return noteBurst(from, n || 40); } catch (e) {} }
    return origBurst.apply(this, arguments);
  };

  /* ---------- settings: haptics on or off ---------- */
  const origSettings = window.showSettings;
  if (typeof origSettings === "function") {
    window.showSettings = function () {
      const r = origSettings.apply(this, arguments);
      try {
        const body = document.querySelector("#ov .sheet-body");
        if (body && !body.querySelector("[data-sk-hap]")) {
          const row = document.createElement("div");
          row.className = "sk-set";
          row.innerHTML = `<button class="chip" data-sk-hap>${SK.haptics ? "📳 Vibration: on" : "📴 Vibration: off"}</button><span class="note">Little buzzes when you tap, roll and land.</span>`;
          body.insertBefore(row, body.firstChild);
          row.querySelector("button").addEventListener("click", ev => {
            SK.haptics = !SK.haptics;
            try { localStorage.setItem("ci-app-haptics", SK.haptics ? "on" : "off"); } catch (e) {}
            ev.currentTarget.textContent = SK.haptics ? "📳 Vibration: on" : "📴 Vibration: off";
            buzz(20);
          });
        }
      } catch (e) {}
      return r;
    };
  }

  // a test hook for the automated checks
  window.__skin = { bigRoll, ceoWalk, auditorPop, face, lookFor, isCash, noteBurst, pop, banner: () => { TURN.last = ""; maybeBanner(); } };
})();
