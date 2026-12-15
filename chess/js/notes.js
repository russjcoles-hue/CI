/* Patch notes, newest first. The Android build reads the first entry for the app's version and release notes. */
(function (root) {
  "use strict";
  const PATCH = [
    { v: "0.4", date: "15 December 2026", title: "Famous faces, two more cups and a livelier board",
      sum: "The league is now full of characters you'll know, from Scooby-Doo at the bottom to Sherlock Holmes at the top. There are two more cups to win, and the board does a lot more: their last move in blue, the checkmated king in red, a burst when something's taken, and bars for the pieces you've each won.",
      major: ["Change: every league player is now a character from cartoons, films or telly, rated by how they'd really do against each other. Scooby-Doo, Homer Simpson and Michael Scott are down in League Two; Batman, Mr Spock and Sherlock Holmes are in the Premier League. Your season carries on as it was: same table, same results, new names.",
        "New: two more cups. The Division Shield is eight players from your own division. The Giant-Killers Cup is you and seven drawn from all four divisions, so you could meet anyone. Both go to penalties if drawn, and both go in your trophy cabinet.",
        "New: the computer's last move is marked in blue with an outline, and the piece it moved glows for a moment, so you can always see what just happened. Your own last move stays gold.",
        "New: at checkmate, the beaten king turns red on a red square."],
      minor: ["New: taking a piece sets off a burst of sparks and the piece spins away. When it's yours, the coins it's worth pop up. Taking a rook or a queen shakes the board.",
        "New: Check! and Checkmate! flash up across the board.",
        "Change: the pieces each side has taken now sit in a bar. Black pieces sit on a white bar and white pieces on a black bar, so they're easy to see whichever colour you are.",
        "New: a gold marker shows whose turn it is."],
      small: ["Change: the four friendly levels are now Scooby-Doo, Shrek, James Bond and Mr Spock.", "Note: with motion turned down in your phone's settings, the bursts and banners are switched off.",
        "Note: if you're part-way through a season, the two new cups start straight away, so you may get a couple of cup ties in a row."] },
    { v: "0.3", date: "13 December 2026", title: "The league, the cup, coins and the shop",
      sum: "A proper reason to keep playing: a four-division league with promotion and relegation, a knockout cup with penalty shootouts, coins for every game, a shop to spend them in, awards, a daily challenge, and your own mistakes coming back as puzzles.",
      major: ["New: the league. Four divisions of ten, from League Two up to the Premier League, with 39 computer players who each have a name, a rating and a style (attackers, grabbers, solid types). Everyone plays everyone twice, once with White (home) and once with Black (away). 3 points for a win, 1 for a draw. The top two go up and the bottom two go down. The other results are worked out from the players' ratings, so the table moves every matchday.",
        "New: the cup. Sixteen players from your division and the ones either side, one game a round. A draw goes to penalties: five checkmate-in-one puzzles each, then sudden death.",
        "New: coins. Every piece you take is worth its value (pawn 1, knight or bishop 3, rook 5, queen 9), plus 50 for a win, 30 for a draw and 10 for a loss. Awards, the daily challenge, cup ties and end-of-season prize money pay out on top.",
        "New: the shop. Eight new board styles, six piece sets (including 8-bit pixel pieces and neon), win effects (confetti, king topple, coin shower, fireworks), and your club: its name, colours, crest shape, pattern and badge, shown in the league table and in your games.",
        "New: your mistakes as puzzles. When a review finds a move that cost you, the position comes back in Practice. Find a better move three times, spread over a few days, and it's fixed."],
      minor: ["New: 34 awards, each worth coins, from your first checkmate to winning the cup.", "New: a daily challenge on the Learn page, with a streak. Every 7th day in a row pays 100 more.",
        "New: the League tab. The pieces guide and rules have moved to the bottom of the Learn page.",
        "Change: league and cup games have no takebacks, so the results count. The blunder warning and hints still work if you've got them switched on.",
        "Change: the You tab shows your coins, awards, streak, club and trophy cabinet."],
      small: ["Change: the computer can now play at any rating, not just the four levels, and the league players each have a style.", "Note: resigning before move 10 earns the coins for your captures only."] },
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
