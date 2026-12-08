// node chess/tests/content.test.js — every lesson step and puzzle position is checked against the rules
const C = require("../js/engine.js");
const K = require("../js/coach.js");
const { UNITS, LESSONS } = require("../js/lessons.js");
const P = require("../js/puzzles.js");
let fails = 0, steps = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } };
const SQ = /^[a-h][1-8]$/;
function posOf(s) { const p = new C.Position(s.fen || "8/8/8/8/8/8/8/8 w - - 0 1"); (s.play || []).forEach(m => p.play(m)); return p; }
function legalSetup(p, where) {
  // the side not to move can't be in check
  const other = C.other(p.turn), k = p.kingSq(other);
  ok(k < 0 || !p.attacked(k, p.turn), where + ": side not to move is in check");
}
const ids = new Set();
for (const l of LESSONS) {
  ok(!ids.has(l.id), "duplicate lesson id " + l.id); ids.add(l.id);
  l.steps.forEach((s, i) => {
    steps++;
    const where = `${l.id} step ${i + 1} (${s.t})`;
    let p;
    try { p = posOf(s); } catch (e) { ok(false, where + ": " + e.message); return; }
    legalSetup(p, where);
    [].concat(s.hl || [], s.targets || [], s.items || [], s.stars || [], s.last || [], typeof s.dots === "string" ? [s.dots] : s.dots || [], ...(s.arrows || [])).forEach(q => ok(SQ.test(q), where + ": bad square " + q));
    if (s.dots) [].concat(s.dots).forEach(q => ok(p.board[C.sqIdx(q)], where + ": no piece for dots on " + q));
    if (s.t === "quiz") ok(s.options && s.answer >= 0 && s.answer < s.options.length && s.why, where + ": quiz needs options, answer and why");
    if (s.t === "place") ok(s.targets.every(q => !p.board[C.sqIdx(q)]) && "PNBRQK".includes(s.piece), where + ": place targets must be empty");
    if (s.t === "tap") ok(s.targets.length > 0, where + ": no targets");
    if (s.t === "drill") {
      const par = K.drillPar(s.fen, s.stars, s.piece);
      ok(par > 0, where + ": drill can't be finished");
      ok((s.stars || []).every(q => !p.board[C.sqIdx(q)]), where + ": star on an occupied square");
      if (par > 0) console.log(`  ${where}: par ${par}`);
    }
    if (s.t === "move") {
      const sols = K.solutions(p, s.goal);
      ok(sols.length > 0, where + ": no move meets the goal " + JSON.stringify(s.goal));
      const total = p.moves().length;
      if (s.goal.escape) ok(sols.length === total, where + `: only the ${s.goal.escape} escape should work (${sols.length}/${total})`);
      console.log(`  ${where}: ${sols.length}/${total} moves work: ${sols.slice(0, 6).map(m => p.san(m)).join(" ")}`);
    }
    if (s.t === "line") {
      const q = posOf(s);
      try { s.moves.forEach(m => q.play(m)); } catch (e) { ok(false, where + ": " + e.message); }
      Object.keys(s.notes || {}).forEach(k => ok(s.moves.includes(k), where + ": note for a move not in the line: " + k));
    }
    if (s.t === "play") ok(s.goal === "mate" && s.limit > 0 && p.moves().length > 0, where + ": play step");
    if (s.t === "mateN") { const r = C.findMate(p, s.n, 5000); ok(r.n === s.n, where + `: should be mate in exactly ${s.n}, solver says ${r.n}`); }
  });
}
// specific facts the lessons claim
const at = (id, n) => posOf(LESSONS.find(l => l.id === id).steps[n]);
ok(at("checkmate", 0).isCheckmate(), "checkmate lesson's first board is mate");
LESSONS.find(l => l.id === "checkmate").steps.forEach((s, i) => { if (s.t === "quiz") ok((s.answer === 0) === posOf(s).isCheckmate(), "checkmate quiz " + i + " answer matches the board"); });
ok(at("stalemate", 0).isStalemate(), "stalemate lesson's first board is stalemate");
{ const p = at("stalemate", 2); ok(p.moves().some(m => { p.make(m); const s = p.isStalemate(); p.undo(); return s; }), "stalemate puzzle has a stalemate trap"); }
ok(!at("castling", 5).find("O-O"), "castling quiz 1: can't castle through attacked f1");
ok(!at("castling", 6).find("O-O"), "castling quiz 2: can't castle in check");
ok(at("endings", 2).insufficient() && at("endings", 3).insufficient(), "endings quizzes are insufficient material");
{ const p = at("forks", 0); ok(p.inCheck() && p.attackers(C.sqIdx("a8"), "w").includes(C.sqIdx("c7")), "fork demo: knight checks and hits the rook"); }
// practice
P.MATE.forEach((z, i) => { const p = posOf(z); legalSetup(p, "mate " + i); const m = C.hasMateInOne(p); ok(m, "mate puzzle " + (i + 1) + " has no mate: " + z.fen); if (m) console.log(`  mate ${i + 1}: ${p.san(m)} (${K.solutions(p, { mate: true }).length} mates)`); });
P.WIN.forEach((z, i) => {
  const p = posOf(z); legalSetup(p, "win " + i);
  const caps = p.moves().filter(m => m.captured);
  const good = caps.filter(m => K.checkGoal(p, m, { win: 2 }).ok);
  ok(good.length >= 1 && good.length < caps.length, `win puzzle ${i + 1}: ${good.length} good of ${caps.length} captures`);
  console.log(`  win ${i + 1}: ${good.map(m => p.san(m)).join(" ")} (bad: ${caps.filter(m => !good.includes(m)).map(m => p.san(m)).join(" ")})`);
});
P.MATE2.forEach((z, i) => { const p = posOf(z); legalSetup(p, "mate2 " + i); const r = C.findMate(p, 2, 5000); ok(r.n === 2, `mate-in-two puzzle ${i + 1}: solver says ${r.n}`); });
// the solver agrees with the obvious ones, and finds nothing where there's nothing
ok(C.findMate(new C.Position("6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1"), 2).n === 1, "back rank is mate in 1");
ok(C.findMate(new C.Position(C.START), 2, 5000).n === 0, "no mate from the start");
ok(C.mateThreat(new C.Position("r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3"), 1).n === 1, "Scholar's mate threat is seen");
console.log(`${LESSONS.length} lessons, ${steps} steps, ${P.MATE.length + P.WIN.length + P.MATE2.length} puzzles`);
console.log(fails ? fails + " failed" : "all content checks pass");
process.exit(fails ? 1 : 0);
