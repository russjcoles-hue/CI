/* The interactive board: tap a piece then a square, or drag it. Squares are 0..63 (a1 = 0). */
(function (root) {
  "use strict";
  const FILES = "abcdefgh";
  const STAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z"/></svg>`;

  class Board {
    constructor(el, opts) {
      this.el = el;
      this.o = Object.assign({ flip: false, coords: true, movable: () => false, targets: () => [], onMove: () => {}, onIllegal: () => {}, onTap: () => {} }, opts || {});
      this.cells = this.pos = null;
      this.sel = null;
      this.m = {};
      el.classList.add("board");
      el.innerHTML = `<div class="b-sqs"></div><div class="b-pcs"></div><svg class="b-arrows" viewBox="0 0 800 800" aria-hidden="true"><defs>${["", "-bad"].map(k => `<marker id="ah-${Board.n = Board.n || 1}${k}" class="${k ? "bad" : ""}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker>`).join("")}</defs><g class="rays"></g><g class="arw"></g></svg>`;
      this.ah = "ah-" + Board.n; Board.n++;
      this.sqs = el.querySelector(".b-sqs");
      this.pcs = el.querySelector(".b-pcs");
      this.arrows = el.querySelector(".b-arrows g.arw");
      this.rays = el.querySelector(".b-arrows g.rays");
      this.drawSquares();
      el.addEventListener("pointerdown", e => this.down(e));
      el.addEventListener("pointermove", e => this.moveDrag(e));
      el.addEventListener("pointerup", e => this.up(e));
      el.addEventListener("pointercancel", () => this.cancelDrag());
      el.addEventListener("contextmenu", e => e.preventDefault());
    }

    set(opts) { Object.assign(this.o, opts); if ("flip" in opts || "coords" in opts) { this.drawSquares(); this.draw(); this.marks(this.m); } }

    // where a square sits on screen (row 0 at the top)
    rc(sq) { const f = sq & 7, r = sq >> 3; return this.o.flip ? [r, 7 - f] : [7 - r, f]; }
    sqAt(row, col) { return this.o.flip ? row * 8 + (7 - col) : (7 - row) * 8 + col; }

    drawSquares() {
      let h = "";
      for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
        const sq = this.sqAt(row, col), light = ((sq & 7) + (sq >> 3)) % 2 === 1;
        let lab = "";
        if (this.o.coords) {
          if (col === 0) lab += `<span class="cr">${(sq >> 3) + 1}</span>`;
          if (row === 7) lab += `<span class="cf">${FILES[sq & 7]}</span>`;
        }
        h += `<div class="sq ${light ? "l" : "d"}" data-sq="${sq}">${lab}<i class="mk"></i></div>`;
      }
      this.sqs.innerHTML = h;
      this.cells = [];
      this.sqs.querySelectorAll(".sq").forEach(c => { this.cells[+c.dataset.sq] = c; });
    }

    /* pieces: an array of 64 piece letters (or null). anim: [[from, to], ...] slides those pieces in */
    position(board, anim) {
      this.pos = board.slice();
      this.draw(anim);
    }

    draw(anim) {
      if (!this.pos) return;
      let h = "";
      this.pos.forEach((p, sq) => {
        if (!p) return;
        const [row, col] = this.rc(sq);
        h += `<div class="pi" data-sq="${sq}" style="left:${col * 12.5}%;top:${row * 12.5}%">${Pieces.svg(p)}</div>`;
      });
      this.pcs.innerHTML = h;
      if (anim && anim.length && !Board.still) {
        for (const [from, to] of anim) {
          const el = this.pcs.querySelector(`.pi[data-sq="${to}"]`);
          if (!el) continue;
          const [r1, c1] = this.rc(from), [r2, c2] = this.rc(to);
          el.style.transition = "none";
          el.style.transform = `translate(${(c1 - c2) * 100}%, ${(r1 - r2) * 100}%)`;
          el.getBoundingClientRect();
          el.style.transition = "";
          el.style.transform = "";
        }
      }
    }

    /* marks: {hl, good, bad, hint, stars, dots, caps, last, theirs (the other side's last move), check, mate (the checkmated king), arrows: [[from, to, cls]]} — all square numbers */
    marks(m) {
      this.m = m || {};
      this.cells.forEach(c => { c.className = c.className.replace(/ (hl|good|bad|hint|last|theirs|mate|check|sel|star|dot|cap)\b/g, ""); });
      const add = (list, cls) => (list || []).forEach(sq => { if (this.cells[sq]) this.cells[sq].classList.add(cls); });
      add(this.m.last, "last"); add(this.m.hl, "hl"); add(this.m.hint, "hint"); add(this.m.good, "good"); add(this.m.bad, "bad");
      add(this.m.check !== undefined && this.m.check !== null ? [this.m.check] : [], "check");
      add(this.m.theirs, "theirs"); add(this.m.mate !== undefined && this.m.mate !== null ? [this.m.mate] : [], "mate");
      this.pcs.querySelectorAll(".pi.mated, .pi.landed").forEach(p => p.classList.remove("mated", "landed"));
      const pc = (sq, cls) => { const p = sq !== undefined && sq !== null && this.pcs.querySelector(`.pi[data-sq="${sq}"]`); if (p) p.classList.add(cls); };
      pc(this.m.mate, "mated"); if (this.m.theirs && this.m.theirs.length) pc(this.m.theirs[1], "landed");
      add(this.m.stars, "star"); add(this.m.dots, "dot"); add(this.m.caps, "cap");
      this.cells.forEach((c, sq) => { c.querySelector(".mk").innerHTML = (this.m.stars || []).includes(sq) ? STAR : ""; });
      if (this.sel !== null) { add([this.sel], "sel"); this.showTargets(); }
      this.drawArrows(this.m.arrows);
      this.drawRays();
    }

    drawArrows(list) {
      const c = sq => { const [r, col] = this.rc(sq); return [col * 100 + 50, r * 100 + 50]; };
      this.arrows.innerHTML = (list || []).map(([a, b, cls]) => {
        const [x1, y1] = c(a), [x2, y2] = c(b), len = Math.hypot(x2 - x1, y2 - y1), k = (len - 30) / len;
        return `<line class="${cls || ""}" x1="${x1}" y1="${y1}" x2="${x1 + (x2 - x1) * k}" y2="${y1 + (y2 - y1) * k}" marker-end="url(#${this.ah}${/bad/.test(cls || "") ? "-bad" : ""})"/>`;
      }).join("");
    }

    /* faint lines from the piece you've picked up to where it can go: one per direction, to the furthest square (Board.lines switches them) */
    drawRays() {
      if (this.sel === null || !Board.lines || this.o.dots === false) { this.rays.innerHTML = ""; return; }
      const c = sq => { const [r, col] = this.rc(sq); return [col * 100 + 50, r * 100 + 50]; };
      const far = {}, s = this.sel;
      for (const t of this.o.targets(s)) {
        const df = (t & 7) - (s & 7), dr = (t >> 3) - (s >> 3), straight = df === 0 || dr === 0 || Math.abs(df) === Math.abs(dr);
        const key = straight ? Math.sign(df) + "," + Math.sign(dr) : "k" + t, g = Math.max(Math.abs(df), Math.abs(dr));
        if (!far[key] || g > far[key].g) far[key] = { t, g };
      }
      const [x1, y1] = c(s);
      this.rays.innerHTML = Object.values(far).map(({ t }) => { const [x2, y2] = c(t); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join("");
    }

    showTargets() {
      if (this.sel === null || this.o.dots === false) return;
      for (const t of this.o.targets(this.sel)) this.cells[t].classList.add(this.pos[t] ? "cap" : "dot");
    }

    select(sq) {
      this.sel = sq;
      this.marks(this.m);
    }

    squareFromEvent(e) {
      const r = this.el.getBoundingClientRect();
      const col = Math.floor((e.clientX - r.left) / r.width * 8), row = Math.floor((e.clientY - r.top) / r.height * 8);
      if (col < 0 || col > 7 || row < 0 || row > 7) return null;
      return this.sqAt(row, col);
    }

    down(e) {
      if (e.button > 0) return;
      const sq = this.squareFromEvent(e);
      if (sq === null) return;
      this.press = { sq, x: e.clientX, y: e.clientY, drag: false };
      this.justSelected = false;
      const isTarget = this.sel !== null && this.o.targets(this.sel).includes(sq);
      if (this.o.movable(sq) && this.sel !== sq && !isTarget) { this.select(sq); this.justSelected = true; }
      try { this.el.setPointerCapture(e.pointerId); } catch (_) {}
    }

    moveDrag(e) {
      const p = this.press;
      if (!p || !this.o.movable(p.sq)) return;
      if (!p.drag && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 7) return;
      const el = this.pcs.querySelector(`.pi[data-sq="${p.sq}"]`);
      if (!el) return;
      if (!p.drag) { p.drag = true; p.el = el; el.classList.add("drag"); if (this.sel !== p.sq) this.select(p.sq); }
      e.preventDefault();
      const r = this.el.getBoundingClientRect(), size = r.width / 8;
      const [row, col] = this.rc(p.sq);
      p.el.style.transform = `translate(${e.clientX - r.left - (col + 0.5) * size}px, ${e.clientY - r.top - (row + 0.5) * size}px) scale(1.15)`;
    }

    cancelDrag() {
      const p = this.press;
      if (p && p.el) { p.el.classList.remove("drag"); p.el.style.transform = ""; }
      this.press = null;
    }

    up(e) {
      const p = this.press;
      this.press = null;
      if (!p) return;
      const sq = this.squareFromEvent(e);
      if (p.drag) {
        p.el.classList.remove("drag");
        const from = p.sq;
        if (sq !== null && sq !== from && this.o.targets(from).includes(sq)) {
          p.el.style.transition = "none";
          this.sel = null;
          this.o.onMove(from, sq, true);
        } else {
          p.el.style.transform = "";
          if (sq !== null && sq !== from) { this.select(null); this.o.onIllegal(from, sq); }
        }
        return;
      }
      if (sq === null) return;
      this.tap(sq, p.sq);
    }

    tap(sq, pressed) {
      const sel = this.sel;
      if (sel !== null && sel !== sq) {
        if (this.o.targets(sel).includes(sq)) { this.sel = null; this.o.onMove(sel, sq, false); return; }
        if (this.o.movable(sq)) { this.select(sq); return; }
        this.select(null);
        this.o.onIllegal(sel, sq);
        return;
      }
      if (sel === sq) { if (this.justSelected) { this.justSelected = false; return; } this.select(null); return; }
      if (!this.o.movable(sq)) this.o.onTap(sq);
    }

    flash(sq, cls) {
      const c = this.cells[sq];
      if (!c) return;
      c.classList.remove("flash-" + cls); void c.offsetWidth; c.classList.add("flash-" + cls);
      setTimeout(() => c.classList.remove("flash-" + cls), 900);
    }
  }

  root.Board = Board;
})(window);
