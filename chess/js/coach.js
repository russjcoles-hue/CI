/* The lesson checks, shared by the app and the tests: is this move what the step asked for, the fewest moves for a
   star drill, and why a move isn't allowed (in plain English). */
(function (root) {
  "use strict";
  const C = root.Chess || (typeof require !== "undefined" ? require("./engine.js") : null);
  const { sqIdx, sqName, typeOf, colorOf, fileOf, rankOf, NAME, VALUE } = C;

  /* ---------- star and capture drills: only White moves, Black's pieces stand still ---------- */

  function drillState(fen) { const p = new C.Position(fen); p.turn = "w"; p.ep = -1; return p; }

  /* moves in a drill: White's pieces of the given type (or any White piece) */
  function drillMoves(pos, pieceType) {
    pos.turn = "w";
    return pos.moves().filter(m => !pieceType || typeOf(m.piece) === pieceType.toLowerCase());
  }

  function blackLeft(pos) { return pos.board.some(p => p && colorOf(p) === "b" && typeOf(p) !== "k"); }

  /* fewest moves to land on every star and take every black piece; -1 if it can't be done */
  function drillPar(fen, stars, pieceType) {
    const start = drillState(fen);
    const starIdx = (stars || []).map(sqIdx);
    const full = (1 << starIdx.length) - 1;
    const collect = (mask, sq) => { const i = starIdx.indexOf(sq); return i >= 0 ? mask & ~(1 << i) : mask; };
    let frontier = [{ fen: start.fen(), mask: full }];
    const seen = new Set([start.fen().split(" ")[0] + "|" + full]);
    const done = (p, mask) => mask === 0 && !blackLeft(p);
    if (done(start, full)) return 0;
    for (let depth = 1; depth <= 20; depth++) {
      const next = [];
      for (const s of frontier) {
        const p = drillState(s.fen);
        for (const m of drillMoves(p, pieceType)) {
          p.make(m);
          const mask = collect(s.mask, m.to);
          if (done(p, mask)) return depth;
          const key = p.fen().split(" ")[0] + "|" + mask;
          if (!seen.has(key)) { seen.add(key); next.push({ fen: p.fen(), mask }); }
          p.undo();
        }
      }
      if (!next.length) return -1;
      frontier = next;
    }
    return -1;
  }

  /* ---------- move steps ---------- */

  /* does move m (legal in pos, not yet played) do what the step asked? {ok, why} */
  function checkGoal(pos, m, goal) {
    goal = goal || {};
    const san = pos.san(m).replace(/[+#]/g, "");
    if (goal.san && !goal.san.map(s => s.replace(/[+#]/g, "")).includes(san)) return { ok: false, why: "other" };
    if (goal.castle && !(m.castle && (goal.castle === "any" || goal.castle === m.castle))) return { ok: false, why: "castle" };
    if (goal.promote && !m.promo) return { ok: false, why: "promote" };
    if (goal.ep && !m.ep) return { ok: false, why: "ep" };
    if (goal.capture && sqName(m.to) !== goal.capture) return { ok: false, why: "capture" };
    if (goal.escape) {
      const checkers = pos.attackers(pos.kingSq(pos.turn), C.other(pos.turn));
      const kind = typeOf(m.piece) === "k" ? "king" : checkers.includes(m.to) ? "capture" : "block";
      if (kind !== goal.escape) return { ok: false, why: "escape-" + kind };
    }
    if (goal.win) {
      const d = C.danger(pos, m);
      if (!m.captured) return { ok: false, why: "win-nocapture" };
      if (-d.loss < goal.win) return { ok: false, why: "win-protected", back: d.move };
    }
    if (goal.safe) {
      pos.make(m);
      const h = C.hanging(pos, colorOf(m.piece), 2);
      pos.undo();
      if (h.length) return { ok: false, why: "safe", sq: h[0].sq, by: h[0].by };
    }
    if (goal.nomate) {
      pos.make(m);
      const mate = C.hasMateInOne(pos);
      pos.undo();
      if (mate) return { ok: false, why: "nomate", move: mate };
    }
    if (goal.mate || goal.check) {
      pos.make(m);
      const mate = pos.isCheckmate(), stale = pos.isStalemate(), check = pos.inCheck();
      pos.undo();
      if (goal.mate && !mate) return { ok: false, why: stale ? "stalemate" : check ? "check-not-mate" : "not-mate" };
      if (goal.check && !check) return { ok: false, why: "no-check" };
    }
    return { ok: true };
  }

  /* every legal move that meets the goal */
  function solutions(pos, goal) { return pos.moves().filter(m => checkGoal(pos, m, goal).ok); }

  /* ---------- why a move isn't allowed ---------- */

  const HOW = {
    p: "Pawns move straight forward one square (two on their first move), and capture one square diagonally forward.",
    n: "Knights move in an L: two squares one way, then one to the side.",
    b: "Bishops move diagonally, as far as they like.",
    r: "Rooks move in straight lines: up, down, left or right.",
    q: "The queen moves in any straight line or diagonal, as far as she likes.",
    k: "The king moves one square in any direction."
  };

  function whyNot(pos, from, to) {
    const p = pos.board[from];
    if (!p) return "";
    const t = typeOf(p), me = colorOf(p);
    if (pos.board[to] && colorOf(pos.board[to]) === me) return "You can't take your own pieces.";
    // would it be fine if the king were ignored? then it's a check problem
    const pseudo = pos.pseudo(me).find(m => m.from === from && m.to === to);
    if (pseudo) {
      if (pos.inCheck(me)) return "You're in check, and that move doesn't fix it. Move the king, block the check, or take the piece giving it.";
      if (t === "k") {
        if (pseudo.castle) return "You can't castle through or into check.";
        return "Your king can't move onto a square where it would be attacked.";
      }
      return `That would leave your king in check. Your ${NAME[t]} is pinned: it's shielding the king.`;
    }
    if (t === "k" && Math.abs(fileOf(to) - fileOf(from)) === 2 && rankOf(to) === rankOf(from)) {
      if (pos.inCheck(me)) return "You can't castle while you're in check.";
      return "You can't castle here. The king and rook mustn't have moved, nothing can be between them, and the king can't pass through an attacked square.";
    }
    if (t === "p") {
      const dir = me === "w" ? 1 : -1, df = fileOf(to) - fileOf(from), dr = rankOf(to) - rankOf(from);
      if (dr * dir < 0) return "Pawns can never move backwards.";
      if (df === 0 && pos.board[to]) return "Pawns can't capture straight ahead. They take diagonally.";
      if (df === 0 && dr * dir === 2) return "A pawn can only move two squares on its first move, and only if both squares are empty.";
      if (Math.abs(df) === 1 && dr * dir === 1) return "Pawns only move diagonally when they're capturing something.";
      return HOW.p;
    }
    // right direction but something in the way?
    const df = Math.sign(fileOf(to) - fileOf(from)), dr = Math.sign(rankOf(to) - rankOf(from));
    const straight = fileOf(to) === fileOf(from) || rankOf(to) === rankOf(from);
    const diagonal = Math.abs(fileOf(to) - fileOf(from)) === Math.abs(rankOf(to) - rankOf(from));
    const fits = (t === "r" && straight) || (t === "b" && diagonal) || (t === "q" && (straight || diagonal));
    if (fits) {
      let x = fileOf(from) + df, y = rankOf(from) + dr;
      while (x !== fileOf(to) || y !== rankOf(to)) {
        if (pos.board[y * 8 + x]) return "Something's in the way. Only knights can jump over pieces.";
        x += df; y += dr;
      }
    }
    if (t === "b" && straight) return "Bishops only move diagonally.";
    if (t === "r" && diagonal) return "Rooks only move in straight lines, not diagonally.";
    return HOW[t];
  }

  const api = { drillState, drillMoves, drillPar, blackLeft, checkGoal, solutions, whyNot, HOW, VALUE };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Coach = api;
})(typeof window !== "undefined" ? window : this);
