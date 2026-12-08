/* Practice sets. Every position is checked by the tests: each mate puzzle has a mate, each "win material" puzzle has a
   capture that wins at least 2 points and at least one capture that doesn't, and each mate-in-two has a forced mate in
   exactly two (none in one). */
(function (root) {
  "use strict";
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const MATE = [
    { fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", tip: "The king's stuck behind his own pawns." },
    { fen: "7k/8/6K1/8/8/8/8/5Q2 w - - 0 1", tip: "Your king already covers g7 and h7." },
    { fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1", tip: "A knight check can't be blocked." },
    { fen: "k7/8/1K6/8/8/8/8/7R w - - 0 1", tip: "Your king already guards a7 and b7." },
    { fen: "6k1/5p1p/6p1/8/3Q4/2B5/8/6K1 w - - 0 1", tip: "The bishop can back up the queen." },
    { fen: "7k/R7/5N2/8/8/8/8/6K1 w - - 0 1", tip: "The knight guards two key squares." },
    { fen: "3k4/8/3K4/8/8/8/8/7Q w - - 0 1", tip: "Use the whole back rank." },
    { fen: "5rk1/5pp1/8/6NQ/8/8/5PPP/6K1 w - - 0 1", tip: "The knight's protecting a square next to the king." },
    { fen: "7k/6pp/8/8/8/1B6/8/4R1K1 w - - 0 1", tip: "The bishop already watches g8." },
    { fen: "8/8/8/8/8/5K2/7Q/4k3 w - - 0 1", tip: "Get the queen right next to the king, with your king guarding her." },
    { fen: START, play: ["e4", "f6", "Nc3", "g5"], tip: "Black's opened the diagonal to his king." },
    { fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", tip: "f7 is only guarded by the king." },
    { fen: "6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1", tip: "Back rank again, with the queen this time." },
    { fen: "k7/7R/8/8/8/8/8/6RK w - - 0 1", tip: "One rook holds the 7th rank." },
    { fen: "6k1/5ppp/8/8/8/8/r4PPP/4R1K1 w - - 0 1", tip: "Their rook's busy on your side of the board." },
    { fen: "5k2/5P2/5K2/8/8/8/8/1Q6 w - - 0 1", tip: "Your pawn and king already box him in." }
  ];
  const WIN = [
    { fen: "6k1/4pppp/b2n4/8/8/3Q4/5PPP/6K1 w - - 0 1", tip: "Which one has a pawn behind it?" },
    { fen: "6k1/4pppp/3n4/8/8/8/5PPP/b2R2K1 w - - 0 1", tip: "Look along the bottom rank." },
    { fen: "6k1/5ppp/8/1p3p2/4q3/2N5/5PPP/6K1 w - - 0 1", tip: "Even a protected piece can be worth taking if it's worth enough." },
    { fen: "6k1/5p1p/5rp1/8/1p6/n7/1B3PPP/6K1 w - - 0 1", tip: "Follow the long diagonal." },
    { fen: "6k1/3b1ppp/8/1p6/n2R4/8/5PPP/6K1 w - - 0 1", tip: "One of them is guarded by a pawn." },
    { fen: "6k1/1r3ppp/4p3/3p4/8/1Q6/5PPP/6K1 w - - 0 1", tip: "Who's guarding the rook?" },
    { fen: "6k1/7p/2p3p1/3n1p2/4P3/8/6PP/6K1 w - - 0 1", tip: "A pawn for a knight is a good swap, even if they take back." }
  ];
  // mate in two: you move, they reply (the toughest defence), you checkmate
  const MATE2 = [
    { fen: "6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1", tip: "Wall him in with one rook, then mate with the other." },
    { fen: "6k1/5ppp/8/8/8/3r4/R4PPP/6K1 w - - 0 1", tip: "Check on the back rank. If something blocks, take it." },
    { fen: "6Nk/6pp/4Q3/8/8/8/5PPP/6K1 w - - 0 1", tip: "Move the knight so it guards g8. Then the queen finishes it." },
    { fen: "6k1/5ppp/8/b7/8/2Q5/5PPP/6K1 w - - 0 1", tip: "Check on the back rank. Whatever blocks, you can take." },
    { fen: "6k1/4Bp1p/6p1/8/2Q5/8/5rPP/6K1 w - - 0 1", tip: "Check first. Your bishop's guarding f8." },
    { fen: "3N3k/6pp/8/8/8/2Q5/5PPP/6K1 w - - 0 1", tip: "Bring the knight in so it backs up the queen on g7." },
    { fen: "6k1/5p1p/4Q1p1/8/2Br4/8/6PP/6K1 w - - 0 1", tip: "Your bishop on c4 backs up a queen check." },
    { fen: "Q4nk1/5p1p/6p1/8/8/8/3B2PP/6K1 w - - 0 1", tip: "The knight on f8 is his only guard. Your bishop can pin it down." },
    { fen: "kN6/pp6/R7/8/1Q6/8/8/6K1 w - - 0 1", tip: "A quiet knight move takes away b8. Then the queen mates on the long diagonal." },
    { fen: "5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1", tip: "Give up the queen on g8. Then the knight does the rest." },
    { fen: "4k3/8/8/8/1R6/8/8/2K2R2 w - - 0 1", tip: "Same rook trick: one cuts him off, the other mates." },
    { fen: "4k3/8/8/8/8/3K2R1/8/5R2 w - - 0 1", tip: "Cut him off on the 7th rank first." }
  ];
  const api = { MATE, WIN, MATE2 };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Puzzles = api;
})(typeof window !== "undefined" ? window : this);
