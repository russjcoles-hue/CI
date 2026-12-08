/* Patch notes, newest first. The Android build reads the first entry for the app's version and release notes. */
(function (root) {
  "use strict";
  const PATCH = [
    { v: "0.2", date: "8 December 2026", title: "Mate watch, game reviews and your profile",
      sum: "Games now come with Mate watch, which counts how close each side is to a forced checkmate. Every finished game gets a review with a graph, and the new You tab builds a profile from your games: a rating, your strengths and weak spots, what to work on, and goals you can set.",
      major: ["New: Mate watch. On your turn it counts how many moves you'd need to force checkmate, and how close they are to mating you, up to 3 moves deep. Tap Show for the first move, then the whole line. It also tells you when their move changes things.",
        "New: game reviews. Every game you finish is graded move by move, with a graph of who was ahead, your accuracy, blunders and mistakes marked, and a better move shown for each slip.",
        "New: the You tab. A rating on this app's own scale with a rank from Pawn to King, a rating graph, six skill scores, suggestions for what to work on with links to lessons and practice, and goals you can pick and track."],
      minor: ["New: Checkmate in two, a practice set of 12 puzzles where the computer defends as well as it can.", "New lesson: Counting to checkmate, in unit 9.",
        "New: the end-of-game sheet has a Review the game button, and resigning takes you straight to the review."],
      small: ["New: a Mate watch switch in Play's coach helpers (on by default).", "Change: the computer and the reviews think faster.", "Note: games from before this version weren't saved, so your profile starts from your next game."] },
    { v: "0.1", date: "6 December 2026", title: "First version",
      sum: "Chess Coach is here: a course that takes you from never having played to playing a full game, with practice puzzles and a computer to play against.",
      major: ["New: a 31-lesson course in 9 units, from naming the squares to checkmating with a queen.", "New: play the computer at four levels, from Pip (just learning) to Vera (a proper game).",
        "New: coach helpers in your games. I'll show where pieces can go, warn you before you hang a piece, and point out threats."],
      minor: ["New: Practice, with 16 checkmate-in-one puzzles, 7 win-material puzzles and a timed find-the-square game.", "New: a pieces guide and the rules on one page.",
        "New: star drills that score you on the fewest moves, and plain-English explanations when a move isn't allowed."],
      small: ["New: three board styles, sound on or off, and square labels on or off.", "New: your progress and any game in progress are saved on this phone."] }
  ];
  const api = { PATCH };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Notes = api;
})(typeof window !== "undefined" ? window : this);
