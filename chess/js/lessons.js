/* The course. Each lesson is a list of steps; the app runs them and the tests check every position.
   Step types:
     talk    I explain something on the board (hl = highlight squares, dots = show a piece's moves, arrows)
     tap     tap one of the target squares          taps   tap each named square in turn
     place   tap where a piece goes when setting up  quiz   pick an answer
     drill   move your piece to every star / take every black piece (Black doesn't move), fewest moves wins
     move    make one move that does what's asked (goal)
     line    play through a set of moves; the other side's replies are automatic
     play    play it out against the computer until the goal (checkmate)
     mateN   force mate in n moves: you move, the computer defends as well as it can, you finish */
(function (root) {
  "use strict";
  const EMPTY = "8/8/8/8/8/8/8/8 w - - 0 1";
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const file = f => [1, 2, 3, 4, 5, 6, 7, 8].map(r => f + r);
  const rank = r => "abcdefgh".split("").map(f => f + r);

  const UNITS = [
    { id: "u1", title: "The board", lessons: [
      { id: "board", title: "Meet the board", blurb: "Squares, files, ranks and how to name every square.", steps: [
        { t: "talk", fen: EMPTY, coords: false, say: "Hi, I'm Claude, and I'll be your coach. We're starting right at the beginning, so you don't need to know anything yet.<br><br>This is a chessboard: 64 squares, 8 across and 8 up, light and dark in turn." },
        { t: "talk", fen: EMPTY, coords: false, hl: ["h1"], say: "The board always goes so that each player has a <b>light square in the bottom-right corner</b>. Easy way to remember it: <i>light on the right</i>." },
        { t: "talk", fen: START, coords: false, say: "This is how a game starts. White's pieces are at the bottom and Black's are at the top. <b>White always moves first</b>, then you take turns." },
        { t: "talk", fen: EMPTY, hl: file("e"), say: "The columns going up the board are called <b>files</b>. They're named with letters, <b>a</b> to <b>h</b>, from left to right. This one's the e-file." },
        { t: "talk", fen: EMPTY, hl: rank(4), say: "The rows going across are called <b>ranks</b>. They're numbered <b>1</b> to <b>8</b>, starting from White's side. This is the 4th rank." },
        { t: "talk", fen: EMPTY, hl: ["e4"], say: "Put the two together and every square has its own name: the file's letter, then the rank's number. Where the e-file meets the 4th rank is <b>e4</b>." },
        { t: "taps", fen: EMPTY, items: ["e4", "a1", "h8", "d5", "c2"], say: "Your turn. Use the letters along the bottom and the numbers up the side." },
        { t: "quiz", fen: EMPTY, coords: false, say: "Which square is in White's bottom-right corner?", options: ["a1", "h1", "h8", "a8"], answer: 1,
          why: "Files go a to h from left to right, and ranks go 1 to 8 from the bottom. So bottom-right is h1, and it's a light square: light on the right." }
      ], outro: "You can name any square on the board now. That's the language chess is written in." },
      { id: "squares", title: "Square names practice", blurb: "Find squares by name, then without the labels.", steps: [
        { t: "taps", fen: EMPTY, items: ["f3", "b6", "g1", "d8", "a5", "e7"], say: "Quick practice. Tap each square I name." },
        { t: "taps", fen: EMPTY, coords: false, items: ["e4", "d1", "h1", "a8", "c3", "f6"], say: "Now without the labels. Count from the corners: a1 is bottom-left, h8 is top-right." }
      ], outro: "You'll get quicker with practice. There's a timed version in Practice." }
    ] },

    { id: "u2", title: "The pieces", lessons: [
      { id: "army", title: "Meet the pieces", blurb: "The six kinds of piece and where they start.", steps: [
        { t: "talk", fen: START, say: "Each side starts with 16 pieces: <b>8 pawns, 2 rooks, 2 knights, 2 bishops, a queen and a king</b>. Let's meet them." },
        { t: "talk", fen: START, hl: rank(2), say: "These are the <b>pawns</b>, the foot soldiers. Small, but there are lots of them. White's line up on the 2nd rank." },
        { t: "talk", fen: START, hl: ["a1", "h1"], say: "In the corners are the <b>rooks</b>. They look like castle towers, so some people call them castles." },
        { t: "talk", fen: START, hl: ["b1", "g1"], say: "Next to the rooks are the <b>knights</b>, the horses." },
        { t: "talk", fen: START, hl: ["c1", "f1"], say: "Then the <b>bishops</b>, with the pointed hats." },
        { t: "talk", fen: START, hl: ["d1"], say: "This is the <b>queen</b>, the strongest piece on the board." },
        { t: "talk", fen: START, hl: ["e1"], say: "And the <b>king</b>. He isn't strong, but he's the most important piece: the whole game is about trapping the other side's king." },
        { t: "tap", fen: START, targets: ["b1", "g1"], say: "Tap one of White's knights." },
        { t: "tap", fen: START, targets: ["d8"], say: "Tap Black's queen." },
        { t: "tap", fen: START, targets: ["a8", "h8"], say: "Tap one of Black's rooks." },
        { t: "tap", fen: START, targets: ["e1"], say: "Tap White's king." },
        { t: "tap", fen: START, targets: ["c1", "f1", "c8", "f8"], say: "Tap any bishop." }
      ], outro: "That's the whole cast. Next you'll set them up." },
      { id: "setup", title: "Setting up the board", blurb: "Put every piece on its starting square.", steps: [
        { t: "talk", fen: "8/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1", say: "Let's set up. The pawns go in a line across the 2nd rank for White and the 7th for Black." },
        { t: "place", fen: "8/pppppppp/8/8/8/8/PPPPPPPP/8 w - - 0 1", piece: "R", targets: ["a1", "h1"], say: "Rooks go in the corners. Tap the two squares where White's rooks go." },
        { t: "place", fen: "8/pppppppp/8/8/8/8/PPPPPPPP/R6R w - - 0 1", piece: "N", targets: ["b1", "g1"], say: "Knights go next to the rooks. Tap where they go." },
        { t: "place", fen: "8/pppppppp/8/8/8/8/PPPPPPPP/RN4NR w - - 0 1", piece: "B", targets: ["c1", "f1"], say: "Bishops next, beside the knights." },
        { t: "place", fen: "8/pppppppp/8/8/8/8/PPPPPPPP/RNB2BNR w - - 0 1", piece: "Q", targets: ["d1"], say: "Now the queen. She goes on her own colour, so the white queen starts on the <b>light</b> square of the two in the middle." },
        { t: "place", fen: "8/pppppppp/8/8/8/8/PPPPPPPP/RNBQ1BNR w - - 0 1", piece: "K", targets: ["e1"], say: "And the king goes on the last square left." },
        { t: "talk", fen: START, hl: ["d8", "e8"], say: "Black sets up the same way, facing White. The black queen goes on <b>d8</b>, a dark square, because queens start on their own colour. The kings face each other on the e-file." },
        { t: "quiz", fen: START, say: "Where does the white queen start?", options: ["d1", "e1", "c1", "d2"], answer: 0, why: "d1, the light square, because the queen goes on her own colour. The king goes next to her on e1." }
      ], outro: "You can set up a board. More people get that wrong than you'd think." },
      { id: "values", title: "What the pieces are worth", blurb: "Points for each piece, and spotting a good swap.", steps: [
        { t: "talk", fen: "8/8/8/8/8/8/8/PNBRQK2 w - - 0 1", say: "Pieces aren't equal, so players count them in points. It's how you tell whether a swap is a good deal." },
        { t: "talk", fen: "8/8/8/8/8/8/8/PNBRQK2 w - - 0 1", say: "Pawn <b>1</b>. Knight <b>3</b>. Bishop <b>3</b>. Rook <b>5</b>. Queen <b>9</b>.<br><br>The king doesn't get a number. You can't swap him: if he's trapped, the game's over." },
        { t: "quiz", say: "Which is worth more?", options: ["A rook", "A bishop", "They're the same"], answer: 0, why: "A rook is 5 points and a bishop is 3." },
        { t: "quiz", say: "You can swap your knight for their rook. Good deal?", options: ["Yes", "No"], answer: 0, why: "You give 3 points and get 5. You end up 2 ahead." },
        { t: "quiz", say: "You can swap your queen for their rook and a pawn. Good deal?", options: ["Yes", "No"], answer: 1, why: "You'd give 9 points and get 6. Keep the queen." },
        { t: "quiz", say: "Knight or bishop: which is worth more?", options: ["Knight", "Bishop", "About the same"], answer: 2, why: "Both are worth 3. Which one's better depends on the position." }
      ], outro: "Points help you judge every swap. You'll use them all the time." }
    ] },

    { id: "u3", title: "How the pieces move", lessons: [
      { id: "rook", title: "The rook", blurb: "Straight lines, as far as you like.", steps: [
        { t: "talk", fen: "8/8/8/8/3R4/8/8/8 w - - 0 1", dots: "d4", say: "The <b>rook</b> moves in straight lines: up, down, left or right, as many squares as it likes. The dots show where it can go." },
        { t: "talk", fen: "8/8/3P4/8/1P1R4/8/8/8 w - - 0 1", dots: "d4", say: "It can't jump over anything. If a piece is in the way, the rook has to stop before it." },
        { t: "drill", fen: "8/8/8/8/8/8/8/R7 w - - 0 1", piece: "R", stars: ["a8", "h8"], say: "Move the rook onto each star. Drag it, or tap it and then tap where it should go. The fewer moves, the better." },
        { t: "drill", fen: "8/8/8/8/3R4/8/8/8 w - - 0 1", piece: "R", stars: ["d7", "g7", "g2", "b2"], say: "Four stars this time." },
        { t: "drill", fen: "8/8/2P5/8/8/2R2P2/8/8 w - - 0 1", piece: "R", stars: ["c8", "h3"], say: "Your own pawns are in the way. Go round them." }
      ], outro: "Rooks are worth 5. They love open lines with nothing in the way." },
      { id: "bishop", title: "The bishop", blurb: "Diagonals, and always on one colour.", steps: [
        { t: "talk", fen: "8/8/8/8/3B4/8/8/8 w - - 0 1", dots: "d4", say: "The <b>bishop</b> moves diagonally, as many squares as it likes." },
        { t: "talk", fen: "8/8/8/8/8/8/8/2B2B2 w - - 0 1", dots: ["c1", "f1"], say: "A bishop stays on the same colour for the whole game. You start with one that lives on dark squares and one on light squares." },
        { t: "drill", fen: "8/8/8/8/8/8/8/2B5 w - - 0 1", piece: "B", stars: ["e3", "h6"], say: "Collect the stars with the bishop." },
        { t: "drill", fen: "8/8/8/8/3B4/8/8/8 w - - 0 1", piece: "B", stars: ["a1", "h8", "a7", "g1"], say: "Four corners of its world." },
        { t: "drill", fen: "8/8/8/8/3P4/2P5/1B6/8 w - - 0 1", piece: "B", stars: ["h8", "a3"], say: "The long diagonal is blocked by your pawns. Find another way." }
      ], outro: "Bishops are worth 3. They like long, open diagonals." },
      { id: "queen", title: "The queen", blurb: "Rook and bishop in one.", steps: [
        { t: "talk", fen: "8/8/8/8/3Q4/8/8/8 w - - 0 1", dots: "d4", say: "The <b>queen</b> moves like a rook and a bishop put together: any straight line or diagonal, as far as she likes." },
        { t: "talk", fen: "8/8/8/8/3Q4/8/8/8 w - - 0 1", dots: "d4", say: "That's why she's worth 9. Losing her by accident is the quickest way to lose a game, so keep an eye on her." },
        { t: "drill", fen: "8/8/8/8/8/8/8/3Q4 w - - 0 1", piece: "Q", stars: ["d8", "h4", "e1"], say: "Collect the stars with the queen." },
        { t: "drill", fen: "8/8/8/8/3P4/8/8/Q7 w - - 0 1", piece: "Q", stars: ["h8", "a8", "h1"], say: "Your pawn's blocking the long diagonal." }
      ], outro: "The queen's your strongest piece. Use her, but don't give her away." },
      { id: "king", title: "The king", blurb: "One square, any direction.", steps: [
        { t: "talk", fen: "8/8/8/8/3K4/8/8/8 w - - 0 1", dots: "d4", say: "The <b>king</b> moves one square in any direction." },
        { t: "talk", fen: "8/8/8/8/3K4/8/8/8 w - - 0 1", dots: "d4", say: "Slow, but he's the piece that matters most. You'll see soon that the king can never move onto a square where he could be taken." },
        { t: "drill", fen: "8/8/8/8/8/8/8/4K3 w - - 0 1", piece: "K", stars: ["e3", "g3"], say: "Walk the king to both stars." },
        { t: "drill", fen: "8/8/8/8/8/8/8/K7 w - - 0 1", piece: "K", stars: ["h8"], say: "All the way across. Hint: diagonals are just as quick as straight lines for a king." }
      ], outro: "Small steps, big responsibility." },
      { id: "knight", title: "The knight", blurb: "The L-shaped jump.", steps: [
        { t: "talk", fen: "8/8/8/8/3N4/8/8/8 w - - 0 1", dots: "d4", say: "The <b>knight</b> moves in an L shape: two squares in one direction, then one square to the side." },
        { t: "talk", fen: START, dots: ["b1", "g1"], say: "It's the only piece that can <b>jump</b> over others. That's how the knights can get out at the start, straight over the pawns." },
        { t: "talk", fen: "8/8/8/8/3N4/8/8/8 w - - 0 1", dots: "d4", hl: ["d4"], say: "Handy to know: a knight on a dark square always lands on a light one, and the other way round." },
        { t: "drill", fen: "8/8/8/8/8/8/8/1N6 w - - 0 1", piece: "N", stars: ["c3", "d5"], say: "Hop the knight onto the stars." },
        { t: "drill", fen: "8/8/8/8/3N4/8/8/8 w - - 0 1", piece: "N", stars: ["d5"], say: "The star's right next door. That's further than it looks for a knight." },
        { t: "drill", fen: "8/8/8/8/8/8/8/6N1 w - - 0 1", piece: "N", stars: ["e2", "f4", "h5"], say: "Three stars." }
      ], outro: "Knights are worth 3. They're hard to see coming, which is half the fun." },
      { id: "pawn", title: "The pawn", blurb: "Forward only, and the first-move double step.", steps: [
        { t: "talk", fen: "8/8/8/8/8/8/4P3/8 w - - 0 1", dots: "e2", say: "<b>Pawns</b> move straight forward one square at a time. On its very first move, a pawn can go one or two squares." },
        { t: "talk", fen: "8/8/8/4p3/4P3/8/8/8 w - - 0 1", dots: "e4", hl: ["e5"], say: "Pawns can never move backwards. And if anything's directly in front, the pawn's stuck, even if it's an enemy piece." },
        { t: "drill", fen: "8/8/8/8/8/8/4P3/8 w - - 0 1", piece: "P", stars: ["e4", "e6"], say: "March the pawn up to both stars." },
        { t: "talk", fen: "8/4P3/8/8/8/8/8/8 w - - 0 1", hl: ["e8"], say: "If a pawn makes it all the way to the far end, it turns into a queen (or another piece). That's called <b>promotion</b>. We'll come back to it." }
      ], outro: "Pawns are only worth 1, but they shape the whole game." }
    ] },

    { id: "u4", title: "Taking pieces", lessons: [
      { id: "capture", title: "How to take", blurb: "Capturing with every piece.", steps: [
        { t: "talk", fen: "3n4/8/8/8/3R4/8/8/8 w - - 0 1", arrows: [["d4", "d8"]], say: "To <b>capture</b>, move onto a square with an enemy piece on it. Their piece comes off the board." },
        { t: "talk", fen: "3n4/8/8/8/3R4/8/8/8 w - - 0 1", say: "Every piece captures the same way it moves, apart from the pawn (that's next). You can't jump over pieces to capture, unless you're a knight, and you can never take your own." },
        { t: "drill", fen: "8/1p4p1/8/8/1R4p1/8/8/8 w - - 0 1", piece: "R", say: "Take all the black pieces with the rook. They won't move, so take your time." },
        { t: "drill", fen: "8/8/1p3p2/8/3B4/8/1p6/8 w - - 0 1", piece: "B", say: "Now with the bishop." },
        { t: "drill", fen: "8/8/8/6p1/4p3/2p5/8/1N6 w - - 0 1", piece: "N", say: "And the knight." },
        { t: "drill", fen: "8/3p4/8/8/p7/7p/8/3Q4 w - - 0 1", piece: "Q", say: "Finally the queen." }
      ], outro: "Taking pieces is how you get ahead. More points on the board usually means you're winning." },
      { id: "pawncap", title: "Pawns capture differently", blurb: "Straight to move, diagonal to take.", steps: [
        { t: "talk", fen: "8/8/8/3ppp2/4P3/8/8/8 w - - 0 1", dots: "e4", say: "Pawns are the odd ones out. They move straight forward, but they <b>capture diagonally</b>: one square forward to the left or right." },
        { t: "move", fen: "8/8/8/3np3/4P3/8/8/8 w - - 0 1", goal: { capture: "d5" }, say: "Take the knight with your pawn.", ok: "Pawn takes knight. A 3-point piece for your 1-point pawn." },
        { t: "drill", fen: "8/8/8/3p4/2p5/1p6/P7/8 w - - 0 1", piece: "P", say: "Take all three, one diagonal step at a time." }
      ], outro: "Remember: pawns move straight and capture diagonally." },
      { id: "trade", title: "Safe and unsafe captures", blurb: "Is it protected? Count before you take.", steps: [
        { t: "talk", fen: "4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0 1", arrows: [["d1", "d5"], ["e6", "d5"]], say: "Before you take something, check whether it's <b>protected</b>. Your rook can take the knight… but then that pawn takes your rook." },
        { t: "talk", fen: "4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0 1", say: "That swap is your rook (5) for their knight (3). You'd end up 2 points down. Not worth it." },
        { t: "move", fen: "6k1/8/2p5/3n4/8/8/8/b2RK3 w - - 0 1", goal: { win: 2 }, say: "One of these black pieces is protected. The other's free. Take the free one.",
          ok: "Free bishop. Nobody can take your rook back.", wrong: "That one's protected. Look for the piece nobody's guarding." },
        { t: "move", fen: "4k3/8/8/7p/6n1/1b6/8/3QK3 w - - 0 1", goal: { win: 2 }, say: "Your queen can take two things. Which is safe?",
          ok: "Right. The bishop was free (and it was attacking your queen).", wrong: "That piece is protected, and your queen would be taken. Try the other one." },
        { t: "quiz", say: "Your bishop can take a pawn, but their knight would then take your bishop. Worth it?", options: ["Yes, a capture's a capture", "No, I'd give 3 to get 1"], answer: 1, why: "You'd lose a 3-point bishop for a 1-point pawn." }
      ], outro: "Always ask: is it protected? If it is, count what you'd give and what you'd get." }
    ] },

    { id: "u5", title: "Check and checkmate", lessons: [
      { id: "check", title: "Check", blurb: "When the king's attacked, and the three ways out.", steps: [
        { t: "talk", fen: "4r1k1/8/8/8/8/8/8/4K3 w - - 0 1", arrows: [["e8", "e1"]], say: "When a king is under attack, it's in <b>check</b>. Here Black's rook is attacking your king." },
        { t: "talk", fen: "4r1k1/8/8/8/8/8/8/4K3 w - - 0 1", say: "If you're in check, you must get out of it with your very next move. There are three ways:<br>1. <b>Move</b> the king to a safe square.<br>2. <b>Block</b> it by putting a piece in the way.<br>3. <b>Capture</b> the piece giving check." },
        { t: "move", fen: "4r1k1/8/8/8/8/8/8/4K3 w - - 0 1", goal: { escape: "king" }, say: "Only the king can do anything here. Move him out of the rook's line.", ok: "Out of check. The rook only covers the e-file, so stepping off it is safe." },
        { t: "move", fen: "4k3/8/8/8/8/3B4/6PP/4r2K w - - 0 1", goal: { escape: "block" }, say: "The rook's checking along the bottom rank and your king's boxed in. Block the check.", ok: "Bishop to f1 blocks the line. The rook can't see through it.", wrong: "That doesn't block the rook. Which of your pieces can get in between?" },
        { t: "move", fen: "6k1/8/8/8/8/8/6PP/3Rr2K w - - 0 1", goal: { escape: "capture" }, say: "Same trouble, but this time you can get rid of the piece giving check.", ok: "Rook takes rook. No attacker, no check." },
        { t: "quiz", say: "Can you ever leave your king in check, or move into check?", options: ["Yes, if you're winning", "No, never"], answer: 1, why: "Never. A move that leaves your king attacked isn't allowed, so this app won't let you play one." }
      ], outro: "Check means deal with it now: move, block or capture." },
      { id: "checkmate", title: "Checkmate", blurb: "In check with no way out: game over.", steps: [
        { t: "talk", fen: "4R1k1/5ppp/8/8/8/8/8/6K1 b - - 0 1", arrows: [["e8", "g8"]], say: "If a king is in check and there's no way out, that's <b>checkmate</b>, and the game's over. Checkmate is how you win." },
        { t: "talk", fen: "4R1k1/5ppp/8/8/8/8/8/6K1 b - - 0 1", hl: ["f7", "g7", "h7", "f8", "h8"], say: "Look at why. The king's own pawns box him in, the rook covers f8 and h8, nothing can block, and nothing can take the rook. No way out." },
        { t: "quiz", fen: "4R1k1/5p1p/6p1/8/8/8/8/6K1 b - - 0 1", say: "Black to move. Is this checkmate?", options: ["Yes", "No"], answer: 1, why: "No. The king can step out to g7." },
        { t: "quiz", fen: "7k/7Q/6K1/8/8/8/8/8 b - - 0 1", say: "Black to move. Is this checkmate?", options: ["Yes", "No"], answer: 0, why: "Yes. The queen's giving check, the king can't take her because your king protects her, and she covers every square he could run to." },
        { t: "quiz", fen: "4R1k1/5ppp/8/8/8/b7/8/6K1 b - - 0 1", say: "Black to move. Is this checkmate?", options: ["Yes", "No"], answer: 1, why: "No. The bishop can come back to f8 and block the check." }
      ], outro: "Checkmate: in check, and nothing works. That's the whole aim of the game." },
      { id: "mate1", title: "Checkmate in one", blurb: "Your first checkmates.", steps: [
        { t: "move", fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", goal: { mate: true }, say: "White to move. Find the checkmate.", ok: "Checkmate! It's called a back-rank mate: the king's trapped behind his own pawns." },
        { t: "move", fen: "7k/8/6K1/8/8/8/8/5Q2 w - - 0 1", goal: { mate: true }, say: "Your king and queen work together here. Find the mate.", ok: "Checkmate. Your king covers g7 and h7, and the queen does the rest." },
        { t: "move", fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1", goal: { mate: true }, say: "Knights can give check over the top of everything. Find the mate.", ok: "Checkmate! The king's smothered by his own pieces." },
        { t: "move", fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", goal: { mate: true }, say: "Black's just made a mistake. Checkmate them.", ok: "Checkmate. Your bishop protects the queen, so the king can't take her." },
        { t: "move", fen: "k7/7R/8/8/8/8/8/6RK w - - 0 1", goal: { mate: true }, say: "Two rooks. One's already guarding the 7th rank.", ok: "Checkmate. One rook holds the 7th rank, the other checks on the 8th." }
      ], outro: "Spotting a mate in one wins a lot of games. There are more in Practice." },
      { id: "stalemate", title: "Stalemate", blurb: "No moves, not in check: it's a draw.", steps: [
        { t: "talk", fen: "k7/2Q5/1K6/8/8/8/8/8 b - - 0 1", hl: ["a7", "b7", "b8"], say: "Black to move. Their king isn't in check, but every square it could go to is attacked, and they've nothing else to move. That's <b>stalemate</b>, and it's a <b>draw</b>." },
        { t: "talk", fen: "k7/2Q5/1K6/8/8/8/8/8 b - - 0 1", say: "Stalemate is the classic way to throw away a game you're winning. When you're well ahead, make sure their king always has a move, right up until you checkmate it." },
        { t: "move", fen: "k7/8/1K6/2Q5/8/8/8/8 w - - 0 1", goal: { mate: true }, say: "Find the checkmate. Careful: one tempting move is stalemate.", ok: "Checkmate, not stalemate. Nicely done." },
        { t: "quiz", say: "Stalemate is…", options: ["A win for whoever caused it", "A draw", "A loss for whoever caused it"], answer: 1, why: "It's a draw, even if one side has loads more pieces." }
      ], outro: "Well ahead? Don't stalemate. Leave their king a square until you can mate." }
    ] },

    { id: "u6", title: "Special moves", lessons: [
      { id: "castling", title: "Castling", blurb: "King and rook move together.", steps: [
        { t: "talk", fen: "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", say: "<b>Castling</b> is the one move where two of your pieces move at once. It tucks your king away safely and brings a rook into the game." },
        { t: "talk", fen: "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", arrows: [["e1", "g1"], ["h1", "f1"]], say: "The king moves <b>two squares</b> towards a rook, and that rook jumps over to the square on the king's other side." },
        { t: "move", fen: "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", goal: { castle: "K" }, say: "Castle on the king's side (kingside, or short castling). Move your king two squares to the right.", ok: "That's castling. King tucked in the corner, rook ready to join in.", wrong: "To castle, move the king itself two squares towards the rook on h1." },
        { t: "move", fen: "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", goal: { castle: "Q" }, say: "Now the other way: castle queenside (long castling). King two squares to the left.", ok: "Queenside castling. The rook ends up on d1.", wrong: "Move the king two squares towards the rook on a1." },
        { t: "talk", fen: "r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1", say: "You can only castle if:<br>• neither the king nor that rook has moved yet<br>• there's nothing between them<br>• you're not in check<br>• the king doesn't pass through, or land on, a square that's attacked." },
        { t: "quiz", fen: "4k3/8/8/8/2b5/8/8/4K2R w K - 0 1", say: "Can White castle kingside here?", options: ["Yes", "No"], answer: 1, why: "No. The bishop attacks f1, and the king would have to pass through it." },
        { t: "quiz", fen: "4r1k1/8/8/8/8/8/8/4K2R w K - 0 1", say: "Can White castle here?", options: ["Yes", "No"], answer: 1, why: "No. White's in check, and you can't castle your way out of check." }
      ], outro: "Castle early in most games. It's the easiest way to keep your king safe." },
      { id: "promotion", title: "Promotion", blurb: "Pawn reaches the end, becomes a queen.", steps: [
        { t: "talk", fen: "8/4P3/8/8/8/8/8/k6K w - - 0 1", hl: ["e8"], say: "When a pawn reaches the far end of the board, it <b>promotes</b>: you swap it for a queen, rook, bishop or knight. Nearly everyone picks a queen." },
        { t: "move", fen: "8/4P3/8/8/8/8/8/k6K w - - 0 1", goal: { promote: true }, say: "Push the pawn to the end and make a new queen.", ok: "A brand new queen. Your 1-point pawn just became 9 points." },
        { t: "move", fen: "1r5k/2P5/8/8/8/8/8/7K w - - 0 1", goal: { promote: true, capture: "b8" }, say: "This time, promote by capturing the rook.", ok: "Two for one: you took a rook and got a queen.", wrong: "Pawns capture diagonally. Take the rook on b8 as you promote." },
        { t: "quiz", say: "Can you have two queens at once?", options: ["Yes", "No"], answer: 0, why: "Yes. You can promote to a queen even if you've still got your first one." }
      ], outro: "Pawns near the end are dangerous. Push yours, and stop theirs." },
      { id: "enpassant", title: "En passant", blurb: "The strangest rule in chess.", steps: [
        { t: "talk", fen: "4k3/3p4/8/4P3/8/8/8/4K3 w - - 0 1", say: "<b>En passant</b> (French for 'in passing') is the strangest rule in chess, and it's only for pawns." },
        { t: "talk", fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", last: ["d7", "d5"], say: "Black's pawn has just moved two squares, from d7 to d5, and landed right beside your pawn. It skipped past d6, the square your pawn could have taken it on." },
        { t: "talk", fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", last: ["d7", "d5"], arrows: [["e5", "d6"]], say: "So you're allowed to take it anyway, as if it had only moved one square. Your pawn goes to <b>d6</b> and Black's pawn comes off." },
        { t: "move", fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", last: ["d7", "d5"], goal: { ep: true }, say: "Take it en passant.", ok: "That's en passant. Weird, but legal.", wrong: "Move your pawn diagonally to d6, behind Black's pawn." },
        { t: "talk", fen: "4k3/8/3P4/8/8/8/8/4K3 b - - 0 1", say: "There's a catch: you can only do it with your very next move. Wait a turn and the chance has gone." },
        { t: "quiz", say: "When can you capture en passant?", options: ["Any time two pawns are side by side", "Only straight after their pawn moved two squares", "Only with a queen"], answer: 1, why: "Only on the move straight after their pawn's two-square jump." }
      ], outro: "It doesn't come up often, but it'll catch you out if you don't know it." }
    ] },

    { id: "u7", title: "The rules of a game", lessons: [
      { id: "turns", title: "Taking turns", blurb: "Who goes first, no passing, touch-move.", steps: [
        { t: "talk", fen: START, say: "White always goes first. Then you take turns, one move each." },
        { t: "talk", fen: START, say: "You can't skip a go. Even if every move looks bad, you have to make one." },
        { t: "talk", fen: START, say: "Over a real board there's <b>touch-move</b>: if you touch one of your pieces, you have to move it. If you just want to straighten one up, say 'adjust' first." },
        { t: "quiz", say: "Who moves first?", options: ["White", "Black", "Whoever wants to"], answer: 0, why: "White, always." },
        { t: "quiz", say: "Can you pass instead of moving?", options: ["Yes", "No"], answer: 1, why: "No. You always have to make a move." }
      ], outro: "Simple, but worth knowing before your first real game." },
      { id: "endings", title: "How games end", blurb: "Wins, resigning and the five kinds of draw.", steps: [
        { t: "talk", say: "A game ends in a <b>win</b> when one side is checkmated, or when a player <b>resigns</b> (gives up). People often resign when they're too far behind to come back." },
        { t: "talk", say: "It's a <b>draw</b> when:<br>• it's stalemate<br>• both players agree to a draw<br>• the same position comes up three times (<b>repetition</b>)<br>• 50 moves each go by with no captures and no pawn moves<br>• nobody has enough pieces left to checkmate, like king against king." },
        { t: "quiz", fen: "8/8/4k3/8/8/2K5/8/8 w - - 0 1", say: "Only the kings are left. What happens?", options: ["White wins", "It's a draw", "Keep playing"], answer: 1, why: "Two kings can't checkmate each other, so it's a draw straight away." },
        { t: "quiz", fen: "8/8/4k3/8/8/2KN4/8/8 w - - 0 1", say: "King and knight against a king. Can White force checkmate?", options: ["Yes", "No, it's a draw"], answer: 1, why: "A single knight or bishop can't force checkmate, so it's a draw." },
        { t: "quiz", say: "What does resigning mean?", options: ["Giving up the game", "Asking for a draw", "Taking a move back"], answer: 0, why: "Resigning is giving up. The other player wins." }
      ], outro: "Most of your games will end in checkmate or resignation, but now you know the draws too." },
      { id: "notation", title: "Reading moves", blurb: "How moves are written down.", steps: [
        { t: "talk", say: "Moves are written in a short code. Each piece has a letter: <b>K</b> king, <b>Q</b> queen, <b>R</b> rook, <b>B</b> bishop, <b>N</b> knight (because K was taken). Pawns don't get a letter." },
        { t: "talk", fen: START, arrows: [["g1", "f3"]], say: "Then add the square it moved to. <b>Nf3</b> means a knight moved to f3. <b>e4</b> on its own means a pawn moved to e4." },
        { t: "talk", say: "A few extras:<br><b>x</b> means a capture: Bxf7 is bishop takes on f7<br><b>+</b> is check and <b>#</b> is checkmate<br><b>O-O</b> is castling kingside, <b>O-O-O</b> queenside<br><b>=Q</b> is a pawn promoting to a queen." },
        { t: "move", fen: START, goal: { san: ["Nf3"] }, say: "Play <b>Nf3</b>.", ok: "Knight to f3.", wrong: "Nf3 is a knight moving to f3." },
        { t: "move", fen: START, goal: { san: ["e4"] }, say: "Now play <b>e4</b>.", ok: "Pawn to e4. The most popular first move there is.", wrong: "No letter means a pawn. Move a pawn to e4." },
        { t: "quiz", say: "What does <b>Qxd7#</b> mean?", options: ["Queen to d7, check", "Queen takes on d7, checkmate", "Queen protects d7"], answer: 1, why: "x is a capture and # is checkmate." },
        { t: "quiz", say: "What's <b>O-O</b>?", options: ["Castling kingside", "Castling queenside", "A draw"], answer: 0, why: "Two O's for the short castle, kingside. Three for queenside." }
      ], outro: "The move list in Play uses this code, with plain English next to it." }
    ] },

    { id: "u8", title: "Playing well", lessons: [
      { id: "opening", title: "A good start", blurb: "Centre, develop, castle.", steps: [
        { t: "talk", fen: START, say: "The start of a game is the <b>opening</b>. Three simple rules will put you ahead of most beginners:<br>1. Put a pawn or two in the <b>centre</b>.<br>2. Bring out your <b>knights and bishops</b>.<br>3. <b>Castle</b> to get your king safe." },
        { t: "line", fen: START, moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "O-O"], say: "Let's play through a classic opening. I'll give you each move, and Black's replies are automatic.",
          notes: { e4: "A pawn in the centre. It also opens lines for your queen and bishop.", Nf3: "Knight out, towards the centre. It's attacking Black's e5 pawn too.", Bc4: "Bishop out, aiming at f7, the weakest square near Black's king.", "O-O": "Castled. King safe, rook ready. That's a great start." } },
        { t: "quiz", say: "Early in the game, what's better?", options: ["Moving one piece lots of times", "Bringing out different pieces"], answer: 1, why: "Every new piece you bring out is another one in the fight." },
        { t: "quiz", say: "Why not bring your queen out really early?", options: ["She's not allowed out yet", "She gets chased by smaller pieces and you waste moves", "No reason, do it every game"], answer: 1, why: "Their knights and bishops attack her, she has to keep running, and they get their pieces out for free." }
      ], outro: "Centre, develop, castle. Do that every game and you'll get good positions." },
      { id: "hanging", title: "Don't leave pieces hanging", blurb: "The habit that saves the most games.", steps: [
        { t: "talk", say: "A piece is <b>hanging</b> when it can be taken for free. Most beginner games are lost to hanging pieces, not clever tricks." },
        { t: "talk", say: "So before every move, ask two questions:<br>1. What does their last move attack?<br>2. After my move, what can they take?" },
        { t: "move", fen: "6k1/5ppp/8/8/4p3/5N2/5PPP/6K1 w - - 0 1", goal: { safe: true }, say: "Black's pawn on e4 is attacking your knight. Move the knight somewhere safe.", ok: "Safe. The knight's out of danger.", wrong: "The knight can still be taken there. Find a square where it's safe." },
        { t: "move", fen: "6k1/4pppp/b2n4/8/8/3Q4/5PPP/6K1 w - - 0 1", goal: { win: 2 }, say: "Your queen can take two black pieces. One of them is a trap. Take the safe one.", ok: "Free bishop, and your queen's safe.", wrong: "That one's protected by a pawn, so you'd lose your queen. Try the other." }
      ], outro: "Ask the two questions every move. It'll save you more games than anything else." },
      { id: "scholars", title: "The four-move checkmate", blurb: "Scholar's Mate, and how to stop it.", steps: [
        { t: "talk", fen: START, say: "There's a famous trap called <b>Scholar's Mate</b>. It catches loads of beginners, so let's see how it works, then how to stop it." },
        { t: "line", fen: START, moves: ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"], say: "You're White. Play the moves I give you.",
          notes: { e4: "Centre pawn, opening lines for the queen and bishop.", Bc4: "The bishop aims at f7.", Qh5: "Now the queen aims at f7 too. Two attackers, and only the king defending it.", "Qxf7#": "Checkmate! The bishop protects the queen, so the king can't take her." } },
        { t: "talk", fen: START, play: ["e4", "e5", "Bc4", "Nc6", "Qh5"], flip: true, arrows: [["h5", "f7"], ["c4", "f7"]], say: "Now you're Black. White's set up the same trap: queen and bishop both aiming at f7." },
        { t: "move", fen: START, play: ["e4", "e5", "Bc4", "Nc6", "Qh5"], flip: true, goal: { nomate: true }, say: "Stop the checkmate.",
          ok: "Mate stopped. <b>g6</b> is the classic answer: it blocks the queen and kicks her away next move.", wrong: "That doesn't stop it: White plays Qxf7, checkmate. Protect f7 or block the queen's path." }
      ], outro: "Now it won't work on you, and you'll recognise it when someone tries." },
      { id: "forks", title: "Forks", blurb: "One move, two threats.", steps: [
        { t: "talk", fen: "r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1", arrows: [["c7", "e8"], ["c7", "a8"]], say: "A <b>fork</b> is one piece attacking two things at once. They can only save one of them." },
        { t: "talk", fen: "r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1", say: "This knight's checking the king and attacking the rook. The king has to move, then the knight takes the rook. Knights are brilliant at forks." },
        { t: "move", fen: "r3k3/8/8/1N6/8/8/8/6K1 w - - 0 1", goal: { san: ["Nc7+"] }, say: "Find the knight move that attacks the king and the rook together.", ok: "Fork! Black has to save the king, and the rook's yours.", wrong: "Close. Look for the square where the knight hits the king and the rook at once." },
        { t: "move", fen: "6k1/8/2n1b3/8/3PP3/8/8/6K1 w - - 0 1", goal: { san: ["d5"] }, say: "Find the pawn move that attacks two pieces at once.", ok: "A pawn fork. They'll lose a 3-point piece to your 1-point pawn.", wrong: "Which pawn could step forward and attack both of them?" }
      ], outro: "Look for forks: one move, two threats." }
    ] },

    { id: "u9", title: "Finishing the job", lessons: [
      { id: "ladder", title: "The ladder mate", blurb: "Checkmate with two rooks.", steps: [
        { t: "talk", fen: "8/8/8/3k4/8/8/7R/R5K1 w - - 0 1", say: "Two rooks can checkmate a lone king on their own, like climbing a ladder. One rook blocks the king off along a rank, the other checks on the next rank up, and they take turns." },
        { t: "talk", fen: "8/8/8/3k4/8/8/7R/R5K1 w - - 0 1", say: "Keep your rooks well away from his king, at the far side of the board, so he can't take them." },
        { t: "play", fen: "8/8/8/3k4/8/8/7R/R5K1 w - - 0 1", goal: "mate", limit: 15, level: 3, say: "Checkmate the king with your two rooks. You've got 15 moves." }
      ], outro: "That's a real checkmate against a king that's trying to escape." },
      { id: "queenmate", title: "Checkmate with a queen", blurb: "King and queen against a lone king.", steps: [
        { t: "talk", fen: "8/8/8/3k4/8/8/8/Q3K3 w - - 0 1", say: "King and queen against a lone king is a win, and it comes up a lot. The plan:<br>1. Use the queen to shrink the king's box. A knight's move away from him is a good spot.<br>2. Push him to the edge.<br>3. Bring your own king up to help.<br>4. Checkmate, with your king protecting the queen." },
        { t: "talk", fen: "8/8/8/3k4/8/8/8/Q3K3 w - - 0 1", say: "The big danger is stalemate. If his king has no moves but isn't in check, it's a draw. Always leave him a square until the final blow." },
        { t: "play", fen: "8/8/8/3k4/8/8/8/Q3K3 w - - 0 1", goal: "mate", limit: 25, level: 3, say: "Checkmate the king. You've got 25 moves." }
      ], outro: "You can win the most common ending in chess." },
      { id: "counting", title: "Counting to checkmate", blurb: "Mate in two, and seeing threats coming.", steps: [
        { t: "talk", fen: "6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1", say: "Good players don't only look for checkmate this move. They count: can I <b>force</b> mate in 2? In 3? Forced means it works whatever the other side does." },
        { t: "talk", fen: "6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1", arrows: [["b1", "b7"]], say: "<b>Mate in 2</b> means: you move, they reply (any reply at all), you checkmate. Here Rb7 shuts the king on the back rank. Whatever Black does next, Ra8 is mate." },
        { t: "mateN", fen: "6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1", n: 2, say: "Your turn. Force mate in 2.", ok: "Mate in 2. You took away his escape first, then struck." },
        { t: "talk", fen: "6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1", say: "It works the other way too: if they can force mate, you want to see it coming. In your games, <b>Mate watch</b> counts for both sides after every move: how close you are to forcing mate, and how close they are." },
        { t: "mateN", fen: "5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1", n: 2, say: "One more. Mate in 2, and it starts with giving up your queen.", ok: "Smothered mate! The rook had to take the queen, and then the king was boxed in by his own pieces." }
      ], outro: "Count to mate, both ways. It's how you start finding wins, and spotting trouble before it lands." },
      { id: "graduation", title: "Ready for a real game", blurb: "What next.", steps: [
        { t: "talk", fen: START, say: "That's everything you need for a full game: how every piece moves, check and checkmate, castling, the odd rules, and a few habits that win games." },
        { t: "talk", fen: START, say: "Head to <b>Play</b> and start against Scooby-Doo, the easiest opponent. Keep the coach helpers on: I'll warn you before you hang a piece and tell you when something's under attack." },
        { t: "talk", fen: START, say: "When Scooby's easy, move up a level. And keep coming back to <b>Practice</b> for puzzles. Good luck." }
      ], outro: "Course complete. Time to play." }
    ] }
  ];

  const ALL = [];
  UNITS.forEach((u, ui) => u.lessons.forEach(l => { l.unit = u; l.n = ALL.length + 1; ALL.push(l); }));

  const api = { UNITS, LESSONS: ALL, EMPTY, START };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Course = api;
})(typeof window !== "undefined" ? window : this);
