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
  const faceCacheClear = () => { for (const k in faceCache) delete faceCache[k]; };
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
    try { propCards(); tableFill(); } catch (e) {}
    try { maybeBanner(); } catch (e) {}
    return r;
  };

  /* ---------- the turn panel: your squares as little property cards, and the table when there's room ---------- */
  function propCards() {
    if (!G.cfg || story() || G.P) return;
    const body = $("#turn .turn-body"); if (!body) return;
    const lab = [...body.querySelectorAll(".sec-lab")].find(x => / squares$/i.test(x.textContent.trim()));
    const chips = lab && lab.nextElementSibling;
    if (!chips || !chips.classList.contains("chips")) return;
    const team = E.peek(G.S, G.cfg).team, mine = [];
    G.S.st.forEach((v, i) => { if (Math.floor(v / 10) === team) mine.push(i); });
    if (!mine.length) return;
    const grid = document.createElement("div");
    grid.className = "sk-props";
    grid.innerHTML = mine.map(i => {
      const sq = SQ[i], lv = G.S.st[i] % 10, st = typeof tileStyle === "function" ? tileStyle(sq) : { band: "#7DB3F5" };
      const set = sq.type === "Process" && full() && lv === 0 && E.ownsSet(G.S.st, team, i);
      const sub = sq.type === "Process" ? (set ? "Set ×2" : `<span class="sk-stars">${"★".repeat(lv)}<i>${"★".repeat(4 - lv)}</i></span>`) : sq.type === "Cycle" ? "PDCA" : sq.type === "Tool" ? "Tool" : "";
      return `<div class="sk-prop" style="--band:${st.band}"><span class="sk-pi">${sq.icon}</span><b>${e$(sq.short || sq.name)}</b><small>${sub}</small></div>`;
    }).join("");
    chips.replaceWith(grid);
  }
  function tableFill() {
    const body = $("#turn .turn-body"); if (!body || !G.cfg || story() || G.P || isOver() || G.cfg.teams < 2) return;
    if (getComputedStyle(body).overflowY === "visible") return;
    const n = G.cfg.teams, nw = E.netWorth(G.S, G.cfg), cur = E.peek(G.S, G.cfg).team;
    const order = Array.from({ length: n }, (_, i) => i + 1).sort((a, b) => nw[b - 1] - nw[a - 1]);
    const sqn = t => G.S.st.filter(v => Math.floor(v / 10) === t).length;
    const box = document.createElement("div");
    box.className = "sk-table";
    box.innerHTML = `<div class="sec-lab">The table</div>` + order.map((t, k) => {
      const rank = 1 + nw.filter(x => x > nw[t - 1]).length;
      return `<div class="sk-row ${t === cur ? "now" : ""}" style="--c:${teamHex(t)}"><span class="sk-rk">${rank <= 3 ? ["🥇", "🥈", "🥉"][rank - 1] : rank}</span><span class="sk-fc">${face(t, moodFor(t), "head")}</span>
        <span class="sk-nm">${e$(teamName(t))}<small>${sqn(t)} square${sqn(t) === 1 ? "" : "s"}${isBot(t) ? " · computer" : ""}</small></span><span class="sk-money ${G.S.cash[t] < 0 ? "neg" : ""}">${money(G.S.cash[t])}</span></div>`;
    }).join("");
    body.appendChild(box);
    if (body.scrollHeight > body.clientHeight + 2) box.remove();  // only when there's room for it
  }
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
        // the card comes off the deck face down, then flips over
        if (M.card && !still) {
          const kz = P.deck === 1, ic = (window.SkinIcons || {})[kz ? "💡" : "🔥"] || "";
          M.card = `<div class="sk-flip">${M.card}<div class="sk-back ${kz ? "kz" : "fire"}" aria-hidden="true"><div class="sk-back-in"><span class="sk-back-ic">${ic}</span><b>${kz ? "KAIZEN" : "FIREFIGHTING"}</b><small>THE CI GAME</small></div></div></div>`;
        }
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
  // rendered notes and a coin (skin/3d/props); the one-file version carries them inside the page as CH3D_DATA
  const PROP = {};
  const prop = name => {
    if (!PROP[name]) { const im = new Image(); const d = window.CH3D_DATA && window.CH3D_DATA["props/" + name]; im.src = d || "skin/3d/props/" + name + ".webp"; PROP[name] = im; }
    const im = PROP[name]; return im.complete && im.naturalWidth ? im : null;
  };
  const NOTE_IMG = ["note_green", "note_green", "note_purple", "note_orange"];
  try { NOTE_IMG.concat(["coin"]).forEach(prop); } catch (e) {}
  function noteBurst(from, n) {
    const r0 = from.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height * .45;
    const cv = document.createElement("canvas"); cv.className = "confetti"; document.body.appendChild(cv);
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
    const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    const u = Math.max(11, Math.min(22, W / 55)), sym = (CURS[curKey()] || {}).coin || "£", ink = typeof INK !== "undefined" ? INK : "#141B3A";
    const ps = Array.from({ length: n }, (_, i) => ({ note: i % 4 !== 3, x: cx + (Math.random() - .5) * 40, y: cy, vx: (Math.random() - .5) * 15, vy: -Math.random() * 13 - 7,
      a: (Math.random() - .5) * 1.2, va: (Math.random() - .5) * .12, sp: Math.random() * 6, vs: .06 + Math.random() * .12, c: NOTE[i % NOTE.length], img: NOTE_IMG[i % NOTE_IMG.length], sw: Math.random() * 6 }));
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
          const im = prop(p.img);
          if (im) {
            ctx.drawImage(im, -w / 2, -h / 2, w, h);
            ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.font = `800 ${Math.round(h * .5)}px "Bricolage Grotesque", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(sym, -w * .24, 1);
            ctx.restore(); return;
          }
          const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, p.c[0]); g.addColorStop(1, p.c[1]);
          rr(-w / 2, -h / 2, w, h, 2.5); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = ink; ctx.stroke();
          rr(-w / 2 + 3.5, -h / 2 + 3.5, w - 7, h - 7, 1.5); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.stroke();
          ctx.beginPath(); ctx.arc(-w * .24, 0, h * .26, 0, 6.283); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fill();
          ctx.fillStyle = "#F2FFF6"; ctx.font = `800 ${Math.round(h * .55)}px "Bricolage Grotesque", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(sym, w * .22, 1);
        } else {
          const r = u * .55; ctx.scale(Math.max(.15, Math.abs(Math.cos(p.sp))), 1);
          const im = prop("coin"); if (im) { ctx.drawImage(im, -r, -r, r * 2, r * 2); ctx.restore(); return; }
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

  /* ---------- one icon set: emoji become drawn icons (skin/icons.js), on the board squares, labels and buttons ----------
     Emoji look different on every phone; these match the rest of the art. Anything without a drawing stays as it is. */
  const DRAWN = window.SkinIcons || {};
  const ICKEYS = Object.keys(DRAWN).sort((a, b) => b.length - a.length);
  const ICRX = ICKEYS.length ? new RegExp("(" + ICKEYS.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")️?(?![‍\u{1F3FB}-\u{1F3FF}])", "gu") : null;
  const IC_SKIP = "input,textarea,select,option,script,style,svg,canvas,title,noscript,[contenteditable],.sk-noic";
  const hasIc = t => { ICRX.lastIndex = 0; return ICRX.test(t); };
  function swapText(n) {
    const s = n.data, par = n.parentElement;
    if (!par || !hasIc(s) || par.closest(IC_SKIP)) return;
    const frag = document.createDocumentFragment(); let last = 0, m;
    ICRX.lastIndex = 0;
    while ((m = ICRX.exec(s))) {
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      const sp = document.createElement("span");
      sp.className = "sk-ic"; sp.setAttribute("role", "img"); sp.setAttribute("aria-label", m[1]); sp.innerHTML = DRAWN[m[1]];
      frag.appendChild(sp); last = m.index + m[0].length;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    n.replaceWith(frag);
  }
  function iconize(root) {
    if (!ICRX || !root) return;
    if (root.nodeType === 3) return swapText(root);
    if (root.nodeType !== 1 || (root.closest && root.closest(IC_SKIP))) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) if (hasIc(w.currentNode.data)) list.push(w.currentNode);
    list.forEach(swapText);
  }
  if (ICRX) {
    new MutationObserver(ms => { for (const m of ms) { if (m.type === "characterData") swapText(m.target); else m.addedNodes.forEach(iconize); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
    iconize(document.body);
  }

  /* ---------- the end of the game: a podium, the money counting up, and a few awards ---------- */
  const BACK = [];  // things the skin has open that Android's Back should close first (bridge.js asks window.__skinBack)
  window.__skinBack = () => { const f = BACK[BACK.length - 1]; if (f) { f(); return true; } return false; };
  function awards() {
    const n = G.cfg.teams, L = G.S.log || [], z = () => Array(n + 1).fill(0);
    const pot = z(), dbl = z(), imp = z(), rent = z(), fixed = z(), sq = z();
    L.forEach(e => {
      if (!e || !e.team) return;
      pot[e.team] += e.potin || 0;
      if (e.d1 && e.d1 === e.d2) dbl[e.team]++;
      if (e.dec && e.dec.imp >= 0) imp[e.team]++;
      if (e.owner && e.owner !== e.team && e.rent) rent[e.owner] += e.rent;
      if (e.potout > 0) fixed[e.team] += e.potout;
    });
    G.S.st.forEach(v => { const o = Math.floor(v / 10); if (o) sq[o]++; });
    const best = arr => { const m = Math.max(...arr.slice(1)); if (m <= 0) return null; return { who: arr.map((v, t) => t && v === m ? t : 0).filter(Boolean), v: m }; };
    const scv = [0]; for (let t = 1; t <= n; t++) scv.push(G.S.sc && G.S.sc[t] && E.scVal ? E.scVal(G.S.sc[t]) : 0);
    const list = [
      ...(G.S.sc ? [["📊", "Best balanced", scv, v => `Trust, delivery and risk worth ${signed(v)} at the end`]] : []),
      ["🎯", "Root cause hunter", fixed, v => `Got ${money(v)} back from the pot by fixing the cause`],
      ["💡", "Kaizen champion", imp, v => `${v} improvement${v > 1 ? "s" : ""} made`],
      ["🏛️", "Landlord of the year", rent, v => `${money(v)} collected from other teams`],
      ["🗑️", "Waste magnet", pot, v => `${money(v)} paid into the pot`],
      ["🎲", "Lucky dice", dbl, v => `${v} double${v > 1 ? "s" : ""} rolled`],
      ["🏗️", "Property tycoon", sq, v => `${v} square${v > 1 ? "s" : ""} owned`]];
    const t$ = x => typeof T === "function" ? T(x) : x;  // in the board's own words
    return list.map(([ic, name, arr, say]) => { const b = best(arr); return b && b.who.length < n ? { ic, name: t$(name), who: b.who, line: t$(say(b.v)) } : null; }).filter(Boolean).slice(0, 3);
  }
  function podium(then) {
    const n = G.cfg.teams, dr = typeof decRank === "function" && decRank() && typeof decidePts === "function";
    const nw = E.netWorth(G.S, G.cfg), dst = dr ? stats() : null;
    const val = t => dr ? dst[t - 1].pts : nw[t - 1];
    const order = Array.from({ length: n }, (_, i) => i + 1).sort((a, b) => val(b) - val(a));
    const rank = t => 1 + order.filter(x => val(x) > val(t)).length;
    const top = val(order[0]), tie = order.filter(t => val(t) === top);
    const cash = isCash() && !dr, fmt = v => dr ? ptsTxt(v) + " pts" : money(v);
    const max = Math.max(1, ...order.map(val));
    const moods = ["happy", "smug", "neutral", "worried"];
    const slot = t => { const k = rank(t); return `<div class="pod-col p${Math.min(k, 3)}" style="--c:${teamHex(t)}" data-t="${t}">
        <div class="pod-char"><div class="pod-fig">${face(t, moods[Math.min(k, 4) - 1], "bust")}</div></div>
        <div class="pod-name">${e$(teamName(t))}</div>
        <div class="pod-amt" data-v="${val(t)}">${fmt(0)}</div>
        ${cash ? `<div class="pod-notes">${Array.from({ length: Math.max(1, Math.round(7 * Math.max(0, val(t)) / max)) }, (_, i) => `<i style="--i:${i};--r:${(((t * 7 + i * 13) % 9) - 4) * 1.4}deg"></i>`).join("")}</div>` : ""}
        <div class="pod-block"><b>${k}</b></div></div>`; };
    const three = order.slice(0, 3), stage = [three[1], three[0], three[2]].filter(Boolean);
    const rest = order.slice(3), aw = awards();
    const el = document.createElement("div");
    el.className = "pod"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Final standings");
    el.innerHTML = `<div class="pod-bg"></div><div class="pod-in">
      <header class="pod-top">${tie.length > 1 ? `<p class="pod-kick">After ${G.cfg.rounds} round${G.cfg.rounds === 1 ? "" : "s"}…</p><h2>It's a draw!</h2>` : `<p class="pod-kick">${/^you$/i.test(teamName(order[0])) ? "And the winner is… you!" : "And the winner is…"}</p><h2>${e$(teamName(order[0]))}</h2>`}<p>Final standings · ${dr ? "decisions score" : "net worth"}</p></header>
      <div class="pod-stage">${stage.map(slot).join("")}</div>
      ${rest.length ? `<div class="pod-rest">${rest.map(t => `<div class="pod-row" style="--c:${teamHex(t)}"><b>${rank(t)}</b><span class="sk-fc">${face(t, "worried", "head")}</span><span>${e$(teamName(t))}</span><em>${fmt(val(t))}</em></div>`).join("")}</div>` : ""}
      ${aw.length ? `<div class="pod-awards">${aw.map((a, i) => `<div class="pod-aw" style="--i:${i}"><span class="pod-awi">${a.ic}</span><div><small>${e$(a.name)}</small><b>${a.who.map(t => e$(teamName(t))).join(" & ")}</b><span>${e$(a.line)}</span></div></div>`).join("")}</div>` : ""}
      <div class="pod-foot"><button class="primary pod-go">See the results</button></div></div>`;
    document.body.appendChild(el);
    let done = false;
    const close = () => { if (done) return; done = true; BACK.splice(BACK.indexOf(close), 1); el.classList.add("out"); setTimeout(() => { el.remove(); then(); }, 260); };
    BACK.push(close);
    el.querySelector(".pod-go").addEventListener("click", close);
    // the money counts up once each block is up
    el.querySelectorAll(".pod-amt").forEach((a, i) => {
      const v = +a.dataset.v, col = a.closest(".pod-col"), k = col ? +col.className.match(/p(\d)/)[1] : 3, delay = still ? 0 : [0, 1250, 650, 300][k];
      if (still) { a.textContent = fmt(v); return; }
      setTimeout(() => {
        const t0 = performance.now(), D = 1100;
        const step = now => { const q = Math.min(1, (now - t0) / D); a.textContent = fmt(Math.round(v * (1 - Math.pow(1 - q, 3)))); if (q < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step); snd(k === 1 ? "jackpot" : "coins"); buzz(k === 1 ? [20, 40, 30] : 10);
      }, delay + 350);
    });
    if (!still) setTimeout(() => { try { confetti(["#B4F03C", "#FFD23F", "#EEF1FA", teamHex(order[0])], 120); } catch (e) {} }, 1700);
    setTimeout(() => { const b = el.querySelector(".pod-go"); if (b) b.focus(); }, 400);
  }
  const origFinal = window.showFinal;
  if (typeof origFinal === "function") {
    window.showFinal = function () {
      const key = G.cfg && (G.cfg.code + "|" + G.startedAt);
      if (G.cfg && isOver() && !story() && !(typeof TEST !== "undefined" && TEST.on) && G.cfg.teams > 1 && G.podKey !== key) {
        G.podKey = key; const args = arguments;
        try { return podium(() => origFinal.apply(this, args)); } catch (e) {}
      }
      return origFinal.apply(this, arguments);
    };
  }

  /* ---------- the board: owners' faces on their squares, a hop for every step, a squash and a puff of dust on landing ---------- */
  const origBoard = window.renderBoard;
  if (typeof origBoard === "function") window.renderBoard = function (V) {
    const r = origBoard.apply(this, arguments);
    try {
      if (!story() && V && V.st) for (let i = 0; i < 40; i++) {
        const el = document.querySelector(`.tile[data-i="${i}"]`); if (!el) continue;
        const owner = Math.floor(V.st[i] / 10); let b = el.querySelector(".sk-own");
        if (owner > 0) {
          const key = owner + "|" + teamName(owner);
          if (!b) { b = document.createElement("span"); b.className = "sk-own"; b.setAttribute("aria-hidden", "true"); el.appendChild(b); }
          if (b.dataset.k !== key) { b.dataset.k = key; b.style.setProperty("--c", teamHex(owner)); b.innerHTML = face(owner, "happy", "head"); }
          const own = el.querySelector(".pr .own"), sm = own && own.querySelector(".sm");
          if (own) { own.classList.toggle("sk-dot", !!sm && sm.textContent.trim() === "●"); if (!own.querySelector(".sk-of")) own.insertAdjacentHTML("afterbegin", `<span class="sk-of">${face(owner, "happy", "head")}</span>`); }
        } else if (b) b.remove();
      }
    } catch (e) {}
    return r;
  };
  const origTokens = window.renderTokens;
  if (typeof origTokens === "function") window.renderTokens = function () {
    const r = origTokens.apply(this, arguments);
    try { if (G.anim && !still) { const c = document.querySelector(`[data-tk="${G.anim.pos}"]`); if (c) { c.classList.remove("sk-step"); void c.offsetWidth; c.classList.add("sk-step"); } } } catch (e) {}
    return r;
  };
  function land(pos) {
    if (still) return;
    const c = document.querySelector(`[data-tk="${pos}"]`), tile = c && c.closest(".tile"); if (!c || !tile) return;
    c.classList.remove("sk-step", "sk-land"); void c.offsetWidth; c.classList.add("sk-land");
    setTimeout(() => c.classList.remove("sk-land"), 500);
    const r = c.getBoundingClientRect(), sz = Math.max(18, Math.min(46, tile.getBoundingClientRect().width * .7));
    const d = document.createElement("div");
    d.className = "sk-dust"; d.style.left = r.left + r.width / 2 + "px"; d.style.top = r.top + r.height / 2 + "px"; d.style.setProperty("--s", sz + "px");
    d.innerHTML = Array.from({ length: 6 }, (_, k) => `<i style="--a:${k * 60 + 15}deg"></i>`).join("");
    document.body.appendChild(d); setTimeout(() => d.remove(), 700);
    buzz(12);
  }
  const origWalk = window.walk;
  if (typeof origWalk === "function") window.walk = async function (V, t, from, steps, dir) {
    const r = await origWalk.apply(this, arguments);
    try { if (steps) land((((from + dir * steps) % 40) + 40) % 40); } catch (e) {}
    return r;
  };

  /* ---------- Career shop: spend coins on outfits for your character ----------
     What you own and what you're wearing live in the Career save (K.shop). Wearing an outfit changes your character
     everywhere (menu, Career, your face on the board); taking it off puts back exactly what you had. */
  const SHOP = [
    { id: "party", name: "Month end party", price: 150, blurb: "Party hat. Someone's brought a cake.", look: { hat: "party", hatc: "#F06BA8", top: "tee", topc: "#F2C94C" } },
    { id: "gi", name: "Dojo gi", price: 200, blurb: "A proper karate gi. Wear your belt with pride.", look: { hat: "none", top: "gi", topc: "#FFFFFF", bottoms: "joggers", botc: "#F4F4F4", shoes: "trainers", shoec: "#4F4F4F" } },
    { id: "chef", name: "Canteen legend", price: 250, blurb: "Chef's whites. Standard work, but for bacon rolls.", look: { hat: "chef", top: "tee", topc: "#FFFFFF", bottoms: "chinos", botc: "#4F4F4F" } },
    { id: "viking", name: "Kaizen Viking", price: 300, blurb: "Horns on. Raiding waste wherever it hides.", look: { hat: "viking", top: "jumper", topc: "#8B5E3C", bottoms: "joggers", botc: "#4F4F4F", shoes: "boots" } },
    { id: "grad", name: "Graduation day", price: 350, blurb: "Mortarboard and gown. You passed the Green Belt. Probably.", look: { hat: "grad", hatc: "#FFD23F", top: "hoodie", topc: "#1E1E24", bottoms: "chinos", botc: "#1E1E24", shoes: "smart" } },
    { id: "tophat", name: "Boardroom boss", price: 450, blurb: "Top hat and tie. Signs off the business case.", look: { hat: "tophat", hatc: "#E5484D", top: "shirt", topc: "#FFFFFF", tiec: "#1F3A93", bottoms: "chinos", botc: "#1E1E24", shoes: "smart" } },
    { id: "crown", name: "Royal visit", price: 600, blurb: "The crown. For a ribbon-cutting on the new canteen.", look: { hat: "crown", top: "shirt", topc: "#FFFFFF", tiec: "#9B51E0", bottoms: "chinos", botc: "#1F3A93", shoes: "smart" } }];
  /* your counter: finishes change what it's made of, add-ons go with any finish. Each is bought once */
  const CTR_SHOP = [
    { id: "fin-chrome", kind: "finish", v: "chrome", name: "Chrome", price: 300, blurb: "Polished like a new tool chest." },
    { id: "fin-gold", kind: "finish", v: "gold", name: "Gold", price: 800, blurb: "Solid gold. Well, gold-coloured." },
    { id: "add-plinth", kind: "add", v: "plinth", name: "Plinth", price: 250, blurb: "A marble stand with a gold trim. Your colour on top." },
    { id: "add-glow", kind: "add", v: "glow", name: "Glow", price: 200, blurb: "A soft glow in your team colour." },
    { id: "add-sparkle", kind: "add", v: "sparkle", name: "Sparkle", price: 400, blurb: "Little glints that come and go." }];
  const PROFILE = "ci-app-profile-v1", CAREER = "ci-app-career-v1";
  const career = () => typeof appCareer === "function" ? appCareer() : null;
  const shopState = () => { const K = career(); if (!K) return null; if (!K.shop) K.shop = { own: [], wear: null, prev: null }; if (!K.shop.ctr) K.shop.ctr = { finish: "plastic" }; return K.shop; };
  const saveAll = () => { try { const K = career(), me = typeof appMe === "function" && appMe(); if (K) localStorage.setItem(CAREER, JSON.stringify(K)); if (me) localStorage.setItem(PROFILE, JSON.stringify(me)); } catch (e) {} };
  function takeOff() {
    const S = shopState(), me = appMe(); if (!S || !me || !S.wear) return;
    if (S.prev) Object.entries(S.prev).forEach(([k, v]) => { if (v === "-") delete me.look[k]; else me.look[k] = v; });
    S.wear = null; S.prev = null;
  }
  function wear(id) {
    const S = shopState(), me = appMe(), it = SHOP.find(x => x.id === id); if (!S || !me || !it) return;
    takeOff();
    S.prev = {}; Object.keys(it.look).forEach(k => { S.prev[k] = k in me.look ? me.look[k] : "-"; });  // "-": you didn't have one
    Object.assign(me.look, it.look); S.wear = id;
  }
  function refreshMe() {  // redraw everything that shows your character
    try { faceCacheClear(); } catch (e) {}
    try { if (typeof HOME !== "undefined" && HOME.on && typeof showHome === "function" && !document.getElementById("car")) showHome(HOME.mode === "play" ? "menu" : HOME.mode); } catch (e) {}
    try { const car = document.querySelector("#car .car-av"); if (car && typeof CH !== "undefined") car.innerHTML = CH.svg(Object.assign({}, appMe().look, { belt: typeof appBelt === "function" ? appBelt() : null }), { crop: "bust", mood: "happy" }); } catch (e) {}
    try { if (G.cfg && !(typeof HOME !== "undefined" && HOME.on)) renderAll(); } catch (e) {}
  }
  function openShop() {
    const K = career(), me = typeof appMe === "function" && appMe(); if (!K || !me) return;
    const S = shopState();
    let el = document.getElementById("sk-shop"); if (el) el.remove();
    el = document.createElement("div"); el.id = "sk-shop"; el.className = "sk-shop"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Shop");
    const belt = typeof appBelt === "function" ? appBelt() : null;
    let tab = "outfits";
    const ctrTab = flash => {
      const c = S.ctr, hex = (C.colours[0] || { hex: "#E5484D" }).hex, k0 = typeof window.MY_PIECE === "function" ? window.MY_PIECE() : 0, opt = window.MY_PIECE_OPTS ? window.MY_PIECE_OPTS() : {};
      const row = it => { const own = S.own.includes(it.id), on = it.kind === "finish" ? c.finish === it.v : !!c[it.v], short = it.price - K.coins, o = it.kind === "finish" ? Object.assign({}, opt, { finish: it.v }) : Object.assign({}, opt, { [it.v]: true });
        return `<div class="sk-item ${on ? "on" : ""} ${flash === it.id ? "flash" : ""}"><div class="sk-item-pv sk-ctr-pv"><span class="tok c3" style="--c:${hex}">${pieceSvg(k0, hex, o)}</span>${on ? `<span class="sk-wearing">${it.kind === "finish" ? "In use" : "On"}</span>` : ""}</div>
          <b>${e$(it.name)}</b><small>${e$(it.blurb)}</small>
          ${own ? `<button class="cc-btn ${on ? "ghost" : ""}" data-shop="cuse" data-id="${it.id}">${it.kind === "finish" ? (on ? "Back to plain" : "Use it") : (on ? "Take it off" : "Put it on")}</button>`
            : `<button class="cc-btn ${short > 0 ? "ghost" : ""}" data-shop="cbuy" data-id="${it.id}" ${short > 0 ? "disabled" : ""}>🪙 ${it.price}${short > 0 ? ` · need ${short} more` : " · Buy"}</button>`}</div>`; };
      return `<div class="sk-ctr-me"><span class="tok c3" style="--c:${hex}">${pieceSvg(k0, hex, opt)}</span><div><b>Your counter</b><small>Pick the piece, then dress it up. Only yours gets the finish and extras: everyone else stays plain.</small>
          <div class="sk-ctr-pick">${PIECES.map((p, k) => `<button class="${k === k0 ? "on" : ""}" data-shop="cpiece" data-id="${p[2]}" title="${e$(p[0])}" aria-pressed="${k === k0}"><span class="tok c3" style="--c:${hex}">${pieceSvg(k, hex)}</span></button>`).join("")}</div></div></div>
        <h3 class="sk-shop-h">Finishes</h3><div class="sk-shop-grid">${CTR_SHOP.filter(x => x.kind === "finish").map(row).join("")}</div>
        <h3 class="sk-shop-h">Extras</h3><div class="sk-shop-grid">${CTR_SHOP.filter(x => x.kind === "add").map(row).join("")}</div>`;
    };
    const draw = (flash) => {
      el.innerHTML = `<header class="sk-shop-top"><h2>🛍️ Shop</h2><span class="sk-coins">🪙 ${Number(K.coins).toLocaleString("en-GB")}</span><button class="cc-x" data-shop="close" aria-label="Close">✕</button></header>
        <nav class="sk-shop-tabs"><button data-shop="tab" data-id="outfits" class="${tab === "outfits" ? "on" : ""}">👕 Outfits</button><button data-shop="tab" data-id="counter" class="${tab === "counter" ? "on" : ""}">♟️ Your counter</button></nav>
        ${tab === "counter" ? ctrTab(flash) : `<p class="sk-shop-lead">Outfits for your character. Earn coins with stars in Career missions and belt exams. Buy once, wear any time.</p>
        <div class="sk-shop-grid">${SHOP.map(it => {
          const own = S.own.includes(it.id), on = S.wear === it.id, short = it.price - K.coins;
          const look = Object.assign({}, me.look, it.look, { belt });
          return `<div class="sk-item ${on ? "on" : ""} ${flash === it.id ? "flash" : ""}"><div class="sk-item-pv">${CH.svg(look, { crop: "bust", mood: on ? "happy" : "smug" })}${on ? `<span class="sk-wearing">Wearing</span>` : ""}</div>
            <b>${e$(it.name)}</b><small>${e$(it.blurb)}</small>
            ${own ? `<button class="cc-btn ${on ? "ghost" : ""}" data-shop="${on ? "off" : "wear"}" data-id="${it.id}">${on ? "Take it off" : "Wear it"}</button>`
              : `<button class="cc-btn ${short > 0 ? "ghost" : ""}" data-shop="buy" data-id="${it.id}" ${short > 0 ? "disabled" : ""}>🪙 ${it.price}${short > 0 ? ` · need ${short} more` : " · Buy"}</button>`}</div>`;
        }).join("")}</div>`}`;
    };
    draw();
    document.body.appendChild(el);
    const close = () => { const i = BACK.indexOf(close); if (i >= 0) BACK.splice(i, 1); el.remove(); };
    BACK.push(close);
    el.addEventListener("click", ev => {
      const b = ev.target.closest("[data-shop]"); if (!b) return;
      const a = b.dataset.shop, id = b.dataset.id, it = SHOP.find(x => x.id === id);
      if (a === "close") return close();
      if (a === "tab") { tab = id; draw(); return; }
      const ci = CTR_SHOP.find(x => x.id === id), c = S.ctr;
      const apply = x => { if (x.kind === "finish") c.finish = c.finish === x.v ? "plastic" : x.v; else c[x.v] = !c[x.v]; };
      if (a === "cpiece") { me.piece = id; snd("click"); saveAll(); refreshMe(); draw(); return; }
      if (a === "cbuy" && ci && K.coins >= ci.price && !S.own.includes(id)) { K.coins -= ci.price; S.own.push(id); if (ci.kind === "finish") c.finish = ci.v; else c[ci.v] = true; snd("jackpot"); buzz([20, 40, 30]); saveAll(); refreshMe(); draw(id); return; }
      if (a === "cuse" && ci && S.own.includes(id)) { apply(ci); snd("tada"); buzz(15); saveAll(); refreshMe(); draw(id); return; }
      if (a === "buy" && it && K.coins >= it.price && !S.own.includes(id)) { K.coins -= it.price; S.own.push(id); wear(id); snd("jackpot"); buzz([20, 40, 30]); saveAll(); refreshMe(); draw(id); return; }
      if (a === "wear" && it) { wear(id); snd("tada"); buzz(15); saveAll(); refreshMe(); draw(id); return; }
      if (a === "off") { takeOff(); snd("tick"); saveAll(); refreshMe(); draw(); }
    });
  }
  // a Shop button on the Career screen
  new MutationObserver(() => {
    const kp = document.querySelector("#car .car-me .car-who");
    if (kp && !kp.querySelector(".sk-shop-btn")) {
      const b = document.createElement("button"); b.className = "cc-btn sk-shop-btn"; b.type = "button";
      const S = shopState(), it = S && S.wear && SHOP.find(x => x.id === S.wear);
      b.innerHTML = `🛍️ Shop${it ? ` <small>· wearing ${e$(it.name)}</small>` : ""}`;
      b.addEventListener("click", openShop); kp.appendChild(b);
    }
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- board colours: the table, panels and lines behind the board (the squares stay paper, so they're always easy to read) ---------- */
  const THEMES = [["navy", "Classic navy", "#10173A", "#33407F"], ["blueprint", "Blueprint", "#0E2A52", "#3F74BD"], ["felt", "Card table", "#0F2E22", "#2F6A55"],
    ["night", "Night shift", "#0B0D14", "#3A4256"], ["plum", "Plum", "#24133A", "#5A3C84"], ["brick", "Brick", "#2E1613", "#6E3D32"]];
  const themeNow = () => { try { const t = localStorage.getItem("ci-app-theme"); return THEMES.some(x => x[0] === t) ? t : "navy"; } catch (e) { return "navy"; } };
  const applyTheme = id => { if (id === "navy") delete document.documentElement.dataset.skTheme; else document.documentElement.dataset.skTheme = id; };
  applyTheme(themeNow());

  /* ---------- sound: recorded instruments and modelled sounds (skin/sounds.js) in place of the beeps ----------
     Decoded once, after the first tap (browsers only allow sound from then). Until they're ready, or if a phone can't decode
     them, the old synth plays instead. Same volume knob, same On/Off. */
  const REC = window.SkinSounds || {}, BUFS = {};
  const VARY = { step: .07, tick: .04, click: .05, deal: .08, card: .05, dice: .05, coins: .06, crack: .05, boots: .03 };  // a little pitch wobble so repeats don't sound copied
  const LEVEL = { step: .8, click: .9 };
  let recState = 0, recOut = null;
  function recBus(c) {  // our own output: the volume knob, then a gentle safety limiter (the sounds are already balanced)
    if (recOut && recOut.ctx === c) return recOut;
    const g = c.createGain(), k = c.createDynamicsCompressor();
    k.threshold.value = -4; k.knee.value = 6; k.ratio.value = 4; k.attack.value = .003; k.release.value = .15;
    g.connect(k); k.connect(c.destination); recOut = { ctx: c, g }; return recOut;
  }
  function loadRec() {
    if (recState || !Object.keys(REC).length || typeof ac !== "function") return;
    const c = ac(); if (!c) return; recState = 1;
    const names = Object.keys(REC);
    const next = () => {  // one at a time, so the game never stutters while they decode
      const k = names.shift(); if (!k) { recState = 2; return; }
      try {
        const bin = atob(REC[k]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const done = b => { if (b) BUFS[k] = b; setTimeout(next, 0); };
        const p = c.decodeAudioData(u.buffer, done, () => done(null)); if (p && p.catch) p.catch(() => {});
      } catch (e) { setTimeout(next, 0); }
    };
    next();
  }
  document.addEventListener("pointerdown", () => setTimeout(loadRec, 50), { capture: true, passive: true });
  document.addEventListener("keydown", () => setTimeout(loadRec, 50), { capture: true, passive: true });
  function playRec(k) {
    const b = BUFS[k]; if (!b || typeof ac !== "function") return false;
    const c = ac(); if (!c) return false;
    try {
      const o = recBus(c), src = c.createBufferSource(), g = c.createGain();
      o.g.gain.value = (typeof VOLS !== "undefined" && typeof SND !== "undefined" ? VOLS[SND.vol] : 1) * .95;
      src.buffer = b; const w = VARY[k]; if (w) src.playbackRate.value = 1 + (Math.random() * 2 - 1) * w;
      g.gain.value = LEVEL[k] || 1; src.connect(g); g.connect(o.g); src.start();
      return true;
    } catch (e) { return false; }
  }
  if (typeof SFX !== "undefined") Object.keys(REC).forEach(k => {
    const synth = SFX[k];
    SFX[k] = function () { if (!playRec(k) && typeof synth === "function") synth.apply(this, arguments); };
  });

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
          const snd0 = [...body.querySelectorAll("section h3")].find(h => h.textContent.trim() === "Sound");
          if (snd0 && !snd0.parentNode.querySelector(".sk-credit")) snd0.parentNode.insertAdjacentHTML("beforeend", `<div class="note sk-credit">Instrument recordings from the Fluid R3 GM soundfont by Frank Wen (CC BY 3.0), via the MIDI.js soundfonts.</div>`);
          const th = document.createElement("div");
          th.className = "sk-set sk-themes";
          th.innerHTML = `<span class="lab">Board colours</span><div class="sk-sw">${THEMES.map(([id, name, a, l]) => `<button class="sk-swb ${themeNow() === id ? "on" : ""}" data-sk-theme="${id}" style="--a:${a};--l:${l}" aria-pressed="${themeNow() === id}"><i></i>${e$(name)}</button>`).join("")}</div>`;
          row.after(th);
          th.addEventListener("click", ev => {
            const t = ev.target.closest("[data-sk-theme]"); if (!t) return;
            try { localStorage.setItem("ci-app-theme", t.dataset.skTheme); } catch (e) {}
            applyTheme(t.dataset.skTheme); buzz(10); snd("tick");
            th.querySelectorAll("[data-sk-theme]").forEach(x => { const on = x === t; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
          });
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
  window.__skin = { bigRoll, ceoWalk, auditorPop, face, lookFor, isCash, noteBurst, pop, podium, awards, openShop, SHOP, BUFS, playRec, loadRec, banner: () => { TURN.last = ""; maybeBanner(); } };
})();
