/* Senior Leadership board: the scorecard and the dilemmas.
   Every team has Trust, Delivery and Risk (0 to 10, starting at 5) alongside the budget. Audits and pitfalls are real
   situations where every option trades something off, so there's no clean right answer: the room talks it through first,
   then sees the options, then sees how its choice landed. A meter in the red costs £50 into the pot every turn; passing
   Year End with all three in the green collects the pot; at the end each point either side of 5 is worth £50.
   The rules live in the engine (cfg.sc); this file is how they look. */
(function () {
  "use strict";
  if (typeof G === "undefined" || typeof E === "undefined") return;
  const on = () => !!(G.cfg && G.cfg.sc && G.S && G.S.sc);
  const $q = s => document.querySelector(s);
  const e$ = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MET = [["Trust", "🤝"], ["Delivery", "📦"], ["Risk", "⚠️"]];
  const zone = (i, v) => i < 2 ? (v <= 2 ? "red" : v >= 6 ? "green" : "amber") : (v >= 8 ? "red" : v <= 4 ? "green" : "amber");
  const goodWay = (i, d) => i < 2 ? d > 0 : d < 0;
  const TALK = 120;  // seconds on the clock for talking a dilemma through; the presenter can add time or skip it
  const thm = () => (typeof TH !== "undefined" && TH) || {};

  /* ---------- little pieces ---------- */
  function bars(m, cls) {
    return `<div class="sc-m ${cls || ""}">${MET.map(([n], i) => `<div class="sc-row ${zone(i, m[i])}" title="${n}: ${m[i]} out of 10${i === 2 ? " (lower is better)" : ""}"><span class="sc-n">${n}</span><span class="sc-bar">${Array.from({ length: 10 }, (_, k) => `<i class="${k < m[i] ? "f" : ""}"></i>`).join("")}</span><b>${m[i]}</b></div>`).join("")}</div>`;
  }
  function chips(v) {
    if (!v || !v.some(Boolean)) return `<span class="sc-chip flat">No change</span>`;
    return v.map((d, i) => d ? `<span class="sc-chip ${goodWay(i, d) ? "good" : "bad"}">${MET[i][0]} ${d > 0 ? "▲" : "▼"}${Math.abs(d) > 1 ? Math.abs(d) : ""}</span>` : "").join("");
  }
  const costTxt = c => c < 0 ? `saves ${money(-c)}` : money(c);
  const fmtClock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  /* what the team is facing: the situation and the question for the room, for an audit, a spot audit or a pitfall */
  function facing(kind, P) {
    const th = thm();
    if (kind === "waste") { const p = th.pitfalls && th.pitfalls[P.dest]; return p ? { sit: p.sit, ask: p.ask, title: SQ[P.dest].name } : null; }
    const card = kind === "spot" ? P.spotCard : P.card, a = C.audits[card - 1];
    return a ? { sit: a.issue, ask: (th.auditAsk || [])[card - 1] || "What would you really do here, and what would it cost?", title: kind === "spot" ? "Spot audit" : "Audit", lesson: a.lesson } : null;
  }
  const poolOf = (kind, P) => typeof optPoolOf === "function" ? optPoolOf(kind, P) : null;
  const setOf = (kind, P) => typeof optSetOf === "function" ? optSetOf(kind, P) : null;
  const picked = (kind) => { const d = G.dec || {}; return kind === "audit" ? d.audit : kind === "spot" ? d.spotAudit : d.wfix; };

  /* ---------- the talk timer: one clock, shared by the panel, the popup and the presenter's window ---------- */
  const TK = { key: "", left: TALK, t: 0, shown: {} };
  const tkKey = (kind, P) => `${G.S.log.length}:${P.A}:${kind}`;
  function tkStart(key) {
    if (TK.key === key) return;
    clearInterval(TK.t); TK.key = key; TK.left = TALK;
    TK.t = setInterval(() => { TK.left = Math.max(0, TK.left - 1); document.querySelectorAll(".ld-clock").forEach(el => { el.textContent = fmtClock(TK.left); el.classList.toggle("up", TK.left === 0); }); if (!TK.left) clearInterval(TK.t); }, 1000);
  }
  const revealed = key => !!TK.shown[key];
  function reveal(key) { TK.shown[key] = 1; clearInterval(TK.t); }

  function talkBox(f, key, act) {
    return `<div class="ld-talk"><div class="ld-sit">${e$(f.sit)}</div>
      <div class="ld-ask"><span class="ld-lab">Talk it through</span><b>${e$(f.ask)}</b><span class="ld-tip">Ask the quietest person first. Then hear from someone who disagrees.</span></div>
      <div class="ld-row"><span class="ld-clock">${fmtClock(TK.key === key ? TK.left : TALK)}</span><button class="btn" ${act}="more">+30s</button><button class="primary" ${act}="show">Show the options</button></div></div>`;
  }

  /* ---------- the options, and how the choice landed ---------- */
  function optsHtml(kind, P, o, act, fx) {
    const pool = poolOf(kind, P), set = setOf(kind, P); if (!pool || !set) return "";
    const pk = picked(kind) || 0;
    return `<div class="${fx ? "fx-abc opts" : "opts"} ld-opts">${set.map(([oi, cost], j) => {
      const ok = o && o.set && o.set[j] ? o.set[j].ok : true, k = j + 1;
      return fx ? `<button class="fx-pick" data-fx="pick" data-k="${act}" data-v="${k}" ${ok ? "" : "disabled"}><span class="l">${"ABC"[j]}</span><span class="t">${e$(pool[oi][0])}</span><span class="p">${costTxt(cost)}</span></button>`
        : `<button class="opt ${pk === k ? "on" : ""}" data-act="${act}" data-v="${k}" ${ok ? "" : "disabled"}><span class="k">${"ABC"[j]}</span><span>${e$(pool[oi][0])}${ok ? "" : "<small>not enough cash</small>"}</span><span class="p num">${costTxt(cost)}</span></button>`;
    }).join("")}</div>`;
  }
  function landed(kind, P) {
    const pk = picked(kind), set = setOf(kind, P), pool = poolOf(kind, P); if (!pk || !set || !pool) return "";
    const R = E.resolve(G.S, P, G.dec), k = kind === "audit" ? R.choice : kind === "spot" ? R.spotChoice : R.wchoice, row = set[k - 1]; if (!row) return "";
    const w = pool[row[0]];
    return `<div class="ld-landed"><span class="ld-lab">How it landed</span><div class="ld-chips">${chips(w[4])}</div><p>${e$(w[3])}</p></div>`;
  }

  /* the side panel: the situation and the question first, then the options, then how it landed */
  const _auditBlock = window.auditBlock;
  if (typeof _auditBlock === "function") window.auditBlock = function (id, title, card, cOk, pk, act) {
    if (!on() || !G.P) return _auditBlock.apply(this, arguments);
    const kind = act === "wfix" ? "waste" : act, P = G.P, f = facing(kind, P); if (!f || !setOf(kind, P) || !setOf(kind, P)[0][3]) return _auditBlock.apply(this, arguments);
    const key = tkKey(kind, P), O = E.options(G.S, P, G.dec), o = kind === "audit" ? O.audit : kind === "spot" ? O.spot : O.wfix;
    const head = `<div class="sec-lab">${e$(f.title)}: ${kind === "waste" ? "what do you do about it?" : "what do you do?"}</div>`;
    if (!revealed(key) && !pk) { tkStart(key); return `<div class="choice ld" id="${id}">${head}${talkBox(f, key, "data-ld")}</div>`; }
    return `<div class="choice ld" id="${id}">${head}<div class="ab-issue">${e$(f.sit)}</div>${optsHtml(kind, P, o, act)}${landed(kind, P)}</div>`;
  };
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("#turn [data-ld], #tc [data-ld]"); if (!b || !on() || !G.P) return;
    e.stopPropagation();
    const id = b.closest(".choice") && b.closest(".choice").id, kind = id === "auditBlock" ? "audit" : id === "spotBlock" ? "spot" : "waste", key = tkKey(kind, G.P);
    if (b.dataset.ld === "more") { TK.left += 30; document.querySelectorAll(".ld-clock").forEach(el => el.textContent = fmtClock(TK.left)); return; }
    if (b.dataset.ld === "show") { reveal(key); renderTurn(); try { pvRender(); } catch (x) {} }
  }, true);

  /* the big popup: the same three steps */
  function momentFor(kind, P, base) {
    const f = facing(kind, P); if (!f) return base;
    const key = tkKey(kind, P), O = E.options(G.S, P, G.dec), o = kind === "audit" ? O.audit : kind === "spot" ? O.spot : O.wfix;
    tkStart(key);
    const pot = kind === "waste" ? ` <b>${money(P.waste)} into the pot.</b>` : "";
    return Object.assign({}, base, { sub: `<b>${e$(f.title)}.</b>${pot}`,
      extra: `<div class="ld-fx">${talkBox(f, key, "data-ldx")}<div class="ld-fxopts" hidden><div class="ld-sit">${e$(f.sit)}</div>${optsHtml(kind, P, o, kind === "waste" ? "wfix" : kind, true)}</div></div>`,
      art: kind === "waste" ? base.art : null, ldKey: key });
  }
  if (typeof MOMENTS === "object") {
    ["audit", "spotaudit", "waste"].forEach(k => {
      const orig = MOMENTS[k];
      MOMENTS[k] = P => { const base = orig(P); if (!on() || !P || !P.team) return base; const kind = k === "spotaudit" ? "spot" : k; if (kind === "waste" && !P.wfix) return base; const s = setOf(kind, P); return s && s[0] && s[0][3] ? momentFor(kind, P, base) : base; };
    });
    MOMENTS.ldlanded = d => ({ c: "#3D6FD9", title: "HOW IT LANDED", cols: (typeof LETTER !== "undefined" && LETTER.lime) || undefined,
      sub: `<b>${e$(d.text)}</b>`, extra: `<div class="ld-landed big"><div class="ld-chips">${chips(d.v)}</div><p>${e$(d.why)}</p>${d.lesson ? `<p class="ld-lesson">${e$(d.lesson)}</p>` : ""}</div>`,
      kev: ["thumbs", d.v && d.v.filter(Boolean).length ? "Every call costs something." : "Steady."], sfx: [[0, "whoosh"], [500, "tick"]] });
  }
  const _moment = window.moment;
  if (typeof _moment === "function") window.moment = function (kind) {
    const p = _moment.apply(this, arguments);
    const st = FX.active, box = $q("#fx .ld-fx");
    if (on() && st && box) {
      const key = (G.P ? tkKey(kind === "spotaudit" ? "spot" : kind, G.P) : "");
      const show = () => { box.querySelector(".ld-talk").hidden = true; box.querySelector(".ld-fxopts").hidden = false; reveal(key); st.onClick = null; st.onKey = null; FX.readyAt = performance.now() + 350; const b = box.querySelector(".fx-pick"); try { b && b.focus({ preventScroll: true }); } catch (x) {} try { renderTurn(); pvRender(); } catch (x) {} };
      st.onClick = e => { const b = e.target.closest("[data-ldx]"); if (b && b.dataset.ldx === "show") return show(); if (b && b.dataset.ldx === "more") { TK.left += 30; document.querySelectorAll(".ld-clock").forEach(el => el.textContent = fmtClock(TK.left)); return; } if (e.target.closest(".fx-go")) { st.onClick = null; return skipMoment(); } };
      st.onKey = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); show(); } else if (e.key === "Escape") { st.onClick = null; st.onKey = null; skipMoment(); } };
      const go = $q("#fx .fx-go"); if (go) go.textContent = "Decide in the panel";
    }
    return p;
  };
  /* after a pick in the popup: how it landed */
  const _applyPicks = window.applyPicks;
  if (typeof _applyPicks === "function") window.applyPicks = function () {
    const kinds = on() && G.P ? FX.picks.map(p => p.k) : [];
    const r = _applyPicks.apply(this, arguments);
    if (on() && G.P && kinds.length && FX.on && !isBot(G.P.team)) {
      const P = G.P, k0 = kinds[kinds.length - 1], kind = k0 === "wfix" ? "waste" : k0, pk = picked(kind), set = setOf(kind, P), pool = poolOf(kind, P);
      if (pk && set && pool && set[pk - 1]) { const w = pool[set[pk - 1][0]], f = facing(kind, P); setTimeout(() => moment("ldlanded", { text: w[0], why: w[3], v: w[4], lesson: f && f.lesson }), 60); }
    }
    return r;
  };

  /* ---------- the turn's events: no auditor coming back, and the scorecard instead ---------- */
  const _events = window.events;
  if (typeof _events === "function") window.events = function (P, R) {
    const ev = _events.apply(this, arguments);
    if (!on() || !P || !P.scOn) return ev;
    ev.forEach(x => { x.text = x.text.replace(/ The auditor (is back|checks it) (next turn|in \d+ turns)\./, "").replace(/Pick (one of the options|A, B or C) below\./, "Talk it through, then pick an option."); });
    const red = MET.filter((_, i) => { const m = G.S.sc[P.team]; return m && zone(i, m[i]) === "red"; }).map(x => x[0]);
    if (P.scFine) ev.unshift({ ic: "🚩", text: `${red.join(" and ") || "A meter"} in the red: it costs ${money(P.scFine)} into the pot every turn till it's fixed.`, amt: -P.scFine });
    if (P.scPot) ev.push({ ic: "🏆", text: "Year End with Trust, Delivery and Risk all in the green: the board's delighted. Collect the pot!", amt: P.scPot });
    const r0 = R || E.resolve(G.S, P, G.dec || {}), d = G.dec || {};
    const und = G.P === P ? [P.audi && !d.audit ? r0.av : null, P.wfix && !d.wfix ? r0.wv : null, P.spotCard && !d.spotAudit ? r0.sv : null] : [];
    const r = r0 && r0.scd ? { scd: r0.scd.map((v, i) => v - und.reduce((a, u) => a + (u ? u[i] || 0 : 0), 0)) } : r0;  // nothing for an option not picked yet
    if (r && r.scd && r.scd.some(Boolean)) ev.push({ ic: "📊", text: `Scorecard: ${r.scd.map((d, i) => d ? `${MET[i][0]} ${d > 0 ? "up" : "down"} ${Math.abs(d)}` : "").filter(Boolean).join(", ")}.`, amt: null });
    return ev;
  };

  /* ---------- the team cards: three little meters under the money ---------- */
  const _renderTeams = window.renderTeams;
  if (typeof _renderTeams === "function") window.renderTeams = function (V) {
    const r = _renderTeams.apply(this, arguments);
    if (on()) { const S = V && V.sc ? V : G.S; document.querySelectorAll("#teams .team[data-team]").forEach(el => { const t = +el.dataset.team, m = S.sc[t]; if (!m) return; const sub = el.querySelector(".t-sub"); if (sub) sub.insertAdjacentHTML("afterend", bars(m)); }); }
    return r;
  };

  /* ---------- a question for the room on every leadership area: on the landing card and in the turn ---------- */
  const askFor = i => { const a = thm().ask; return a && a[i] ? a[i] : ""; };
  const _renderTurn = window.renderTurn;
  if (typeof _renderTurn === "function") window.renderTurn = function () {
    const r = _renderTurn.apply(this, arguments);
    if (on() && G.P && !G.busy && !(typeof isBot === "function" && isBot(G.P.team))) {
      const q = askFor(G.P.dest), body = $q("#turn .turn-body");
      if (q && body && !body.querySelector(".ld-askbox")) body.insertAdjacentHTML("afterbegin", `<div class="ld-askbox"><span class="ld-lab">Ask the room</span>${e$(q)}</div>`);
    }
    return r;
  };

  /* ---------- the facilitator's prompts and the debrief, in leadership terms ---------- */
  const _ciPrompt = window.ciPrompt;
  if (typeof _ciPrompt === "function") window.ciPrompt = function () {
    const p = _ciPrompt.apply(this, arguments);
    if (!on() || !G.P || isBot(G.P.team)) return p;
    const P = G.P, kind = P.spotCard ? "spot" : P.audi ? "audit" : P.wfix ? "waste" : null, f = kind && facing(kind, P);
    if (f) return { now: `${f.title}. Read the situation out, then ask: "${f.ask}" Give it two minutes before anyone sees the options. Ask the quietest person first.`, next: "Then show the options, let them pick, and read out how it landed. End turn after." };
    const q = askFor(P.dest); if (q) return { now: `${SQ[P.dest].name}. Ask: "${q}"`, next: p.next };
    if (P.deck === 2) return { now: "Read the Curveball out. Ask: has this happened to us? What would we do in the first hour?", next: p.next };
    if (P.deck === 1) return { now: "Read the Good Call out. Ask: who here does this well? What makes it work?", next: p.next };
    return p;
  };
  const _ciTalk = window.ciTalk;
  if (typeof _ciTalk === "function") window.ciTalk = function () {
    if (!on()) return _ciTalk.apply(this, arguments);
    const n = G.cfg.teams, q = [], S = G.S;
    let lowT = null, hiR = null;
    for (let t = 1; t <= n; t++) { const m = S.sc[t]; if (!lowT || m[0] < S.sc[lowT][0]) lowT = t; if (!hiR || m[2] > S.sc[hiR][2]) hiR = t; }
    const green = []; for (let t = 1; t <= n; t++) if (E.scGreen(S.sc[t])) green.push(teamName(t));
    q.push(`${teamName(lowT)} finished with Trust at ${S.sc[lowT][0]}. Which of their calls cost the most trust, and would you make it again?`);
    q.push(`${teamName(hiR)} carried the most risk (${S.sc[hiR][2]} out of 10). When is that the right call, and who decides how much is too much?`);
    q.push(green.length ? `${green.join(" and ")} finished with everything in the green. What did they trade away to get there?` : "Nobody finished with everything in the green. Is a balanced scorecard realistic, or is something always giving?");
    q.push("Which dilemma split the room most? What would have settled it?");
    return q;
  };

  /* ---------- the results: each team's balance ---------- */
  window.SC_HTML = function (dCard) {
    if (!on() || typeof dCard !== "function") return "";
    const n = G.cfg.teams, rows = [];
    for (let t = 1; t <= n; t++) { const m = G.S.sc[t]; rows.push(`<div class="sc-team" style="--c:${teamHex(t)}"><div class="sc-who">${tok(t, "sm")}<b>${e$(teamName(t))}</b><span class="num ${E.scVal(m) >= 0 ? "up" : "down"}">${signed(E.scVal(m))}</span></div>${bars(m, "big")}</div>`); }
    return dCard("📊 The scorecard", "Trust, delivery and risk at the end. Each point either side of 5 is worth £50 in net worth (Risk the other way)", `<div class="sc-teams">${rows.join("")}</div>`, "wide");
  };
  window.SC_RULES = function () {
    if (!on()) return "";
    return `<div class="sc-rules"><h3>📊 The scorecard</h3><p>Money isn't the only thing that counts on this board. Every team also has <b>Trust</b>, <b>Delivery</b> and <b>Risk</b>, from 0 to 10, starting at 5. Audits and pitfalls are real situations where every option trades one of them off against another. There's no clean right answer: pick the trade-off you can live with, and say out loud what you're giving up.</p>
      <ul><li>🗣️ Each dilemma shows the situation and a question first. Talk it through (two minutes on the clock), then show the options.</li>
      <li>🚩 Trust or Delivery at 2 or below, or Risk at 8 or above, is in the red: ${money(E.SC_RED)} into the pot every turn till it's fixed.</li>
      <li>🏆 Pass Year End with Trust and Delivery at 6 or more and Risk at 4 or less, and the whole pot is yours.</li>
      <li>📈 An area reaching Owned and then Lived builds its meter by one. Good Calls and Curveballs can move them too.</li>
      <li>🏁 At the end, every point above 5 is worth ${money(E.SC_PT)} (below 5 costs it). For Risk it's the other way round.</li></ul></div>`;
  };

  /* ---------- the computer: weigh the trade-off against its own scorecard ---------- */
  const _botPick = window.botPick;
  if (typeof _botPick === "function") window.botPick = function (set, sty, lv, r) {
    if (!on() || !set || !set.length || !set[0].v || !G.P) return _botPick.apply(this, arguments);
    const ok = set.filter(o => o.ok); if (!ok.length) return set[0].k;
    const m = G.S.sc[G.P.team], mode = (sty && sty.pick) || "mixed";
    const need = i => i < 2 ? (m[i] <= 3 ? 2 : m[i] >= 8 ? .4 : 1) : (m[i] >= 7 ? 2 : m[i] <= 2 ? .4 : 1);
    const val = o => o.v.reduce((a, d, i) => a + (i < 2 ? d : -d) * need(i), 0) * E.SC_PT - o.cost;
    const best = ok.slice().sort((a, b) => val(b) - val(a))[0];
    if (mode === "cheap") return ok.slice().sort((a, b) => a.cost - b.cost)[0].k;
    if (mode === "dear") return ok.slice().sort((a, b) => b.cost - a.cost)[0].k;
    if (mode === "middle") return ok.slice().sort((a, b) => (a.v[2] - b.v[2]) || (a.cost - b.cost))[0].k;  // plays it safe: the least risk
    return r() < (mode === "best" ? lv.priya : lv.see) ? best.k : ok[Math.floor(r() * ok.length)].k;
  };

  /* ---------- the presenter's window: the dilemma, the question, and (for the presenter only) what each option does ---------- */
  window.LEAD_PV = function () {
    if (!on() || !G.P || isBot(G.P.team)) return "";
    const P = G.P, kind = P.spotCard ? "spot" : P.audi ? "audit" : P.wfix ? "waste" : null, f = kind && facing(kind, P); if (!f) return "";
    const set = setOf(kind, P), pool = poolOf(kind, P); if (!set || !pool || !set[0][3]) return "";
    const key = tkKey(kind, P);
    return `<div class="ld-pv"><h3>${e$(f.title)}: talk it through</h3><p>${e$(f.sit)}</p><p class="ld-pv-ask">“${e$(f.ask)}”</p>
      <p class="ld-pv-tip">${revealed(key) ? "The options are up." : `Clock: <span class="ld-clock">${fmtClock(TK.key === key ? TK.left : TALK)}</span>. Hold the options back until the room's had its say.`} Ask the quietest person first, then someone who disagrees.</p>
      <table class="ld-pv-t"><tr><th>Option</th><th>Cost</th><th>Trade-off (only you can see this)</th></tr>${set.map(([oi, cost], j) => `<tr><td><b>${"ABC"[j]}</b> ${e$(pool[oi][0])}</td><td>${costTxt(cost)}</td><td>${chips(pool[oi][4])}</td></tr>`).join("")}</table></div>`;
  };

  /* the presenter's "how it works" for the first two rounds, in this board's own words */
  const HOW0 = window.PV_HOW;
  const LEAD_HOW = [["🎲", "Teams take turns to roll and move round the board."],
    ["🏛️", "Land on a leadership area (Purpose, Business Cases…) and the team can buy it. Others landing there pay them."],
    ["🪜", "A team can build up one area a turn: Written Down, Owned, Embedded, Lived. Reaching Owned and Lived lifts that area's meter."],
    ["📊", "Every team has Trust, Delivery and Risk as well as money. A meter in the red costs £50 a turn. All three in the green at Year End wins the pot."],
    ["🗣️", "Audits and pitfalls are dilemmas. Read it out, give them two minutes, then show the options. Every option trades something off."],
    ["🏁", "Most net worth after the last round wins, and the scorecard counts towards it."]];
  if (Array.isArray(HOW0)) Object.defineProperty(window, "PV_HOW", { configurable: true, get() {
    if (on()) return LEAD_HOW;
    try {
      const ps = SQ.filter(x => x.type === "Process"), L = C.ladders.find(l => l.name === ps[0].ladder);
      return HOW0.map(([i, t]) => [i, T(t.replace("Car Park, Timesheets", `${ps[0].name}, ${ps[4].name}`).replace("Red Tag, 5S, Visual Management, Error-Proofing", L ? L.rungs.join(", ") : "the rungs"))]);
    } catch (e) { return HOW0; }
  } });

  try { if (on()) renderAll(); } catch (e) {}
})();
