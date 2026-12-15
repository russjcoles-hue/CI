// node chess/tests/league.test.js — the league's fixtures, table and seasons, the cup, and the coins and awards
const L = require("../js/league.js");
const C = require("../js/engine.js");
global.Chess = C;
const R = require("../js/rewards.js");
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } };

// fixtures: 18 matchdays; every pair meets twice, once each way round; nine Whites each; nobody plays twice in a day
const lg = L.newWorld(4242);
lg.fx.forEach((rounds, d) => {
  ok(rounds.length === 18, `div ${d}: 18 matchdays`);
  const seen = {}, whites = {};
  rounds.forEach((round, i) => { ok(new Set(round.flat()).size === 10, `div ${d} matchday ${i}: everyone plays once`); round.forEach(([w, b]) => { seen[w + "|" + b] = (seen[w + "|" + b] || 0) + 1; whites[w] = (whites[w] || 0) + 1; }); });
  lg.divs[d].forEach(a => lg.divs[d].forEach(b => { if (a !== b) ok(seen[a + "|" + b] === 1, `div ${d}: ${a} has White against ${b} exactly once`); }));
  ok(Object.values(whites).every(n => n === 9), `div ${d}: nine Whites each`);
});
ok(lg.divs[3].includes(L.ME) && lg.divs.every(d => d.length === 10), "you start in League Two; ten in each division");
ok(L.PLAYERS.length === 39 && new Set(L.PLAYERS.map(p => p[1])).size === 39, "39 computer players with different names");

// the table: 3 for a win, 1 for a draw; a full season's points add up
let myR = 420;
for (let i = 0; i < 18; i++) { const f = L.myFixture(lg); const r = i % 3 === 0 ? "d" : f.color === "w" ? "w" : "b"; L.playMatchday(lg, r, myR); }
const t = L.table(lg, 3, myR), me = t.find(r => r.id === L.ME);
ok(me.p === 18 && me.w === 12 && me.d === 6 && me.pts === 42, `your record: ${me.w}W ${me.d}D ${me.l}L ${me.pts}pts`);
ok(t.every(r => r.p === 18 && r.pts === 3 * r.w + r.d), "everyone's played 18, points = 3W + D");
ok(t.reduce((n, r) => n + r.w, 0) === t.reduce((n, r) => n + r.l, 0), "wins and losses balance");
ok(t.every((r, i) => !i || t[i - 1].pts >= r.pts), "sorted by points");
const sum = L.endSeason(lg, myR);
ok(sum.out === (sum.pos <= 2 ? "up" : "stay") && lg.season === 2 && lg.md === 0, `season over: ${sum.pos} ${sum.out}`);
ok(lg.divs.every(d => d.length === 10) && new Set(lg.divs.flat()).size === 40, "still ten a division, nobody lost or doubled");

// the simulation's sensible: the stronger player wins more, stronger players draw more
const rand = L.rng(7), tally = (a, b) => { const c = { w: 0, d: 0, b: 0 }; for (let i = 0; i < 4000; i++) c[L.simGame(a, b, rand)]++; return c; };
const even = tally(500, 500), lop = tally(400, 800), top = tally(1300, 1300);
ok(lop.b > lop.w * 3, "a 400 loses to an 800 most of the time");
ok(top.d > even.d, "more draws between strong players");

// the cup: 16 in, one winner after four rounds; due after the right matchdays
const lg2 = L.newWorld(99), cup = L.newCup(lg2);
ok(cup.ties.length === 8 && new Set(cup.ties.flat()).size === 16 && L.cupTie(cup), "16 in the cup, you included");
ok(!L.cupDue(lg2, cup) && (lg2.md = 3, L.cupDue(lg2, cup)), "first round due after matchday 3");
L.playCupRound(lg2, cup, { win: L.ME, how: "game" }, 400);
ok(cup.round === 1 && cup.ties.length === 4 && cup.alive, "through to the quarter-finals");
L.playCupRound(lg2, cup, { win: L.cupTie(cup).find(x => x !== L.ME), how: "pens" }, 400);
ok(!cup.alive, "out on penalties");
lg2.md = 15; L.cupCatchUp(lg2, cup, 400);
ok(cup.winner && cup.rounds.length === 4, "the cup finishes without you");

// the two newer cups: eight in, three rounds, their own matchdays, and a trophy that says which cup
const lg3 = L.newWorld(123), sh = L.newCup(lg3, "shield"), gk = L.newCup(lg3, "giants");
ok(sh.ties.length === 4 && new Set(sh.ties.flat()).size === 8 && sh.ties.flat().every(id => id === L.ME || lg3.divs[3].includes(id)), "the shield is eight from your division");
ok(gk.ties.length === 4 && new Set(gk.ties.flat()).size === 8 && L.cupTie(gk), "the giant-killers cup is eight, you included");
ok(!L.cupDue(lg3, gk) && (lg3.md = 1, L.cupDue(lg3, gk)) && !L.cupDue(lg3, sh), "giant-killers after matchday 1, shield not yet");
ok(L.roundName("shield", 0) === "Quarter-final" && L.roundName("giants", 2) === "Final" && L.roundName("cup", 0) === "First round", "round names fit the size of the cup");
for (let k = 0; k < 3; k++) L.playCupRound(lg3, sh, { win: L.ME, how: "game" }, 400);
ok(sh.winner === L.ME && lg3.trophies.some(x => x.kind === "cup" && x.cup === "shield"), "win the shield in three rounds, and it's in the cabinet");
L.playCupRound(lg3, gk, { win: L.cupTie(gk).find(x => x !== L.ME), how: "game" }, 400); lg3.md = 16; L.cupCatchUp(lg3, gk, 400);
ok(!gk.alive && gk.winner && gk.rounds.length === 3, "the giant-killers cup finishes without you");
ok(L.newCup(lg2).key === "cup" && L.cupDue(lg2, Object.assign(L.newCup(lg2), { key: undefined })), "a cup saved before this version still works");

