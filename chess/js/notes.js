/* Patch notes, newest first. The Android build reads the first entry for the app's version and release notes. */
(function (root) {
  "use strict";
  const PATCH = [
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
