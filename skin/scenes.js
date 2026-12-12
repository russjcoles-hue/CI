/* CI Game: improvement scenes. Each process square on every board has a little 3D diorama in five stages (as it is,
   then one per rung of its ladder), made by tools/ci3d/scenes.py (CI), hs_scenes.py (HSEQ) and sl_scenes.py (Senior
   Leadership) and kept in skin/3d/scenes. The square shows the stage
   it's at; improving it plays a wipe from the old stage to the new; the square's info sheet shows all five. */
(function () {
  "use strict";
  if (typeof G === "undefined" || typeof SQ === "undefined") return;
  const SCN = {
    ci: { "Car Park": "carpark", "Welfare Cabins": "welfare", "Canteen": "canteen", "Deliveries": "deliveries", "Stores": "stores", "Scaffold Yard": "scaffold",
      "Clocking In": "clocking", "Timesheets": "timesheets", "Expenses": "expenses", "Vetting": "vetting", "Inductions": "inductions", "Toolbox Talks": "toolbox",
      "Permits to Work": "permits", "Daily Stand-up": "standup", "The Board Room": "boardroom" },
    hs: { "Signing In": "hs_signin", "Site Induction": "hs_induction", "Competency Cards": "hs_cards", "Risk Assessment": "hs_riskassess", "Method Statement": "hs_method",
      "Permit to Work": "hs_ptw", "Inspection & Test Plan": "hs_itp", "Non-Conformance Reports": "hs_ncr", "Waste Segregation": "hs_wasteseg", "Energy & Carbon": "hs_energy",
      "Lifting Operations": "hs_lifting", "Working at Height": "hs_height", "Hot Work": "hs_hotwork", "Daily Briefing": "hs_briefing", "Stop Work Authority": "hs_stopwork" },
    lead: { "Purpose": "sl_purpose", "Strategy": "sl_strategy", "Culture": "sl_culture", "Business Cases": "sl_cases", "Investment Choices": "sl_invest",
      "Benefits Realisation": "sl_benefits", "Succession": "sl_succession", "Talent": "sl_talent", "Difficult Conversations": "sl_talks", "Employee Voice": "sl_voice",
      "Delegated Authority": "sl_delegation", "Risk & Assurance": "sl_assurance", "Board Reporting": "sl_reporting", "Leading Change": "sl_change", "Leading by Example": "sl_example" }
  };
  /* what changed at each stage, in the square's own words */
  const LINES = {
    carpark: ["Cars abandoned at any angle, a skip of junk, cones knocked over.", "Everything that doesn't belong gets a red tag: the dead trolley, the broken pallets, the skip.", "Junk gone, bays painted, cars in straight rows.", "Numbered bays, a green walkway and signs. Anyone can see where to go.", "Wheel stops, bollards, a barrier and a speed bump. Now it's hard to park badly."],
    welfare: ["Boots everywhere, coats on the floor, a broken chair and a bin that's overflowing.", "Red tags on the broken chair, the dead heater and the boots nobody's claimed.", "Boots racked, coats hung, lockers shut, table clear.", "Named lockers, a taped-out boot zone and a noticeboard.", "A space for every pair, keypad lockers and a lidded bin. Tidy is the easy option."],
    canteen: ["Tables at every angle, chairs knocked over, trays left out and a queue going everywhere.", "Red tags on the broken chair, the wobbly table and the old microwave.", "Tables in rows, chairs tucked in, a tidy queue.", "Queue arrows on the floor, a menu board and a seating zone.", "Queue rails, a tray rack and colour-coded bins. The layout does the work."],
    deliveries: ["Pallets dumped wherever, boxes falling over, the lorry parked skew.", "Red tags on the damaged pallets and the boxes nobody's booked in.", "Pallets in neat rows, lorry straight on the dock.", "Goods-in and quarantine bays painted, a numbered dock and a green walkway.", "Dock bumpers, wheel chocks, a traffic light and barriers. Safe by design."],
    stores: ["Boxes jammed on shelves, stock on the floor, a ladder leaning on the rack.", "Red tags on the old stock nobody's used in a year.", "Like with like, aligned, floor clear.", "Colour-coded bins, location labels and a marked trolley bay.", "Two-bin kanban with reorder cards and a scanner. It can't run out."],
    scaffold: ["Tubes in a heap, boards everywhere, fittings in a pile.", "Red tags on the bent tubes and split boards.", "Tubes racked by length, boards stacked, fittings binned.", "Colour-coded tube ends, length signs on every rack and marked walkways.", "End stops so tubes only fit the right rack, inspection tags and a barrier."],
    clocking: ["Paper slips everywhere and a clock-in machine nobody trusts.", "The clocking process mapped on the wall, so everyone sees the steps.", "One agreed way to clock in, written down.", "A one-page guide by the machine.", "A card reader that does it for you. The slips are gone."],
    timesheets: ["Piles of paper timesheets, sticky notes everywhere.", "The timesheet process mapped, start to finish.", "An SOP for filling them in and signing them off.", "A one-page guide anyone can follow.", "Hours go straight in on a screen. No paper, no chasing."],
    expenses: ["A shoebox of receipts and a lot of guesswork.", "The expenses process mapped on the wall.", "An SOP: what you can claim and how.", "A quick guide on the desk.", "Snap the receipt on your phone and it's claimed."],
    vetting: ["Passports, ID badges and forms in piles.", "The vetting steps mapped out, start to finish.", "An SOP so every starter goes through the same checks.", "A one-page guide for the people doing the checks.", "Checks on screen, with a green tick when they're done."],
    inductions: ["Chairs everywhere, a blank screen and the same slides as ever.", "The induction mapped out, step by step.", "A standard induction, the same for everyone.", "A guide for whoever's presenting.", "A self-serve induction on a screen at the door."],
    toolbox: ["A toolbox, a scrappy sign-in sheet and half the crew on their phones.", "The talk mapped out: who, when, what's covered.", "A standard format for every talk.", "A one-page guide for whoever's running it.", "Sign in on a screen. It's recorded and nobody's missed."],
    permits: ["Permits pinned up anyhow, some on the floor.", "The permit process mapped on the wall.", "An SOP for raising and closing a permit.", "Colour-coded permits: anyone can see what's live.", "Live permits on a screen. Nothing gets lost."],
    standup: ["People drifting about, on their phones, coffee cups on the floor.", "An agenda on a flipchart, so it starts on time and stays on track.", "An SQDCP board: safety, quality, delivery, cost and people on one board.", "Hard hats on and a marked route to the work: leaders go and see.", "A clock, a checklist and standard work for every leader."],
    boardroom: ["Laptops open, papers everywhere, chairs at every angle.", "An agenda on the screen.", "The SQDCP board on the wall.", "A gemba route on the wall and hard hats by the door.", "A clock, a checklist and a tidy table. Same routine every week."],
    hs_signin: ["People wander in through gaps in the fence. Nobody knows who's on site.", "After a scare: a barrier over the gap, a sign and a sign-in book on a table.", "Turnstiles at the gate and a headcount board on the cabin.", "A green walkway to the cabin, a PPE check, and someone to greet new arrivals.", "Card-reader turnstiles, a live headcount, and everyone walks in on the walkway."],
    hs_induction: ["Chairs everywhere, a blank screen, half the room on their phones.", "A hazard poster and a warning slide, after something went wrong.", "Rows of chairs, proper slides, a sign-off sheet and quiz scores on the wall.", "Everyone round a model of the site, pointing out where the hazards are.", "The induction ends with hard hats on and a walk round the real site."],
    hs_cards: ["Cards in a heap, half of them out of date. Nobody's checking.", "A printed list on the wall and a box for the expired ones.", "A training matrix on the wall: green, amber and red.", "A card reader on the desk. Most of the matrix is green.", "All green, a kiosk at the door, and a reminder before anything expires."],
    hs_riskassess: ["Photocopied risk assessments nobody reads, and a trailing cable on the floor.", "Tape round the hazard and a binder of assessments, after an incident.", "A risk matrix on the wall, every risk scored.", "The team writes the assessment together, at the job, and fixes the cable.", "Hazards designed out, most risks in the green, and the screen shows it."],
    hs_method: ["A method statement the size of a doorstop. Nobody's opened it.", "A one-page method on the wall.", "The crew briefed and signed onto it before they start.", "The steps on a board in pictures, one to four, next to the job.", "The steps on a screen at the machine, and the crew follow them."],
    hs_ptw: ["Permits all over the floor, and an isolator with no lock on it.", "A board with the permits pinned up anyhow.", "A colour-coded rack: anyone can see which permits are live.", "A lock-out station. The isolator's locked off and tagged.", "Live permits on a screen, the isolation locked, nothing lost."],
    hs_itp: ["Faulty parts mixed in with the good ones. Nobody's checking.", "A reject bin for the bad ones, after a complaint.", "An inspection checklist, and hold-point tags on every part.", "An inspector and a witness at the bench, with the right gauge.", "Every part tagged green on the rack, and the records on screen."],
    hs_ncr: ["Non-conformance forms in heaps and crumpled on the floor.", "An NCR log. At least they're written down now.", "A chart on the wall, and the NCRs are going up.", "A fishbone on the wall: the team digs into the causes, and the chart turns.", "The chart's down to almost nothing, and it stays there."],
    hs_wasteseg: ["One overflowing skip and rubbish all over the yard.", "A sign and a tidy-up, after a complaint.", "Separate skips for wood, metal and general waste.", "Labelled bays, a walkway, and bins for the small stuff.", "A baler, 92% recycled, and nothing on the ground."],
    hs_energy: ["A smoking generator, lights on all day and the door wide open.", "A meter on the wall and a notice to switch things off.", "A smaller generator on a timer, and LED lights.", "Solar panels on the roof, and a chart of energy use going down.", "Solar, a battery and an EV charger. The generator's gone."],
    hs_lifting: ["The load swings over people walking underneath.", "Tape and stakes round the lift, after a near miss.", "A lift plan on a board and a banksman guiding it.", "A marked exclusion zone, tag lines, and everyone clear.", "A fenced zone with a green beacon: nobody goes near till it's down."],
    hs_height: ["A ladder balanced on boxes, and nobody footing it.", "A warning sign, a proper ladder, and someone footing it.", "A scaffold tower with guardrails.", "A scissor lift, a harness, and a marked zone underneath.", "The job's built at ground level. Nobody works at height at all."],
    hs_hotwork: ["Welding next to cardboard boxes and loose gas bottles.", "An extinguisher by the bench, after a scare.", "Welding screens, bottles chained up, and a hot work permit.", "A fire watch, with the area cleared and marked out.", "A proper welding bay with extraction and screens."],
    hs_briefing: ["The crew drifting about on their phones, half without hats.", "A supervisor reads out a list while people look at their phones.", "A safety cross and the day's hazards on a board.", "The crew in a circle, everyone speaking, then a marked route to the job.", "An operative leads the briefing, and there's a thank-you board for good catches."],
    hs_stopwork: ["People working under a hanging load while others watch.", "A STOP sign on a post. Nobody's sure they're allowed to use it.", "Someone holds up a stop card and the supervisor comes over.", "Stop-card stations, the area marked out, and a thank-you board.", "The team sorts it together with a barrier up. Stopping is normal."],
    sl_purpose: ["Arrows pointing every which way, and people heading off in their own directions.", "The purpose is written down and framed on the wall.", "The team gathers round it and adds their own notes. It's theirs now.", "Desks face the same way, and an arrow on the floor points to it.", "The purpose is everywhere, and the team lives it without being told."],
    sl_strategy: ["Posters, stickies and binders everywhere, and no single plan.", "One page on the wall: where we play, how we win, what we stop.", "The team round the map, arguing about the route.", "A roadmap on the wall, and the stop list crossed off.", "Milestones ticked off, and the team plans the next leg together."],
    sl_culture: ["A partition down the middle: us on one side, them on the other.", "The values written up on the wall.", "The partition's gone, and thank-you notes go up.", "Bigger values, a wall full of thank-yous, and everyone mixing.", "Bunting and a cake. People back each other, and it shows."],
    sl_cases: ["One option on the table, and someone on their phone.", "Options A, B and C on the table, plus doing nothing.", "The team weighs up every option together.", "The trade-offs weighed out in the open.", "Good cases get approved first time, and it's on the screen."],
    sl_invest: ["Money spread about the floor with no plan.", "A long list of asks on the wall, and less money lying about.", "The team round the scales, arguing the trade-off.", "The scales balance, and the priorities are ranked.", "Investment goes where it does most, and everyone can see why."],
    sl_benefits: ["A finished project, boxed up and forgotten.", "A benefits chart on the wall, mostly empty.", "Someone owns each benefit, and the first money comes back.", "The chart climbs and the money bag fills.", "The benefits landed: a full bag and a trophy cabinet."],
    sl_succession: ["An empty top chair, and nobody ready to sit in it.", "A 'who's next?' board, with gaps in red.", "Two people being developed for the role.", "A line of named successors, ready.", "The leader's handing over, and the bench is deep."],
    sl_talent: ["Bare twigs in the pots, and someone packing a box to leave.", "Small shoots, and a growth plan on the wall.", "People coaching each other in pairs.", "Plants growing, and more coaching pairs.", "Steps up for whoever's ready to climb them."],
    sl_talks: ["Two empty chairs far apart, and two people avoiding each other.", "The chairs a bit closer, and the SBI model on the wall.", "The conversation's happening: closer, with a brew.", "Notes agreed, and a time to follow up.", "Honest conversations are normal, and others are having them too."],
    sl_voice: ["A closed door and a queue of people who'd like a word.", "The suggestion box unlocked, and a session in the diary.", "A 'you said' wall covered in ideas.", "'You said, we did': ideas acted on, and a soapbox for anyone.", "A town hall where anyone can stand up and speak."],
    sl_delegation: ["A mountain on the boss's desk and a queue waiting for decisions.", "A 'who decides' board, and one desk taking some of the load.", "Decisions shared across two desks.", "Three teams deciding for themselves. The boss's tray is nearly empty.", "The desk's clear and the boss is out coaching. Everyone decides what's theirs to decide."],
    sl_assurance: ["A board saying 'all green', and cracks in the floor.", "A risk map, mostly red, and the scales tipped.", "Someone actually checks, with a clipboard.", "Three lines of defence on the wall, and the scales level.", "The risks are green because someone checked, and the shield glows."],
    sl_reporting: ["Board packs a foot thick, and nobody's read them.", "One page each.", "One page with red, amber and green, and a chart on the wall.", "A live dashboard on the wall.", "Everything green, and bad news would show up straight away."],
    sl_change: ["Pushing a boulder uphill while everyone else watches.", "The boulder's broken up, a path's laid out, and the plan's on the wall.", "The first people walking it, past the first milestone.", "Half the team on the path, and the door ahead is glass.", "Everyone on the path, every milestone passed, the door open."],
    sl_example: ["The leader behind glass, on their phone, while the team gets on with it.", "Our rules on the wall, and the leader still in the office.", "The leader's out on the floor with a couple of people.", "The leader works alongside the team, and they follow suit.", "The corner office is a meeting room now, and the leader sits with the team."]
  };
  const src = (id, s, thumb) => { const k = `scenes/${id}_${s}${thumb ? "_t" : ""}`; return (window.CH3D_DATA && window.CH3D_DATA[k]) || `skin/3d/${k}.webp`; };
  const board = () => G.cfg && !(typeof isStory === "function" && isStory()) ? SCN[G.cfg.theme || "ci"] || null : null;
  const sceneOf = i => { const b = board(), id = b && SQ[i] && SQ[i].type === "Process" ? b[SQ[i].name] || null : null; return id && LINES[id] ? id : null; };
  const still = typeof RM !== "undefined" ? RM : matchMedia("(prefers-reduced-motion: reduce)").matches;
  const e$ = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  window.SCENE_THUMB = (i, lv) => { const id = sceneOf(i); return id ? src(id, Math.max(0, Math.min(4, lv)), true) : null; };
  window.SCENE_LINE = (i, lv) => { const id = sceneOf(i); return id ? LINES[id][Math.max(0, Math.min(4, lv))] : ""; };

  /* the effect's picture: the old stage, then the new one wiped across it */
  let uid = 0;
  window.SCENE_ART = function (i, from, to) {
    const id = sceneOf(i); if (!id) return null;
    from = Math.max(0, Math.min(4, from)); to = Math.max(0, Math.min(4, to));
    const c = "scw" + (++uid), b = ".55s", d = "1.2s";
    const lab = (x, t, fill) => `<g><rect x="${x}" y="18" width="${t.length * 11 + 26}" height="32" rx="16" fill="${fill}"/><text x="${x + 13}" y="40" font-family="system-ui, sans-serif" font-weight="800" font-size="17" fill="#141B3A">${t}</text></g>`;
    if (still) return `<svg viewBox="0 0 640 480" class="scn-fx"><image href="${src(id, to)}" width="640" height="480"/>${lab(18, "AFTER", "#B4F03C")}</svg>`;
    return `<svg viewBox="0 0 640 480" class="scn-fx"><defs><clipPath id="${c}"><rect x="0" y="0" width="0" height="480"><animate attributeName="width" from="0" to="640" begin="${b}" dur="${d}" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .2 1"/></rect></clipPath></defs>
      <image href="${src(id, from)}" width="640" height="480"/>
      <image href="${src(id, to)}" width="640" height="480" clip-path="url(#${c})"/>
      <rect x="-5" y="0" width="10" height="480" rx="5" fill="#B4F03C"><animate attributeName="x" from="-5" to="635" begin="${b}" dur="${d}" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .2 1"/><animate attributeName="opacity" values="1;1;0" keyTimes="0;.85;1" begin="${b}" dur="1.5s" fill="freeze"/></rect>
      <g opacity="1">${lab(18, "BEFORE", "#EEF1FA")}<animate attributeName="opacity" to="0" begin="1.1s" dur=".3s" fill="freeze"/></g>
      <g opacity="0">${lab(18, "AFTER", "#B4F03C")}<animate attributeName="opacity" to="1" begin="1.6s" dur=".3s" fill="freeze"/></g></svg>`;
  };

  /* the info sheet: all five stages, the current one lit */
  window.SCENE_STRIP = function (i, lv) {
    const id = sceneOf(i); if (!id) return "";
    const sq = SQ[i], L = C.ladders.find(l => l.name === sq.ladder), names = ["As it is"].concat(L ? L.rungs : ["1", "2", "3", "4"]);
    return `<div class="scn-strip"><h3>What it looks like at each rung</h3><div class="scn-row">${names.map((n, k) => `<figure class="${k === lv ? "cur" : ""} ${k < lv ? "done" : ""}"><img src="${src(id, k, true)}" alt="${e$(sq.name)}: ${e$(n)}" loading="lazy"><figcaption>${e$(n)}</figcaption></figure>`).join("")}</div>
      <p class="scn-line">${e$(LINES[id][lv])}</p></div>`;
  };

  /* the squares: each shows its scene at the stage it's at */
  function paint(V) {
    if (!board()) { document.querySelectorAll(".tile.has-scn").forEach(el => { el.classList.remove("has-scn"); const x = el.querySelector(".scn"); if (x) x.remove(); }); return; }
    const S = V && V.st ? V : G.S; if (!S || !S.st) return;
    for (let i = 0; i < 40; i++) {
      const id = sceneOf(i), el = document.querySelector(`.tile[data-i="${i}"]`); if (!el) continue;
      if (!id) { if (el.classList.contains("has-scn")) { el.classList.remove("has-scn"); const x = el.querySelector(".scn"); if (x) x.remove(); } continue; }
      const owner = Math.floor(S.st[i] / 10), lv = owner ? S.st[i] % 10 : 0;
      let im = el.querySelector(".scn img");
      if (!im) { const body = el.querySelector(".body"); if (!body) continue; body.insertAdjacentHTML("afterbegin", `<span class="scn" aria-hidden="true"><img alt="" decoding="async"></span>`); im = body.querySelector(".scn img"); el.classList.add("has-scn"); }
      const want = src(id, lv, true);
      if (im.getAttribute("src") !== want) {
        const was = im.dataset.lv != null ? +im.dataset.lv : null;
        im.setAttribute("src", want); im.dataset.lv = lv;
        if (was != null && lv > was && !still) { el.classList.remove("scn-up"); void el.offsetWidth; el.classList.add("scn-up"); }
      }
    }
  }
  const orig = window.renderBoard;
  if (typeof orig === "function") window.renderBoard = function (V) { const r = orig.apply(this, arguments); try { paint(V); } catch (e) {} return r; };
  const origBuild = window.buildBoard;
  if (typeof origBuild === "function") window.buildBoard = function () { const r = origBuild.apply(this, arguments); try { paint(); } catch (e) {} return r; };
  try { if (G.cfg && document.querySelector(".tile")) paint(); } catch (e) {}
  window.SCENES_PAINT = paint;
})();
