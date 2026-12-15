/* Chess Coach: coins, awards, the daily challenge and your mistakes coming back as puzzles.
   Coins: every piece you take is worth its chess value (pawn 1, knight or bishop 3, rook 5, queen 9), plus 50 for a win,
   30 for a draw and 10 for a loss. Awards, the daily challenge, the league and the cup pay out on top. */
(function (root) {
  "use strict";
  const Chess = root.Chess || (typeof require === "function" ? require("./engine.js") : null);
  const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const RESULT_COINS = { w: 50, d: 30, l: 10 };

  /* what happened in a finished game, from the moves played: hist is Position.hist, me the player's colour */
  function summarise(hist, me, extra) {
    const s = Object.assign({ captures: [], lost: [], castled: null, castledAt: 0, ep: false, promos: [], mateBy: null, plies: hist.length }, extra || {});
    hist.forEach((h, i) => {
      const m = h.m, mine = h.turn === me, t = x => x.toLowerCase();
      if (m.captured) (mine ? s.captures : s.lost).push(t(m.captured));
      if (!mine) return;
      if (m.castle && !s.castled) { s.castled = m.castle; s.castledAt = h.full; }
      if (m.ep) s.ep = true;
      if (m.promo) s.promos.push(t(m.promo));
    });
    if (s.reason === "checkmate" && s.result === "w" && hist.length) { const m = hist[hist.length - 1].m; s.mateBy = (m.promo || m.piece).toLowerCase(); }
    s.fullMoves = Math.ceil(hist.length / 2);
    return s;
  }
  /* the coins for a game: what you took, plus the result. Resigning before move 10 gets you the captures only */
  function gameCoins(sum) {
    const caps = sum.captures.reduce((n, t) => n + VALUE[t], 0);
    const early = sum.reason === "resign" && sum.plies < 20;
    const res = early ? 0 : RESULT_COINS[sum.result];
    return { caps, res, total: caps + res };
  }

  /* ---------- running totals the awards and challenges look at ---------- */
  const COUNTS = () => ({ games: 0, wins: 0, winsB: 0, draws: 0, mates: 0, castleK: 0, castleQ: 0, ep: 0, promo: 0, under: 0, mateN: 0, mateP: 0, clean: 0, quick: 0, run: 0, bestRun: 0,
    giant: 0, beat: {}, lgWins: 0, cupTies: 0, pens: 0, pz: 0, fixes: 0, acc90: 0, bought: 0 });
  function countGame(c, sum) {
    c.games++;
    if (sum.result === "w") {
      c.wins++; c.run++; c.bestRun = Math.max(c.bestRun, c.run);
      if (sum.me === "b") c.winsB++;
      if (sum.reason === "checkmate") { c.mates++; if (sum.mateBy === "n") c.mateN++; if (sum.mateBy === "p") c.mateP++; if (sum.fullMoves <= 20) c.quick++; }
      if (!sum.lost.some(t => t !== "p")) c.clean++;
      if (sum.oppR && sum.myR && sum.oppR - sum.myR >= 200) c.giant++;
      if (sum.comp === "friendly" && sum.level) c.beat[sum.level] = (c.beat[sum.level] || 0) + 1;
      if (sum.comp === "league") c.lgWins++;
    } else { c.run = 0; if (sum.result === "d") c.draws++; }
    if (sum.castled === "K") c.castleK++;
    if (sum.castled === "Q") c.castleQ++;
    if (sum.ep) c.ep++;
    c.promo += sum.promos.length;
    c.under += sum.promos.filter(t => t !== "q").length;
  }

  /* ---------- awards ---------- */
  const AWARDS = [
    ["first-win", "First win", "Win a game.", 25, (S, c) => c.wins >= 1],
    ["first-mate", "Checkmate!", "Win a game by checkmate.", 25, (S, c) => c.mates >= 1],
    ["black-win", "From the dark side", "Win a game playing Black.", 30, (S, c) => c.winsB >= 1],
    ["castle-k", "Short and safe", "Castle kingside.", 15, (S, c) => c.castleK >= 1],
    ["castle-q", "The long way round", "Castle queenside.", 25, (S, c) => c.castleQ >= 1],
    ["ep", "En passant!", "Capture a pawn en passant.", 40, (S, c) => c.ep >= 1],
    ["promo", "Queen me", "Promote a pawn.", 30, (S, c) => c.promo >= 1],
    ["under", "Not a queen", "Promote a pawn to something other than a queen.", 60, (S, c) => c.under >= 1],
    ["mate-n", "Horse power", "Checkmate with a knight.", 50, (S, c) => c.mateN >= 1],
    ["mate-p", "Little hero", "Checkmate with a pawn.", 60, (S, c) => c.mateP >= 1],
    ["clean", "Clean sheet", "Win without losing a knight, bishop, rook or queen.", 60, (S, c) => c.clean >= 1],
    ["quick", "In a hurry", "Checkmate in 20 moves or fewer.", 40, (S, c) => c.quick >= 1],
    ["run3", "Hat-trick", "Win three games in a row.", 50, (S, c) => c.bestRun >= 3],
    ["run5", "On fire", "Win five games in a row.", 100, (S, c) => c.bestRun >= 5],
    ["giant", "Giant killer", "Beat someone rated 200 or more above you.", 80, (S, c) => c.giant >= 1],
    ["beat-1", "Beat Scooby-Doo", "Win a friendly against Scooby-Doo.", 20, (S, c) => !!c.beat[1]],
    ["beat-2", "Beat Shrek", "Win a friendly against Shrek.", 40, (S, c) => !!c.beat[2]],
    ["beat-3", "Beat James Bond", "Win a friendly against James Bond.", 60, (S, c) => !!c.beat[3]],
    ["beat-4", "Beat Mr Spock", "Win a friendly against Mr Spock.", 100, (S, c) => !!c.beat[4]],
    ["lg-win", "Off the mark", "Win a league match.", 25, (S, c) => c.lgWins >= 1],
    ["lg-up", "Going up", "Win promotion.", 150, S => !!(S.lg && S.lg.hist.some(h => h.out === "up"))],
    ["lg-title", "Champions", "Finish top of your division.", 250, S => !!(S.lg && S.lg.trophies.some(t => t.kind === "league"))],
    ["lg-top", "Top flight", "Reach the Premier League.", 300, S => !!(S.lg && S.lg.divs[0].includes("me"))],
    ["cup-tie", "Cup run", "Win a cup tie.", 30, (S, c) => c.cupTies >= 1],
    ["cup-pens", "Nerves of steel", "Win a penalty shootout.", 60, (S, c) => c.pens >= 1],
    ["cup-win", "Silverware", "Win the cup.", 250, S => !!(S.lg && S.lg.trophies.some(t => t.kind === "cup"))],
    ["pz10", "Puzzler", "Solve 10 puzzles.", 30, (S, c) => c.pz >= 10],
    ["pz50", "Puzzle master", "Solve 50 puzzles.", 100, (S, c) => c.pz >= 50],
    ["fix5", "Learn from it", "Fix 5 of your own mistakes.", 40, (S, c) => c.fixes >= 5],
    ["acc90", "Sharp", "Play a game with 90% accuracy or more.", 80, (S, c) => c.acc90 >= 1],
    ["streak7", "A week on", "Do the daily challenge 7 days running.", 100, S => !!(S.streak && S.streak.best >= 7)],
    ["streak30", "Habit", "Do the daily challenge 30 days running.", 300, S => !!(S.streak && S.streak.best >= 30)],
    ["course", "Graduate", "Finish every lesson.", 150, (S, c, x) => !!(x && x.courseDone)],
    ["shop", "Looking sharp", "Buy something in the shop.", 10, (S, c) => c.bought >= 1]
  ].map(([id, name, desc, coins, test]) => ({ id, name, desc, coins, test }));
  /* the awards newly earned: they're marked as got, and their coins are returned for the caller to pay out */
  function checkAwards(S, extra) {
    const got = [];
    AWARDS.forEach(a => { if (!S.awards[a.id] && a.test(S, S.counts, extra)) { S.awards[a.id] = Date.now(); got.push(a); } });
    return got;
  }

  /* ---------- the daily challenge ---------- */
  const dayKey = d => { d = d || new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const dayBefore = key => { const [y, m, d] = key.split("-").map(Number); return dayKey(new Date(y, m - 1, d - 1)); };
  const CHALLENGES = [
    { id: "win", text: "Win a game against the computer.", coins: 40, need: 1, ev: e => e.type === "game" && e.sum.result === "w" },
    { id: "castle", text: "Castle before move 10 in a game.", coins: 25, need: 1, ev: e => e.type === "game" && e.sum.castledAt > 0 && e.sum.castledAt <= 10 },
    { id: "puzzles", text: "Solve 3 puzzles.", coins: 25, need: 3, ev: e => e.type === "puzzle" || e.type === "fix" },
    { id: "lesson", text: "Finish a lesson (a new one, or go over an old one).", coins: 30, need: 1, ev: e => e.type === "lesson" },
    { id: "league", text: "Play a league match.", coins: 30, need: 1, ev: e => e.type === "game" && e.sum.comp === "league" },
    { id: "fix", text: "Fix one of your own mistakes.", coins: 25, need: 1, ev: e => e.type === "fix", ok: S => (S.mist || []).some(m => !m.fixed) },
    { id: "queen", text: "Capture a queen in a game.", coins: 35, need: 1, ev: e => e.type === "game" && e.sum.captures.includes("q") },
    { id: "nohint", text: "Win a game without using a hint.", coins: 35, need: 1, ev: e => e.type === "game" && e.sum.result === "w" && !e.sum.hints },
    { id: "mate30", text: "Win by checkmate in 30 moves or fewer.", coins: 40, need: 1, ev: e => e.type === "game" && e.sum.result === "w" && e.sum.reason === "checkmate" && e.sum.fullMoves <= 30 },
    { id: "squares", text: "Find the square: all twenty in under 45 seconds.", coins: 25, need: 1, ev: e => e.type === "squares" && e.t < 45 }
  ];
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  /* today's challenge (the same all day), set up if it's a new day */
  function daily(S, now) {
    const key = dayKey(now);
    if (!S.daily || S.daily.day !== key) {
      const list = CHALLENGES.filter(c => !c.ok || c.ok(S));
      const c = list[hash(key) % list.length];
      S.daily = { day: key, id: c.id, prog: 0, done: false };
    }
    return Object.assign({}, CHALLENGES.find(c => c.id === S.daily.id), S.daily);
  }
  const streakNow = (S, now) => { const st = S.streak || { n: 0, best: 0, last: "" }, key = dayKey(now); return st.last === key || st.last === dayBefore(key) ? st.n : 0; };
  /* an event (a game, a puzzle, a lesson...) towards today's challenge. Returns the payout if it's just been completed */
  function dailyEvent(S, e, now) {
    const d = daily(S, now);
    if (S.daily.done || !d.ev(e)) return null;
    S.daily.prog++;
    if (S.daily.prog < d.need) return { progress: S.daily.prog, need: d.need };
    S.daily.done = true;
    const key = dayKey(now), st = S.streak = S.streak || { n: 0, best: 0, last: "" };
    st.n = st.last === dayBefore(key) ? st.n + 1 : st.last === key ? st.n : 1;
    st.last = key; st.best = Math.max(st.best, st.n);
    const bonus = st.n % 7 === 0 ? 100 : 0;
    return { done: true, coins: d.coins, bonus, streak: st.n };
  }

  /* ---------- your mistakes, back as puzzles ---------- */
  // a mistake comes back straight away, then the next day, then four days later. Right all three times and it's fixed
  const GAPS = [0, 1, 4].map(d => d * 864e5);
  function mistakesFrom(g, oppName) {
    if (!g.an || !Chess) return [];
    const out = [], pos = new Chess.Position(g.start);
    const wanted = n => n.cls === "blunder" || n.cls === "mistake" || n.tags.some(t => t === "missed-mate" || t === "missed-free" || t === "hung");
    const byPly = {}; g.an.notes.forEach(n => { if (wanted(n) && n.bestUci && n.bestUci !== n.uci) byPly[n.ply] = n; });
    g.moves.forEach((u, i) => {
      const n = byPly[i];
      if (n) out.push({ id: g.id + ":" + i, gid: g.id, ply: i, fen: pos.fen(), best: n.bestUci, played: n.uci, san: n.san, bestSan: n.bestSan, cls: n.cls,
        tag: n.tags.includes("missed-mate") ? "missed-mate" : n.tags.includes("allowed-mate") ? "allowed-mate" : n.tags.includes("hung") ? "hung" : n.tags.includes("missed-free") ? "missed-free" : n.cls,
        color: g.color, opp: oppName || "", at: g.at, box: 0, due: 0, tries: 0, fixed: false });
      pos.play(u);
    });
    return out;
  }
  function addMistakes(S, list) {
    S.mist = S.mist || [];
    list.forEach(m => { if (!S.mist.some(x => x.id === m.id)) S.mist.push(m); });
    // keep it manageable: the 60 most recent that aren't fixed yet, and the last 40 fixed ones
    const open = S.mist.filter(m => !m.fixed).slice(-60), fixed = S.mist.filter(m => m.fixed).slice(-40);
    S.mist = fixed.concat(open);
  }
  const dueMistakes = (S, now) => (S.mist || []).filter(m => !m.fixed && m.due <= (now || Date.now()));
  /* is this move good enough? Within half a pawn of the best move, or a checkmate when there's one on */
  function mistakeCheck(pos, uci) {
    const scored = Chess.scoreMoves(pos, 2), top = scored[0];
    const mv = pos.find(uci), got = scored.find(x => x.m.from === mv.from && x.m.to === mv.to && (x.m.promo || null) === (mv.promo || null));
    if (!got) return { ok: false };
    if (top.v > Chess.MATE / 2) return { ok: got.v > Chess.MATE / 2, best: top.m };
    return { ok: got.v >= top.v - 50, best: top.m };
  }
  /* after an attempt: right first time moves it along, wrong sends it back to the start (and it comes round again soon) */
  function mistakeResult(m, firstTry, now) {
    now = now || Date.now();
    m.tries++;
    if (firstTry) { m.box++; if (m.box >= GAPS.length) { m.fixed = true; m.fixedAt = now; return "fixed"; } m.due = now + GAPS[m.box]; return "later"; }
    m.box = 0; m.due = now + 5 * 6e4; return "again";
  }

  const api = { VALUE, RESULT_COINS, summarise, gameCoins, COUNTS, countGame, AWARDS, checkAwards, CHALLENGES, dayKey, dayBefore, daily, dailyEvent, streakNow,
    mistakesFrom, addMistakes, dueMistakes, mistakeCheck, mistakeResult, GAPS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Rewards = api;
})(typeof window !== "undefined" ? window : this);
