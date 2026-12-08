/* The computer's thinking, off the main thread so the board stays smooth:
   op "move" picks the computer's move, "mate" counts forced mates for both sides, "analyse" reviews a finished game. */
importScripts("engine.js");
const plain = m => m ? { from: m.from, to: m.to, promo: m.promo || null } : null;
onmessage = e => {
  const d = e.data, op = d.op || "move";
  const pos = () => { const p = new Chess.Position(d.fen); if (d.keys) p.keys = d.keys; return p; };
  if (op === "move") {
    const m = Chess.computerMove(pos(), d.level);
    postMessage({ id: d.id, from: m ? m.from : -1, to: m ? m.to : -1, promo: m && m.promo ? m.promo : null });
  } else if (op === "mate") {
    const p = pos();
    postMessage({ id: d.id, me: Chess.findMate(p, d.maxN || 3, d.budget || 900), them: Chess.mateThreat(p, d.maxN || 3, d.budget || 900) });
  } else if (op === "analyse") {
    let last = 0;
    const a = Chess.analyseGame(d.start, d.moves, d.me, (i, n) => { const now = Date.now(); if (now - last > 250) { last = now; postMessage({ id: d.id, progress: n ? i / n : 1 }); } }, 2);
    postMessage({ id: d.id, result: a });
  }
};
