/* Runs the computer's thinking off the main thread so the board stays smooth. */
importScripts("engine.js");
onmessage = e => {
  const { id, fen, keys, level } = e.data;
  const p = new Chess.Position(fen);
  if (keys) p.keys = keys;
  const m = Chess.computerMove(p, level);
  postMessage({ id, from: m ? m.from : -1, to: m ? m.to : -1, promo: m && m.promo ? m.promo : null });
};
