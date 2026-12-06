// node chess/tests/engine.test.js — rules checked against known move counts (perft), plus the coach's helpers
const C = require("../js/engine.js");
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log("FAIL:", msg); } };
function perft(p, d) { if (!d) return 1; let n = 0; for (const m of p.moves()) { p.make(m); n += perft(p, d - 1); p.undo(); } return n; }
const cases = [
  [C.START, [20, 400, 8902, 197281]],
  ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", [48, 2039, 97862]],      // "Kiwipete": castling, pins, en passant
  ["8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", [14, 191, 2812, 43238]],                             // en passant pins
  ["r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", [6, 264, 9467]],             // promotions
  ["rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", [44, 1486, 62379]],
];
const t0 = Date.now();
for (const [fen, counts] of cases) counts.forEach((n, i) => { const got = perft(new C.Position(fen), i + 1); ok(got === n, `perft ${fen} d${i + 1}: ${got} vs ${n}`); });
console.log("perft done in", Date.now() - t0, "ms");

// fen round trip and undo leaves things as they were
const p = new C.Position(cases[1][0]); const before = p.fen();
for (const m of p.moves()) { p.make(m); p.undo(); }
ok(p.fen() === before, "undo restores the position");

// SAN
const s = new C.Position();
ok(s.san(s.find("e2e4")) === "e4", "san e4");
ok(s.san(s.find("g1f3")) === "Nf3", "san Nf3");
const k = new C.Position(cases[1][0]);
ok(k.moves().some(m => k.san(m) === "O-O") && k.moves().some(m => k.san(m) === "O-O-O"), "castling san");
const d = new C.Position("4k3/8/8/8/8/8/8/R4RK1 w - - 0 1");
ok(d.find("Rad1") && d.find("Rfd1") && !d.find("Rd1"), "disambiguation by file");
const sm = new C.Position("rnbqkbnr/pppp1ppp/8/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1");
ok(sm.san(sm.find("f3f7")) === "Qxf7#", "mate symbol");

// status
ok(new C.Position("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1").status().reason === "stalemate", "stalemate");
ok(new C.Position("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1").status().reason === "checkmate", "checkmate");
ok(new C.Position("8/8/4k3/8/8/3BK3/8/8 w - - 0 1").status().reason === "material", "K+B v K is a draw");
const rep = new C.Position("4k3/8/8/8/8/8/8/4K2R w - - 0 1");
for (let i = 0; i < 2; i++) ["Kf1", "Kf8", "Ke1", "Ke8"].forEach(x => rep.play(x));
ok(rep.status() && rep.status().reason === "repetition", "threefold repetition");

// kingless drill positions still work
ok(new C.Position("8/8/8/8/3R4/8/8/8 w - - 0 1").moves().length === 14, "lone rook has 14 moves");
ok(new C.Position("8/8/8/8/3N4/8/8/8 w - - 0 1").moves().length === 8, "lone knight has 8 moves");

// coach helpers
const hp = new C.Position("4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1");
ok(C.hanging(hp, "b").length === 1, "undefended knight hangs");
const bl = new C.Position("4k3/8/2p5/8/8/8/8/3QK3 w - - 0 1");
ok(C.danger(bl, bl.find("Qd5")).loss >= 8, "queen to a pawn-guarded square is a blunder");
ok(C.danger(bl, bl.find("Qd2")).loss <= 0, "safe queen move isn't");
ok(C.hasMateInOne(sm) && sm.san(C.hasMateInOne(sm)) === "Qxf7#", "finds mate in one");

// the computer: takes a free queen, finds mate, and is quick enough at its top level
const free = new C.Position("4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1");
[2, 3, 4].forEach(l => ok(free.san(C.computerMove(free, l)) === "Rxd5", "level " + l + " takes the free queen"));
const mp = new C.Position("6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1");
ok(mp.san(C.computerMove(mp, 4)) === "Ra8#", "level 4 finds back-rank mate");
const t1 = Date.now(); const mid = new C.Position("r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4");
C.computerMove(mid, 4); console.log("level 4 think time:", Date.now() - t1, "ms");
const h = C.hint(new C.Position("4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1")); ok(h && h.why.includes("queen"), "hint explains the free queen: " + (h && h.why));
console.log(fails ? fails + " failed" : "all engine tests pass");
process.exit(fails ? 1 : 0);
