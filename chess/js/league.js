/* Chess Coach: the league and the cup.
   Four divisions of ten, like the football pyramid. You start at the bottom with nine computer players; everyone plays
   everyone twice, once with White and once with Black (home and away). 3 points for a win, 1 for a draw, 0 for a loss.
   Your games are real; the others' are worked out from their ratings. The top two go up, the bottom two go down.
   The cup runs alongside: sixteen players from your division and the ones either side of it, one game a round, a penalty shootout if it's drawn. */
(function (root) {
  "use strict";
  const DIVS = ["Premier League", "Championship", "League One", "League Two"];
  const ME = "me";
  // [id, name, rating, style, what they say before a game]
  const PLAYERS = [
    ["p01", "Pip Harlow", 260, "", "Is it my go? It's my go, isn't it."],
    ["p02", "Dot Ferris", 300, "grabber", "If it's not nailed down, I'm having it."],
    ["p03", "Kev Malone", 330, "attacker", "Check! That's how you say it, isn't it? Check!"],
    ["p04", "Ollie Brandt", 370, "", "My nan taught me. She's better than me."],
    ["p05", "Sunita Rao", 410, "solid", "Castle early, castle often. That's all I know."],
    ["p06", "Gaz Pennington", 440, "grabber", "Pawns are free money."],
    ["p07", "Ffion Lloyd", 470, "attacker", "I'm coming for your king. Politely."],
    ["p08", "Tilly Okafor", 500, "", "I've been doing puzzles on the bus all week."],
    ["p09", "Ray Dunmore", 540, "solid", "Slow and steady. Very slow, actually."],
    ["p10", "Maud Fenwick", 530, "grabber", "Leave something hanging and it's mine, dear."],
    ["p11", "Callum Reid", 565, "attacker", "I don't defend. Defending's for people who are losing."],
    ["p12", "Priya Shah", 595, "solid", "Knights before bishops. Always."],
    ["p13", "Big Dave Ashworth", 625, "grabber", "I play for the snacks at half time."],
    ["p14", "Lena Kowalski", 655, "", "I read a book about openings. Half of it."],
    ["p15", "Marcus Bell", 690, "attacker", "Queen out early. Works every time. Mostly."],
    ["p16", "Hattie Quinn", 720, "solid", "Nobody's getting near my king today."],
    ["p17", "Tomasz Nowak", 750, "", "I just try not to blunder. It's harder than it sounds."],
    ["p18", "Grace Adeyemi", 785, "attacker", "I like a sacrifice. Yours, ideally."],
    ["p19", "Felix Durand", 815, "solid", "The endgame is where I live."],
    ["p20", "Rex Holloway", 800, "attacker", "Leave a piece hanging and I'll take it. Every time."],
    ["p21", "Yasmin Haddad", 830, "solid", "Patience wins more games than flair."],
    ["p22", "Stan Whitlock", 860, "grabber", "Forty years in the club. Still love a free pawn."],
    ["p23", "Mei Lin", 890, "", "I've been studying your games. Just a bit."],
    ["p24", "Ronan Byrne", 920, "attacker", "Kings are meant to be hunted."],
    ["p25", "Isla Mackenzie", 950, "solid", "Pawn structure. That's the secret."],
    ["p26", "Dev Patel", 985, "", "Good luck. Genuinely."],
    ["p27", "Bridget O'Hara", 1015, "attacker", "I'll have you in a mating net by move twenty."],
    ["p28", "Anton Petrov", 1045, "solid", "Every move must have a reason."],
    ["p29", "Kezia Morgan", 1075, "", "I only lose to people who've earned it."],
    ["p30", "Vera Lindqvist", 1090, "solid", "Thinks a few moves ahead. A proper game."],
    ["p31", "Jonah Achebe", 1120, "attacker", "Attack is the best form of defence."],
    ["p32", "Saoirse Kelly", 1150, "", "Top flight now. No easy games up here."],
    ["p33", "Hugo Vance", 1185, "grabber", "Material is material."],
    ["p34", "Amara Nwosu", 1220, "attacker", "Hope your king's comfortable. He won't be for long."],
    ["p35", "Elliot Frost", 1255, "solid", "I don't do blunders."],
    ["p36", "Nadia Karim", 1290, "", "Let's see what you've learned."],
    ["p37", "Sebastian Crane", 1325, "attacker", "I've never lost a game with the white pieces. Well, hardly ever."],
    ["p38", "Ingrid Solberg", 1360, "solid", "Calm. Careful. Crushing."],
    ["p39", "Edwin Marsh", 1400, "solid", "They call me the Professor. Shall we begin?"]
  ];
  const INFO = {};
  PLAYERS.forEach(([id, name, r, style, line], i) => { INFO[id] = { id, name, r, style, line, hue: (i * 47) % 360 }; });

  /* a repeatable random number generator, so a season can be replayed in the tests */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const shuffle = (a, rand) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* everyone plays everyone twice: the round-robin "circle" method, then the same games with colours swapped */
  function fixtures(ids, rand) {
    const arr = shuffle(ids, rand), n = arr.length, first = [];
    for (let r = 0; r < n - 1; r++) {
      const round = [];
      for (let i = 0; i < n / 2; i++) {
        let a = arr[i], b = arr[n - 1 - i];
        if (i === 0 ? r % 2 === 1 : i % 2 === 1) [a, b] = [b, a];
        round.push([a, b]);
      }
      first.push(round);
      arr.splice(1, 0, arr.pop());
    }
    return first.concat(first.map(round => round.map(([a, b]) => [b, a])));
  }

  /* a game between two computer players: white's rating, black's rating -> "w", "d" or "b" */
  function simGame(rw, rb, rand) {
    const E = 1 / (1 + Math.pow(10, (rb - rw - 30) / 400));                    // White's expected score, with a small first-move edge
    const avg = (rw + rb) / 2, base = 0.05 + 0.17 * Math.max(0, Math.min(1, (avg - 200) / 1200));   // stronger players draw more
    const pd = Math.min(0.35, base * 1.7 * (1 - Math.abs(2 * E - 1)));
    const pw = Math.max(0.01, E - pd / 2), x = rand();
    return x < pw ? "w" : x < pw + pd ? "d" : "b";
  }

  function newWorld(seed) {
    seed = seed || (Date.now() % 1e9);
    const lg = { season: 1, seed, divs: [], ratings: {}, fx: [], res: [], md: 0, hist: [], trophies: [] };
    PLAYERS.forEach(([id, , r]) => { lg.ratings[id] = r; });
    lg.divs = [PLAYERS.slice(29, 39), PLAYERS.slice(19, 29), PLAYERS.slice(9, 19), PLAYERS.slice(0, 9)].map(d => d.map(p => p[0]));
    lg.divs[3].push(ME);
    startSeason(lg);
    return lg;
  }
  function startSeason(lg) {
    const rand = rng(lg.seed + lg.season * 7919);
    lg.fx = lg.divs.map(ids => fixtures(ids, rand));
    lg.res = lg.fx.map(rounds => rounds.map(round => round.map(() => null)));
    lg.md = 0;
  }
  const myDiv = lg => lg.divs.findIndex(d => d.includes(ME));
  const rating = (lg, id, myR) => id === ME ? myR : lg.ratings[id];
  /* your game this matchday: { div, i, w, b, color, opp } */
  function myFixture(lg, md) {
    md = md === undefined ? lg.md : md;
    const d = myDiv(lg), round = lg.fx[d][md];
    if (!round) return null;
    const i = round.findIndex(g => g.includes(ME));
    const [w, b] = round[i];
    return { div: d, md, i, w, b, color: w === ME ? "w" : "b", opp: w === ME ? b : w };
  }

  /* the matchday's other games, in every division, once yours is in. result: "w" / "d" / "b" for your game's white */
  function playMatchday(lg, result, myR) {
    const rand = rng(lg.seed + lg.season * 104729 + lg.md * 31);
    const f = myFixture(lg);
    lg.res[f.div][lg.md][f.i] = result;
    lg.fx.forEach((rounds, d) => rounds[lg.md].forEach(([w, b], i) => {
      if (lg.res[d][lg.md][i]) return;
      lg.res[d][lg.md][i] = simGame(rating(lg, w, myR), rating(lg, b, myR), rand);
    }));
    lg.md++;
    return lg.md >= lg.fx[0].length;          // true when the season's over
  }

  /* the league table: points, then wins, then the head-to-head, then rating */
  function table(lg, d, myR) {
    const rows = {};
    lg.divs[d].forEach(id => { rows[id] = { id, p: 0, w: 0, d: 0, l: 0, pts: 0, form: [], vs: {} }; });
    lg.fx[d].forEach((round, md) => round.forEach(([w, b], i) => {
      const r = lg.res[d][md][i];
      if (!r) return;
      const W = rows[w], B = rows[b];
      W.p++; B.p++;
      const add = (row, x, opp) => { row[x]++; const p = x === "w" ? 3 : x === "d" ? 1 : 0; row.pts += p; row.form.push(x); row.vs[opp] = (row.vs[opp] || 0) + p; };
      if (r === "w") { add(W, "w", b); add(B, "l", w); } else if (r === "b") { add(B, "w", w); add(W, "l", b); } else { add(W, "d", b); add(B, "d", w); }
    }));
    return Object.values(rows).sort((a, b) => b.pts - a.pts || b.w - a.w || (b.vs[a.id] || 0) - (a.vs[b.id] || 0) || rating(lg, b.id, myR) - rating(lg, a.id, myR) || (a.id < b.id ? -1 : 1))
      .map((row, k) => Object.assign(row, { pos: k + 1, form: row.form.slice(-5) }));
  }
  const zone = (d, pos) => d === 0 && pos === 1 ? "champ" : d > 0 && pos <= 2 ? "up" : d < DIVS.length - 1 && pos >= 9 ? "down" : "";

  /* end of the season: final positions, two up and two down between each pair of divisions, ratings drift a little */
  function endSeason(lg, myR) {
    const rand = rng(lg.seed + lg.season * 613);
    const tables = lg.divs.map((_, d) => table(lg, d, myR));
    const d = myDiv(lg), mine = tables[d].find(r => r.id === ME);
    const out = d === 0 && mine.pos === 1 ? "champion" : d > 0 && mine.pos <= 2 ? "up" : d < 3 && mine.pos >= 9 ? "down" : "stay";
    const summary = { season: lg.season, div: d, divName: DIVS[d], pos: mine.pos, pts: mine.pts, w: mine.w, d: mine.d, l: mine.l, out, top: tables[d][0].id, tables: tables.map(t => t.map(r => ({ id: r.id, pts: r.pts }))) };
    lg.hist.push({ season: lg.season, div: d, pos: mine.pos, pts: mine.pts, w: mine.w, d: mine.d, l: mine.l, out });
    if (mine.pos === 1) lg.trophies.push({ season: lg.season, kind: "league", div: d });
    // every division's champions get a mention
    summary.champions = tables.map(t => t[0].id);
    const next = lg.divs.map(() => []);
    tables.forEach((t, dv) => t.forEach(r => {
      let to = dv;
      if (dv > 0 && r.pos <= 2) to = dv - 1;
      else if (dv < lg.divs.length - 1 && r.pos >= t.length - 1) to = dv + 1;
      next[to].push(r.id);
      if (r.id !== ME) lg.ratings[r.id] = Math.max(150, Math.min(1600, Math.round(lg.ratings[r.id] + (rand() - 0.5) * 50 + (to < dv ? 12 : to > dv ? -12 : 0))));
    }));
    lg.divs = next;
    lg.season++;
    startSeason(lg);
    return summary;
  }

  /* ---------- the cup ---------- */
  const CUP_ROUNDS = ["First round", "Quarter-final", "Semi-final", "Final"];
  const CUP_AFTER = [3, 7, 11, 15];          // your cup tie comes up after these league matchdays
  function newCup(lg) {
    const rand = rng(lg.seed + lg.season * 2203);
    const d = myDiv(lg), pool = [].concat(...lg.divs.filter((_, k) => Math.abs(k - d) <= 1)).filter(id => id !== ME);   // your division and the ones either side
    const others = shuffle(pool, rand).slice(0, 15);
    const ids = shuffle(others.concat([ME]), rand);
    const ties = []; for (let i = 0; i < 16; i += 2) ties.push([ids[i], ids[i + 1]]);
    return { season: lg.season, round: 0, ties, rounds: [], alive: true, winner: null };
  }
  const cupTie = cup => cup && cup.ties.find(t => t.includes(ME));
  const cupDue = (lg, cup) => !!(cup && cup.alive && !cup.winner && cup.season === lg.season && cup.round < 4 && lg.md >= CUP_AFTER[cup.round]);
  /* a drawn computer tie goes to penalties: the stronger player's a bit more likely to hold their nerve */
  function simTie(a, b, lg, myR, rand) {
    const r = simGame(rating(lg, a, myR), rating(lg, b, myR), rand);
    if (r === "w") return { win: a, how: "game" };
    if (r === "b") return { win: b, how: "game" };
    const ea = 1 / (1 + Math.pow(10, (rating(lg, b, myR) - rating(lg, a, myR)) / 800));
    return { win: rand() < ea ? a : b, how: "pens" };
  }
  /* close the round: your result (if you were in it) and the rest worked out, then the draw for the next round */
  function playCupRound(lg, cup, mine, myR) {
    const rand = rng(lg.seed + lg.season * 977 + cup.round * 53);
    const results = cup.ties.map(([a, b]) => (a === ME || b === ME) && mine ? { a, b, win: mine.win, how: mine.how } : Object.assign({ a, b }, simTie(a, b, lg, myR, rand)));
    cup.rounds.push(results);
    if (cup.alive && !results.some(r => r.win === ME)) cup.alive = false;
    const through = results.map(r => r.win);
    cup.round++;
    if (through.length === 1) { cup.winner = through[0]; cup.ties = []; if (cup.winner === ME) lg.trophies.push({ season: cup.season, kind: "cup" }); return; }
    const drawn = shuffle(through, rand);
    cup.ties = []; for (let i = 0; i < drawn.length; i += 2) cup.ties.push([drawn[i], drawn[i + 1]]);
  }
  /* once you're out, the rest of the cup still happens as the league goes on */
  function cupCatchUp(lg, cup, myR) {
    while (cup && !cup.alive && !cup.winner && cup.season === lg.season && cup.round < 4 && lg.md >= CUP_AFTER[cup.round]) playCupRound(lg, cup, null, myR);
  }
  /* how likely a computer player is to score a penalty (a mate-in-one puzzle) */
  const penSkill = r => Math.max(0.35, Math.min(0.9, 0.35 + (r - 200) / 1600));

  const api = { DIVS, ME, PLAYERS, INFO, CUP_ROUNDS, CUP_AFTER, rng, shuffle, fixtures, simGame, newWorld, startSeason, myDiv, myFixture, playMatchday, table, zone, endSeason, rating,
    newCup, cupTie, cupDue, playCupRound, cupCatchUp, penSkill };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.League = api;
})(typeof window !== "undefined" ? window : this);
