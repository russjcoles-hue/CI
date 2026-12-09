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
    el.addEventListener("pointerdown", () => el.remove());
    setTimeout(() => el.classList.add("out"), 1500);
    setTimeout(() => el.remove(), 1900);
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
    const step = (a, b, ms) => el.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], { duration: ms, easing: "linear", fill: "forwards" }).finished;
    const say = el.querySelector(".cast-say");
    el.addEventListener("pointerdown", () => { say.hidden = false; say.textContent = pick(guard ? GUARD_LINES : CEO_LINES.random); buzz(10); snd("tick"); });
    try {
      await step(from, mid, Math.abs(mid - from) / W * 2600);
      fig.classList.remove("walking"); fig.classList.add("wave");
      say.hidden = false; snd(guard ? "tick" : "pass");
      await wait(2300);
      say.hidden = true; fig.classList.remove("wave"); fig.classList.add("walking");
      await step(mid, to, Math.abs(to - mid) / W * 2600);
    } catch (e) {}
    el.remove(); castBusy = false;
    CEO.walks++;
    if (!guard && Math.random() < .25) setTimeout(() => { if (!quiet()) ceoWalk(null, true); }, 1800);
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
  window.__skin = { bigRoll, ceoWalk, auditorPop, face, lookFor, banner: () => { TURN.last = ""; maybeBanner(); } };
})();