// the computer at any strength picks legal moves, in every style
const p = new C.Position();
[250, 500, 800, 1100].forEach(r => ["", "attacker", "grabber", "solid"].forEach(st => { const m = C.computerMove(p, C.levelFor(r, st)); ok(m && p.moves().some(x => x.from === m.from && x.to === m.to), `move at ${r} ${st}`); }));

// coins: the pieces you take plus the result; early resignations get the captures only
const game = new C.Position();
["e2e4", "d7d5", "e4d5", "d8d5", "b1c3", "d5a5", "f1b5", "c7c6", "b5c6", "b7c6"].forEach(u => game.play(u));
const s1 = R.summarise(game.hist, "w", { result: "w", reason: "checkmate" });
ok(s1.captures.join() === "p,p" && s1.lost.join() === "p,b", `captures ${s1.captures} lost ${s1.lost}`);
ok(R.gameCoins(s1).total === 52, "two pawns and a win: 52 coins");
ok(R.gameCoins(Object.assign({}, s1, { result: "l", reason: "resign", plies: 10 })).total === 2, "resigning early: captures only");
ok(R.gameCoins(Object.assign({}, s1, { result: "d", reason: "stalemate" })).total === 32, "a draw: 30 plus captures");

// awards, the daily challenge and its streak
const S = { awards: {}, counts: R.COUNTS(), lg: null, streak: { n: 0, best: 0, last: "" }, mist: [] };
R.countGame(S.counts, Object.assign({}, s1, { me: "b", mateBy: "n", fullMoves: 15, comp: "friendly", level: 2 }));
const got = R.checkAwards(S).map(a => a.id);
ok(["first-win", "first-mate", "black-win", "mate-n", "quick", "beat-2"].every(id => got.includes(id)), "awards for that game: " + got);
ok(R.checkAwards(S).length === 0, "awards only once");
const d1 = new Date(2026, 11, 13), d2 = new Date(2026, 11, 14), d4 = new Date(2026, 11, 16);
const ch = R.daily(S, d1);
ok(R.CHALLENGES.some(c => c.id === ch.id) && R.daily(S, d1).id === ch.id, "the same challenge all day");
const fake = c => c.id === "puzzles" ? { type: "puzzle" } : c.id === "lesson" ? { type: "lesson" } : c.id === "fix" ? { type: "fix" } : c.id === "squares" ? { type: "squares", t: 30 }
  : { type: "game", sum: { result: "w", reason: "checkmate", fullMoves: 20, captures: ["q"], castledAt: 5, comp: "league", hints: 0 } };
let out; for (let i = 0; i < 3 && !(out && out.done); i++) out = R.dailyEvent(S, fake(ch), d1);
ok(out && out.done && S.streak.n === 1, "challenge done, streak 1");
const ch2 = R.daily(S, d2); for (let i = 0, o = null; i < 3 && !(o && o.done); i++) o = R.dailyEvent(S, fake(ch2), d2);
ok(S.streak.n === 2 && R.streakNow(S, d2) === 2, "next day: streak 2");
ok(R.streakNow(S, d4) === 0, "miss a day and it's gone");

// mistakes: found in a reviewed game, checked, spaced out, fixed after three
const g = { id: "g1", color: "b", start: C.START, moves: ["e2e4", "f7f6", "d2d4", "g7g5", "d1h5"], at: "" };
g.an = C.analyseGame(g.start, g.moves, g.color, null, 2);
const ms = R.mistakesFrom(g, "Pip");
ok(ms.some(m => m.san === "g5" && m.tag === "allowed-mate"), "g5 comes back as a puzzle");
const m = ms.find(x => x.san === "g5"), mp = new C.Position(m.fen);
ok(R.mistakeCheck(mp, m.best).ok && !R.mistakeCheck(mp, "g7g5").ok, "the better move passes, the game move doesn't");
const t0 = 1e12;
ok(R.mistakeResult(m, true, t0) === "later" && m.due === t0 + 864e5, "right: back tomorrow");
ok(R.mistakeResult(m, false, t0) === "again" && m.box === 0, "wrong: back to the start");
R.mistakeResult(m, true, t0); R.mistakeResult(m, true, t0);
ok(R.mistakeResult(m, true, t0) === "fixed" && m.fixed, "right three times running: fixed");

console.log(fails ? `${fails} failed` : "all league and reward tests pass");
process.exit(fails ? 1 : 0);
