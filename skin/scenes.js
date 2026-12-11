/* CI Game: improvement scenes. Each process square on the CI board has a little 3D diorama in five stages (as it is,
   then one per rung of its ladder), made by tools/ci3d/scenes.py and kept in skin/3d/scenes. The square shows the stage
   it's at; improving it plays a wipe from the old stage to the new; the square's info sheet shows all five. */
(function () {
  "use strict";
  if (typeof G === "undefined" || typeof SQ === "undefined") return;
  const SCN = { "Car Park": "carpark", "Welfare Cabins": "welfare", "Canteen": "canteen", "Deliveries": "deliveries", "Stores": "stores", "Scaffold Yard": "scaffold",
    "Clocking In": "clocking", "Timesheets": "timesheets", "Expenses": "expenses", "Vetting": "vetting", "Inductions": "inductions", "Toolbox Talks": "toolbox",
    "Permits to Work": "permits", "Daily Stand-up": "standup", "The Board Room": "boardroom" };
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
    boardroom: ["Laptops open, papers everywhere, chairs at every angle.", "An agenda on the screen.", "The SQDCP board on the wall.", "A gemba route on the wall and hard hats by the door.", "A clock, a checklist and a tidy table. Same routine every week."]
  };
  const src = (id, s, thumb) => { const k = `scenes/${id}_${s}${thumb ? "_t" : ""}`; return (window.CH3D_DATA && window.CH3D_DATA[k]) || `skin/3d/${k}.webp`; };
  const onCI = () => G.cfg && !(typeof isStory === "function" && isStory()) && (G.cfg.theme || "ci") === "ci";
  const sceneOf = i => onCI() && SQ[i] && SQ[i].type === "Process" ? SCN[SQ[i].name] || null : null;
  const still = typeof RM !== "undefined" ? RM : matchMedia("(prefers-reduced-motion: reduce)").matches;
  const e$ = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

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
    if (!onCI()) { document.querySelectorAll(".tile.has-scn").forEach(el => { el.classList.remove("has-scn"); const x = el.querySelector(".scn"); if (x) x.remove(); }); return; }
    const S = V && V.st ? V : G.S; if (!S || !S.st) return;
    for (let i = 0; i < 40; i++) {
      const id = sceneOf(i); if (!id) continue;
      const el = document.querySelector(`.tile[data-i="${i}"]`); if (!el) continue;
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
