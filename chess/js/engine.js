/* Chess rules, a small computer opponent, and the checks the coach uses.
   Squares are 0..63: a1 = 0, b1 = 1 ... h8 = 63. Pieces are letters: white upper case (PNBRQK), black lower case.
   Works in the browser (window.Chess) and in Node (require) for the tests. */
(function (root) {
  "use strict";

  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const FILES = "abcdefgh";
  const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const KING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  const sqName = i => FILES[i & 7] + ((i >> 3) + 1);
  const sqIdx = s => (s.charCodeAt(0) - 97) + (s.charCodeAt(1) - 49) * 8;
  const fileOf = i => i & 7;
  const rankOf = i => i >> 3;
  const at = (f, r) => (f < 0 || f > 7 || r < 0 || r > 7) ? -1 : r * 8 + f;
  const colorOf = p => p ? (p < "a" ? "w" : "b") : null;
  const typeOf = p => p ? p.toLowerCase() : null;
  const other = c => c === "w" ? "b" : "w";
  const lightSquare = i => ((fileOf(i) + rankOf(i)) & 1) === 1;

  class Position {
    constructor(fen) { this.load(fen || START); }

    load(fen) {
      const parts = fen.trim().split(/\s+/);
      const b = new Array(64).fill(null);
      const rows = parts[0].split("/");
      if (rows.length !== 8) throw new Error("Bad position: " + fen);
      for (let r = 0; r < 8; r++) {
        let f = 0;
        for (const ch of rows[r]) {
          if (/\d/.test(ch)) f += +ch;
          else { if (!/[pnbrqkPNBRQK]/.test(ch) || f > 7) throw new Error("Bad position: " + fen); b[at(f, 7 - r)] = ch; f++; }
        }
        if (f !== 8) throw new Error("Bad position: " + fen);
      }
      this.board = b;
      this.turn = parts[1] === "b" ? "b" : "w";
      const c = parts[2] || "-";
      this.castle = { K: c.includes("K"), Q: c.includes("Q"), k: c.includes("k"), q: c.includes("q") };
      this.ep = parts[3] && parts[3] !== "-" ? sqIdx(parts[3]) : -1;
      this.half = +(parts[4] || 0);
      this.full = +(parts[5] || 1);
      this.hist = [];
      this.keys = [this.key()];
      return this;
    }

    fen() {
      const rows = [];
      for (let r = 7; r >= 0; r--) {
        let s = "", n = 0;
        for (let f = 0; f < 8; f++) {
          const p = this.board[at(f, r)];
          if (p) { if (n) { s += n; n = 0; } s += p; } else n++;
        }
        rows.push(s + (n || ""));
      }
      const c = (this.castle.K ? "K" : "") + (this.castle.Q ? "Q" : "") + (this.castle.k ? "k" : "") + (this.castle.q ? "q" : "") || "-";
      return `${rows.join("/")} ${this.turn} ${c} ${this.ep >= 0 ? sqName(this.ep) : "-"} ${this.half} ${this.full}`;
    }

    // the part of the FEN that decides a repeated position
    key() { return this.fen().split(" ").slice(0, 4).join(" "); }

    clone() { const p = new Position(this.fen()); p.keys = this.keys.slice(); return p; }

    kingSq(color) { const k = color === "w" ? "K" : "k"; return this.board.indexOf(k); }

    /* every square holding a piece of colour `by` that attacks `sq` */
    attackers(sq, by, stopAtOne) {
      const out = [], b = this.board, f = fileOf(sq), r = rankOf(sq);
      const isBy = (i, types) => { const p = b[i]; return p && colorOf(p) === by && types.includes(typeOf(p)); };
      const add = i => { out.push(i); return stopAtOne; };
      // pawns: a white pawn attacks up the board, so it sits one rank below the square
      const pr = by === "w" ? r - 1 : r + 1;
      for (const df of [-1, 1]) { const i = at(f + df, pr); if (i >= 0 && isBy(i, "p") && add(i)) return out; }
      for (const [df, dr] of KNIGHT) { const i = at(f + df, r + dr); if (i >= 0 && isBy(i, "n") && add(i)) return out; }
      for (const [df, dr] of KING) { const i = at(f + df, r + dr); if (i >= 0 && isBy(i, "k") && add(i)) return out; }
      for (const [dirs, types] of [[ROOK, "rq"], [BISHOP, "bq"]]) {
        for (const [df, dr] of dirs) {
          let x = f + df, y = r + dr;
          while (x >= 0 && x < 8 && y >= 0 && y < 8) {
            const i = y * 8 + x;
            if (b[i]) { if (isBy(i, types) && add(i)) return out; break; }
            x += df; y += dr;
          }
        }
      }
      return out;
    }

    attacked(sq, by) { return this.attackers(sq, by, true).length > 0; }

    inCheck(color) {
      color = color || this.turn;
      const k = this.kingSq(color);
      return k >= 0 && this.attacked(k, other(color));
    }

    /* moves that follow how the pieces move, before checking the king is safe */
    pseudo(color) {
      color = color || this.turn;
      const b = this.board, moves = [];
      const push = (from, to, extra) => {
        const m = { from, to, piece: b[from], captured: b[to] || null };
        if (extra) Object.assign(m, extra);
        moves.push(m);
      };
      for (let from = 0; from < 64; from++) {
        const p = b[from];
        if (!p || colorOf(p) !== color) continue;
        const t = typeOf(p), f = fileOf(from), r = rankOf(from);
        if (t === "p") {
          const dir = color === "w" ? 1 : -1, startRank = color === "w" ? 1 : 6, lastRank = color === "w" ? 7 : 0;
          const addPawn = (to, extra) => {
            if (rankOf(to) === lastRank) for (const q of "qrbn") push(from, to, Object.assign({ promo: color === "w" ? q.toUpperCase() : q }, extra));
            else push(from, to, extra);
          };
          const one = at(f, r + dir);
          if (one >= 0 && !b[one]) {
            addPawn(one);
            const two = at(f, r + 2 * dir);
            if (r === startRank && !b[two]) push(from, two, { double: true });
          }
          for (const df of [-1, 1]) {
            const to = at(f + df, r + dir);
            if (to < 0) continue;
            if (b[to] && colorOf(b[to]) !== color) addPawn(to);
            else if (to === this.ep && !b[to]) {
              const cap = at(f + df, r);
              if (b[cap] && typeOf(b[cap]) === "p" && colorOf(b[cap]) !== color) push(from, to, { ep: true, captured: b[cap] });
            }
          }
        } else if (t === "n" || t === "k") {
          for (const [df, dr] of (t === "n" ? KNIGHT : KING)) {
            const to = at(f + df, r + dr);
            if (to >= 0 && (!b[to] || colorOf(b[to]) !== color)) push(from, to);
          }
          if (t === "k") this.castles(color, from, push);
        } else {
          const dirs = t === "r" ? ROOK : t === "b" ? BISHOP : ROOK.concat(BISHOP);
          for (const [df, dr] of dirs) {
            let x = f + df, y = r + dr;
            while (x >= 0 && x < 8 && y >= 0 && y < 8) {
              const to = y * 8 + x;
              if (b[to]) { if (colorOf(b[to]) !== color) push(from, to); break; }
              push(from, to);
              x += df; y += dr;
            }
          }
        }
      }
      return moves;
    }

    castles(color, from, push) {
      const home = color === "w" ? 4 : 60, b = this.board, foe = other(color);
      if (from !== home) return;
      const rook = color === "w" ? "R" : "r";
      const sides = color === "w" ? [["K", 7, [5, 6], [5, 6]], ["Q", 0, [1, 2, 3], [3, 2]]] : [["k", 63, [61, 62], [61, 62]], ["q", 56, [57, 58, 59], [59, 58]]];
      for (const [right, rookSq, empty, safe] of sides) {
        if (!this.castle[right] || b[rookSq] !== rook) continue;
        if (empty.some(i => b[i])) continue;
        if (this.attacked(home, foe) || safe.some(i => this.attacked(i, foe))) continue;
        push(from, safe[1], { castle: right.toUpperCase() });
      }
    }

    /* legal moves for the side to move; pass a square to get just that piece's moves */
    moves(fromSq) {
      const color = this.turn, out = [];
      for (const m of this.pseudo(color)) {
        if (fromSq !== undefined && fromSq !== null && m.from !== fromSq) continue;
        this.make(m, true);
        const k = this.kingSq(color);
        if (k < 0 || !this.attacked(k, other(color))) out.push(m);
        this.undo();
      }
      return out;
    }

    /* plays a move; fast = during a search, where repeated positions aren't tracked (much quicker) */
    make(m, fast) {
      const b = this.board;
      this.hist.push({ m, castle: Object.assign({}, this.castle), ep: this.ep, half: this.half, full: this.full, turn: this.turn, k: !fast });
      const color = colorOf(m.piece), t = typeOf(m.piece);
      b[m.to] = m.promo || m.piece;
      b[m.from] = null;
      if (m.ep) b[at(fileOf(m.to), rankOf(m.from))] = null;
      if (m.castle) {
        const r = rankOf(m.from) * 8;
        if (m.castle === "K") { b[r + 5] = b[r + 7]; b[r + 7] = null; } else { b[r + 3] = b[r]; b[r] = null; }
      }
      // castling rights go when the king or a rook moves, or a rook is taken
      if (t === "k") { if (color === "w") { this.castle.K = this.castle.Q = false; } else { this.castle.k = this.castle.q = false; } }
      for (const [sq, right] of [[0, "Q"], [7, "K"], [56, "q"], [63, "k"]]) if (m.from === sq || m.to === sq) this.castle[right] = false;
      this.ep = m.double ? (m.from + m.to) / 2 : -1;
      this.half = (t === "p" || m.captured) ? 0 : this.half + 1;
      if (color === "b") this.full++;
      this.turn = other(this.turn);
      if (!fast) this.keys.push(this.key());
      return this;
    }

    undo() {
      const h = this.hist.pop();
      if (!h) return null;
      const m = h.m, b = this.board;
      b[m.from] = m.piece;
      b[m.to] = m.ep ? null : m.captured;
      if (m.ep) b[at(fileOf(m.to), rankOf(m.from))] = m.captured;
      if (m.castle) {
        const r = rankOf(m.from) * 8;
        if (m.castle === "K") { b[r + 7] = b[r + 5]; b[r + 5] = null; } else { b[r] = b[r + 3]; b[r + 3] = null; }
      }
      this.castle = h.castle; this.ep = h.ep; this.half = h.half; this.full = h.full; this.turn = h.turn;
      if (h.k) this.keys.pop();
      return m;
    }

    /* not enough left for anyone to force checkmate */
    insufficient() {
      const minors = [];
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (!p) continue;
        const t = typeOf(p);
        if (t === "k") continue;
        if (t === "b" || t === "n") minors.push([t, i]); else return false;
      }
      if (minors.length <= 1) return true;
      return minors.every(([t]) => t === "b") && minors.every(([, i]) => lightSquare(i) === lightSquare(minors[0][1]));
    }

    repetitions() {
      const h = this.hist[this.hist.length - 1], tracked = !h || h.k;
      const k = tracked ? this.keys[this.keys.length - 1] : this.key();
      return this.keys.filter(x => x === k).length + (tracked ? 0 : 1);
    }

    /* null while the game goes on; otherwise who won and why */
    status() {
      const hasKings = this.kingSq("w") >= 0 && this.kingSq("b") >= 0;
      const any = this.moves().length > 0;
      if (!any) {
        if (this.inCheck()) return { over: true, reason: "checkmate", winner: other(this.turn) };
        return { over: true, reason: "stalemate", winner: null };
      }
      if (!hasKings) return null;
      if (this.insufficient()) return { over: true, reason: "material", winner: null };
      if (this.repetitions() >= 3) return { over: true, reason: "repetition", winner: null };
      if (this.half >= 100) return { over: true, reason: "fifty", winner: null };
      return null;
    }

    isCheckmate() { return this.inCheck() && this.moves().length === 0; }
    isStalemate() { return !this.inCheck() && this.moves().length === 0; }

    /* standard notation (SAN) for a legal move, worked out before it's played */
    san(m) {
      let s;
      if (m.castle) s = m.castle === "K" ? "O-O" : "O-O-O";
      else {
        const t = typeOf(m.piece);
        if (t === "p") {
          s = (m.captured ? FILES[fileOf(m.from)] + "x" : "") + sqName(m.to);
          if (m.promo) s += "=" + m.promo.toUpperCase();
        } else {
          s = t.toUpperCase();
          const rivals = this.moves().filter(o => o.to === m.to && o.from !== m.from && o.piece === m.piece);
          if (rivals.length) {
            const sameFile = rivals.some(o => fileOf(o.from) === fileOf(m.from));
            const sameRank = rivals.some(o => rankOf(o.from) === rankOf(m.from));
            if (!sameFile) s += FILES[fileOf(m.from)];
            else if (!sameRank) s += rankOf(m.from) + 1;
            else s += sqName(m.from);
          }
          if (m.captured) s += "x";
          s += sqName(m.to);
        }
      }
      this.make(m, true);
      if (this.inCheck()) s += this.moves().length ? "+" : "#";
      this.undo();
      return s;
    }

    /* finds the legal move for "Nf3", "exd5", "O-O", "e8=Q" or "e2e4" / "e7e8q" */
    find(text) {
      const clean = s => s.replace(/[+#!?]/g, "").replace(/0/g, "O");
      const legal = this.moves();
      if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(text)) {
        const from = sqIdx(text.slice(0, 2)), to = sqIdx(text.slice(2, 4)), pr = text[4];
        return legal.find(m => m.from === from && m.to === to && (!m.promo || m.promo.toLowerCase() === (pr || "q"))) || null;
      }
      const want = clean(text);
      return legal.find(m => clean(this.san(m)) === want) || null;
    }

    play(text) { const m = this.find(text); if (!m) throw new Error("Not a legal move here: " + text + " in " + this.fen()); this.make(m); return m; }

    material(color) { let n = 0; for (const p of this.board) if (p && colorOf(p) === color) n += VALUE[typeOf(p)]; return n; }
  }

  /* ---------- plain English, for the coach and the move list ---------- */

  function describe(pos, m) {
    const t = typeOf(m.piece);
    let s;
    if (m.castle) s = m.castle === "K" ? "castled kingside" : "castled queenside";
    else {
      s = NAME[t] + (m.captured ? " takes " + NAME[typeOf(m.captured)] + " on " : " to ") + sqName(m.to);
      if (m.ep) s += " (en passant)";
      if (m.promo) s += ", becomes a " + NAME[typeOf(m.promo)];
    }
    pos.make(m, true);
    const mate = pos.isCheckmate(), check = pos.inCheck();
    pos.undo();
    if (mate) s += " — checkmate!"; else if (check) s += ", check";
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /* ---------- the coach's checks ---------- */

  /* pieces of `color` that can be taken for a gain: [{sq, by, gain}] best first */
  function hanging(pos, color, minGain) {
    const foe = other(color), out = [];
    for (let sq = 0; sq < 64; sq++) {
      const p = pos.board[sq];
      if (!p || colorOf(p) !== color || typeOf(p) === "k") continue;
      const att = pos.attackers(sq, foe);
      if (!att.length) continue;
      const defended = pos.attackers(sq, color).length > 0;
      let best = null;
      for (const a of att) {
        const gain = VALUE[typeOf(p)] - (defended ? VALUE[typeOf(pos.board[a])] || 99 : 0);
        if (!best || gain > best.gain) best = { sq, by: a, gain };
      }
      if (best && best.gain >= (minGain || 1)) out.push(best);
    }
    return out.sort((a, b) => b.gain - a.gain);
  }

  /* the most the side to move can win with one capture, allowing for the piece being taken back */
  function bestCaptureGain(pos) {
    const me = pos.turn, foe = other(me);
    let best = { gain: 0, move: null };
    for (const c of pos.moves()) {
      if (!c.captured) continue;
      pos.make(c, true);
      const back = pos.attacked(c.to, foe) && pos.moves().some(r => r.to === c.to);
      pos.undo();
      const gain = VALUE[typeOf(c.captured)] + (c.promo ? VALUE[typeOf(c.promo)] - 1 : 0) - (back ? VALUE[typeOf(c.piece)] : 0);
      if (gain > best.gain) best = { gain, move: c };
    }
    return best;
  }

  /* what the other side can do to you after move m: {mate: move that mates you, loss: points you'd lose, move} */
  function danger(pos, m) {
    const gained = m.captured ? VALUE[typeOf(m.captured)] : 0;
    pos.make(m, true);
    let mate = null;
    for (const r of pos.moves()) {
      pos.make(r, true);
      const mated = pos.isCheckmate();
      pos.undo();
      if (mated) { mate = r; break; }
    }
    const cap = bestCaptureGain(pos);
    pos.undo();
    return { mate, loss: cap.gain - gained, move: cap.move };
  }

  function hasMateInOne(pos) {
    for (const m of pos.moves()) {
      pos.make(m, true);
      const mated = pos.isCheckmate();
      pos.undo();
      if (mated) return m;
    }
    return null;
  }

  /* ---------- the computer ---------- */

  // piece-square tables from White's side, a1 first (small nudges: centre, development, pawn pushes)
  const PST = {
    p: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, -20, -20, 10, 10, 5, 5, -5, -10, 0, 0, -10, -5, 5, 0, 0, 0, 20, 20, 0, 0, 0,
      5, 5, 10, 25, 25, 10, 5, 5, 10, 10, 20, 30, 30, 20, 10, 10, 50, 50, 50, 50, 50, 50, 50, 50, 0, 0, 0, 0, 0, 0, 0, 0],
    n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 5, 5, 0, -20, -40, -30, 5, 10, 15, 15, 10, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30,
      -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 10, 15, 15, 10, 0, -30, -40, -20, 0, 0, 0, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 5, 0, 0, 0, 0, 5, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 0, 10, 10, 10, 10, 0, -10,
      -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    r: [0, 0, 0, 5, 5, 0, 0, 0, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 5, 10, 10, 10, 10, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 5, 0, 0, 0, 0, -10, -10, 5, 5, 5, 5, 5, 0, -10, 0, 0, 5, 5, 5, 5, 0, -5,
      -5, 0, 5, 5, 5, 5, 0, -5, -10, 0, 5, 5, 5, 5, 0, -10, -10, 0, 0, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    k: [20, 30, 10, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 20, 20, -10, -20, -20, -20, -20, -20, -20, -10, -20, -30, -30, -40, -40, -30, -30, -20,
      -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30],
    kEnd: [-50, -30, -30, -30, -30, -30, -30, -50, -30, -30, 0, 0, 0, 0, -30, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30,
      -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -20, -10, 0, 0, -10, -20, -30, -50, -40, -30, -20, -20, -30, -40, -50]
  };

  function evaluate(pos) {
    let s = 0, heavy = 0;
    for (const p of pos.board) if (p && "qrQR".includes(p)) heavy += VALUE[typeOf(p)];
    const endgame = heavy <= 10;
    for (let i = 0; i < 64; i++) {
      const p = pos.board[i];
      if (!p) continue;
      const t = typeOf(p), w = colorOf(p) === "w";
      const idx = w ? i : (7 - rankOf(i)) * 8 + fileOf(i);
      const table = t === "k" && endgame ? PST.kEnd : PST[t];
      const v = VALUE[t] * 100 + table[idx];
      s += w ? v : -v;
    }
    // in a won ending, walk the kings together and push the lone king to the edge
    const wk = pos.kingSq("w"), bk = pos.kingSq("b");
    if (endgame && wk >= 0 && bk >= 0) {
      const diff = pos.material("w") - pos.material("b");
      if (Math.abs(diff) >= 4) {
        const lone = diff > 0 ? bk : wk;
        const dist = Math.abs(fileOf(wk) - fileOf(bk)) + Math.abs(rankOf(wk) - rankOf(bk));
        const edge = Math.max(3 - fileOf(lone), fileOf(lone) - 4) + Math.max(3 - rankOf(lone), rankOf(lone) - 4);
        const push = 10 * edge + 4 * (14 - dist);
        s += diff > 0 ? push : -push;
      }
    }
    return pos.turn === "w" ? s : -s;
  }

  const MATE = 100000;

  function ordered(pos, moves) {
    return moves.map(m => ({ m, k: (m.captured ? 10 * VALUE[typeOf(m.captured)] - VALUE[typeOf(m.piece)] + 100 : 0) + (m.promo ? 90 : 0) }))
      .sort((a, b) => b.k - a.k).map(x => x.m);
  }

  function quiesce(pos, alpha, beta, depth, ctx) {
    ctx.nodes++;
    const stand = evaluate(pos);
    if (depth <= 0) return stand;
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    for (const m of ordered(pos, pos.moves().filter(m => m.captured || m.promo))) {
      pos.make(m, true);
      const v = -quiesce(pos, -beta, -alpha, depth - 1, ctx);
      pos.undo();
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  function negamax(pos, depth, alpha, beta, ply, ctx) {
    ctx.nodes++;
    const moves = pos.moves();
    if (!moves.length) return pos.inCheck() ? -MATE + ply : 0;
    if (ply > 0 && (pos.repetitions() >= 2 || pos.half >= 100 || pos.insufficient())) return 0;
    if (depth <= 0) return quiesce(pos, alpha, beta, 4, ctx);
    for (const m of ordered(pos, moves)) {
      pos.make(m, true);
      const v = -negamax(pos, depth - 1, -beta, -alpha, ply + 1, ctx);
      pos.undo();
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }

  /* scores every legal move for the side to move (higher is better for them) */
  function scoreMoves(pos, depth) {
    const ctx = { nodes: 0 }, out = [];
    for (const m of ordered(pos, pos.moves())) {
      pos.make(m, true);
      const v = -negamax(pos, depth - 1, -MATE - 1, MATE + 1, 1, ctx);
      pos.undo();
      out.push({ m, v });
    }
    return out.sort((a, b) => b.v - a.v);
  }

  // the computer's levels: how far it looks ahead and how sloppy it is
  const LEVELS = [
    { id: 1, name: "Scooby-Doo", blurb: "Just learning. Mostly random moves, but takes free pieces now and then.", depth: 0 },
    { id: 2, name: "Shrek", blurb: "Grabs what's on offer and doesn't look much further.", depth: 1, noise: 150 },
    { id: 3, name: "James Bond", blurb: "Looks a move ahead for you. Leave a piece hanging and he'll take it.", depth: 2, noise: 25 },
    { id: 4, name: "Mr Spock", blurb: "Thinks a few moves ahead. A proper game.", depth: 3, noise: 8 }
  ];

  /* a computer player of any strength on this app's rating scale (level 1 is about 350, level 4 about 1250), with a style:
     "attacker" likes checks, "grabber" likes captures, "solid" likes castling and keeps the queen back early on.
     The style only picks between moves it thinks are about as good, so it doesn't change how strong it is. */
  function levelFor(r, style) {
    const t = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
    let L;
    if (r <= 450) L = { depth: 0, mate: 0.3 + 0.4 * t(200, 450, r), free: 0.2 + 0.4 * t(200, 450, r) };
    else if (r <= 750) L = { depth: 1, noise: Math.round(200 - 110 * t(450, 750, r)) };
    else if (r <= 1050) L = { depth: 2, noise: Math.round(60 - 40 * t(750, 1050, r)) };
    else L = { depth: 3, noise: Math.round(15 - 11 * t(1050, 1400, r)) };
    L.style = style || null;
    return L;
  }

  function styleWeight(pos, m, style) {
    if (!style) return 1;
    if (style === "grabber") return m.captured ? 3 : 1;
    if (style === "attacker") { pos.make(m, true); const c = pos.inCheck(); pos.undo(); return c ? 3 : m.captured ? 1.5 : 1; }
    if (style === "solid") return m.castle ? 4 : (typeOf(m.piece) === "q" && pos.full <= 10) ? 0.4 : (typeOf(m.piece) === "k" && pos.full <= 20) ? 0.5 : 1;
    return 1;
  }
  function pickWeighted(pos, list, style, rand) {
    if (!style) return list[Math.floor(rand() * list.length)];
    const w = list.map(m => styleWeight(pos, m, style)), sum = w.reduce((a, b) => a + b, 0);
    let x = rand() * sum;
    for (let i = 0; i < list.length; i++) { x -= w[i]; if (x <= 0) return list[i]; }
    return list[list.length - 1];
  }

  function computerMove(pos, level, rand) {
    rand = rand || Math.random;
    const L = typeof level === "object" && level ? level : (LEVELS.find(l => l.id === level) || LEVELS[0]);
    const legal = pos.moves();
    if (!legal.length) return null;
    if (L.depth === 0) {
      const mate = hasMateInOne(pos);
      if (mate && rand() < (L.mate === undefined ? 0.5 : L.mate)) return mate;
      const free = bestCaptureGain(pos);
      if (free.move && free.gain >= 1 && rand() < (L.free === undefined ? 0.35 : L.free)) return free.move;
      return pickWeighted(pos, legal, L.style, rand);
    }
    const scored = scoreMoves(pos, L.depth);
    const top = scored[0].v;
    if (top > MATE / 2) return scored[0].m; // always finish a mate it can see
    const pool = scored.filter(x => x.v >= top - L.noise);
    return pickWeighted(pos, pool.map(x => x.m), L.style, rand);
  }

  /* a suggested move for the player, with a reason in plain English */
  function hint(pos) {
    const legal = pos.moves();
    if (!legal.length) return null;
    const scored = scoreMoves(pos, 2);
    const best = scored[0].m;
    const mate = (() => { pos.make(best, true); const r = pos.isCheckmate(); pos.undo(); return r; })();
    let why;
    if (mate) why = "That's checkmate!";
    else if (best.captured) {
      const d = danger(pos, best);
      why = d.loss <= 0 ? `It wins the ${NAME[typeOf(best.captured)]} without losing anything back.` : `Taking the ${NAME[typeOf(best.captured)]} is the best deal on the board.`;
    } else if (pos.inCheck()) why = "You're in check, and this is the safest way out.";
    else if (hanging(pos, pos.turn, 2).some(h => h.sq === best.from)) why = `Your ${NAME[typeOf(best.piece)]} was under attack. This moves it somewhere safe.`;
    else if (best.castle) why = "Castling gets your king safe and your rook into the game.";
    else if (best.promo) why = "Promote that pawn!";
    else {
      pos.make(best, true);
      const check = pos.inCheck();
      pos.undo();
      if (check) why = "A check that helps you.";
      else if ("nb".includes(typeOf(best.piece)) && (rankOf(best.from) === 0 || rankOf(best.from) === 7)) why = "Bring another piece into the game.";
      else if (typeOf(best.piece) === "p" && [27, 28, 35, 36].includes(best.to)) why = "Grab some space in the centre.";
      else why = "A solid move that improves your position.";
    }
    return { move: best, why };
  }

  /* ---------- counting to checkmate ---------- */

  /* does the side to move have any legal move? (stops at the first one) */
  function hasAnyMove(pos) {
    const color = pos.turn;
    for (const m of pos.pseudo(color)) {
      pos.make(m, true);
      const k = pos.kingSq(color), ok = k < 0 || !pos.attacked(k, other(color));
      pos.undo();
      if (ok) return true;
    }
    return false;
  }

  const TIMEOUT = { timeout: true };

  /* a forced checkmate for the side to move in exactly n of their moves or fewer: the line of moves, or null */
  function mateSearch(pos, n, ctx) {
    if (++ctx.nodes % 256 === 0 && Date.now() > ctx.deadline) throw TIMEOUT;
    const checks = [], caps = [], quiet = [];
    for (const m of pos.moves()) {
      pos.make(m, true);
      const chk = pos.inCheck();
      if (chk && !hasAnyMove(pos)) { pos.undo(); return [m]; }
      pos.undo();
      (chk ? checks : m.captured ? caps : quiet).push(m);
    }
    if (n <= 1) return null;
    for (const m of checks.concat(caps, quiet)) {
      pos.make(m, true);
      const replies = pos.moves();
      let line = null, ok = replies.length > 0;   // no replies and not mate = stalemate, which doesn't count
      for (const r of replies) {
        pos.make(r, true);
        const sub = mateSearch(pos, n - 1, ctx);
        pos.undo();
        if (!sub) { ok = false; break; }
        if (!line || sub.length + 1 > line.length) line = [r].concat(sub);   // show the longest defence
      }
      pos.undo();
      if (ok) return [m].concat(line);
    }
    return null;
  }

  /* shortest forced mate for the side to move, up to maxN moves, within a time budget:
     {n, line} if found; {n: 0, searched} if there isn't one that short (searched = how many moves deep we got) */
  function findMate(pos, maxN, budgetMs) {
    const p = new Position(pos.fen());
    p.keys = pos.keys.slice();
    const ctx = { nodes: 0, deadline: Date.now() + (budgetMs || 800) };
    let searched = 0;
    try {
      for (let n = 1; n <= (maxN || 3); n++) {
        const line = mateSearch(p, n, ctx);
        if (line) return { n, line: line.map(m => ({ from: m.from, to: m.to, promo: m.promo || null })), searched: n };
        searched = n;
      }
    } catch (e) { if (e !== TIMEOUT) throw e; }
    return { n: 0, searched };
  }

  /* what they'd do if it were their move now: a forced mate threat against the side to move */
  function mateThreat(pos, maxN, budgetMs) {
    if (pos.inCheck()) return { n: 0, searched: 0, inCheck: true };
    const p = new Position(pos.fen());
    p.turn = other(p.turn); p.ep = -1;
    p.keys = [p.key()];
    return findMate(p, maxN, budgetMs);
  }

  /* the defending side is to move: does every reply still lose to mate in n? {ok, reply: the toughest defence, refute: a reply that escapes} */
  function defendMate(pos, n, budgetMs) {
    const p = new Position(pos.fen());
    const ctx = { nodes: 0, deadline: Date.now() + (budgetMs || 1500) };
    const replies = p.moves();
    if (!replies.length) return { ok: p.inCheck(), reply: null };
    let worst = null;
    try {
      for (const r of replies) {
        p.make(r, true);
        const line = mateSearch(p, n, ctx);
        p.undo();
        const plain = { from: r.from, to: r.to, promo: r.promo || null };
        if (!line) return { ok: false, refute: plain };
        if (!worst || line.length > worst.len) worst = { reply: plain, len: line.length };
      }
    } catch (e) { if (e !== TIMEOUT) throw e; return { ok: true, reply: worst ? worst.reply : { from: replies[0].from, to: replies[0].to, promo: replies[0].promo || null }, unsure: true }; }
    return { ok: true, reply: worst.reply };
  }

  /* ---------- reviewing a game ---------- */

  // chance of winning (0-100) from an advantage in centipawns, the curve Lichess uses
  const winPct = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp)))) - 1);
  const asCp = v => v > MATE / 2 ? 1500 : v < -MATE / 2 ? -1500 : v;

  /* goes through a finished game and grades the player's moves.
     me = the player's colour. Returns evals (advantage for the player, in centipawns, one per position),
     a note per player move, accuracy, and the counts the profile is built from. */
  function analyseGame(start, uciMoves, me, onProgress, depth) {
    depth = depth || 2;
    const pos = new Position(start);
    const evals = [], notes = [];
    const met = { moves: 0, hangs: 0, freeOpp: 0, freeTaken: 0, mateOpp: 0, mateTaken: 0, threats: 0, handled: 0, castledAt: 0, minorsOut10: 0, earlyQueen: 0, blunders: 0, mistakes: 0, inaccuracies: 0 };
    const minorHome = me === "w" ? [1, 2, 5, 6] : [57, 58, 61, 62];
    const homeMinor = me === "w" ? "NBBN" : "nbbn";
    let lastEval = null;
    for (let i = 0; i <= uciMoves.length; i++) {
      if (onProgress) onProgress(i, uciMoves.length);
      const u = uciMoves[i];
      const mine = pos.turn === me;
      if (!mine) {
        // their move (or the end): the advantage here is what the player's last move left
        if (lastEval === null) { const s = scoreMoves(pos, 1)[0]; lastEval = s ? -s.v : evaluate(pos) * -1; }
        evals.push(asCp(lastEval));
        if (u) pos.play(u);
        lastEval = null;
        continue;
      }
      const scored = pos.moves().length ? scoreMoves(pos, depth) : [];
      const best = scored[0];
      const now = best ? best.v : (pos.inCheck() ? -MATE : 0);
      evals.push(asCp(now));
      if (!u) break;
      const m = pos.find(u);
      const played = scored.find(x => x.m.from === m.from && x.m.to === m.to && x.m.promo === m.promo) || { v: now };
      const note = { ply: i, san: pos.san(m), uci: u, bestSan: pos.san(best.m), bestUci: sqName(best.m.from) + sqName(best.m.to) + (best.m.promo ? typeOf(best.m.promo) : ""), cls: "good", tags: [] };
      met.moves++;
      // checkmates on offer
      const mate1 = hasMateInOne(pos);
      const mateHere = best.v > MATE / 2 ? Math.ceil((MATE - best.v) / 2) : 0;
      if (mate1 || mateHere) {
        met.mateOpp++;
        if (played.v > MATE / 2) met.mateTaken++; else note.tags.push("missed-mate");
      }
      // a free piece on offer?
      const free = bestCaptureGain(pos);
      if (free.gain >= 2) {
        met.freeOpp++;
        if (m.captured && danger(pos, m).loss <= -2) met.freeTaken++; else if (!note.tags.length) note.tags.push("missed-free");
      }
      // something of theirs attacking something of yours?
      const threatened = hanging(pos, me, 2).length > 0;
      if (threatened) met.threats++;
      const d = danger(pos, m);
      if (d.mate) { note.tags.push("allowed-mate"); played.v = Math.min(played.v, -MATE / 2 - 1); }
      if (threatened) {
        pos.make(m, true);
        const still = hanging(pos, me, 2).length > 0;
        pos.undo();
        if (!still || (m.captured && VALUE[typeOf(m.captured)] >= 3)) met.handled++;
      }
      const before = winPct(asCp(now)), after = winPct(asCp(played.v));
      const drop = Math.max(0, before - after);
      note.acc = Math.round(Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669)));
      note.eval = asCp(played.v);
      if (!d.mate && d.loss >= 2 && drop >= 8) { met.hangs++; note.tags.push("hung"); }
      // the opening habits
      const moveNo = Math.floor(i / 2) + 1;
      if (m.castle && !met.castledAt) met.castledAt = moveNo;
      if (typeOf(m.piece) === "q" && moveNo <= 4 && !m.captured) met.earlyQueen = 1;
      if (moveNo === 10) met.minorsOut10 = minorHome.filter((sq, k) => pos.board[sq] !== homeMinor[k]).length;
      // the grade
      if (best && pos.san(best.m) === note.san) note.cls = "best";
      else if (drop >= 30) note.cls = "blunder";
      else if (drop >= 20) note.cls = "mistake";
      else if (drop >= 10) note.cls = "inaccuracy";
      else note.cls = drop <= 2 ? "best" : "good";
      if (note.cls === "blunder") met.blunders++; else if (note.cls === "mistake") met.mistakes++; else if (note.cls === "inaccuracy") met.inaccuracies++;
      notes.push(note);
      lastEval = played.v;
      pos.play(u);
    }
    if (!met.minorsOut10) met.minorsOut10 = minorHome.filter((sq, k) => pos.board[sq] !== homeMinor[k]).length;
    const accs = notes.map(n => n.acc);
    const accuracy = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : 0;
    return { evals, notes, accuracy, met };
  }

  const Chess = { Position, START, FILES, VALUE, NAME, sqName, sqIdx, fileOf, rankOf, colorOf, typeOf, other, lightSquare,
    describe, hanging, bestCaptureGain, danger, hasMateInOne, evaluate, scoreMoves, computerMove, levelFor, hint, LEVELS,
    hasAnyMove, findMate, mateThreat, defendMate, winPct, analyseGame, MATE };
  if (typeof module !== "undefined" && module.exports) module.exports = Chess; else root.Chess = Chess;
})(typeof window !== "undefined" ? window : this);
