/* The CI Game: presenting a game to a room.
   "Present a game" on the main menu opens the presenter's window straight away (it talks you through setup, every turn
   and the debrief in plain words), then the usual setup. Before the first roll there's a warm-up quiz: pick a belt for
   how hard it is, every team answers 5 questions, and at the end they answer 5 more (the same ones with the answers held
   back till then, or new ones). The before-and-after goes on screen, in the results and in the export.
   The questions come from a bank, graded by belt, that the presenter can add to (Menu › Question bank). */
(function () {
  "use strict";
  if (typeof G === "undefined" || typeof openOv !== "function") return;
  const PRES = window.PRES = { on: false, stage: "", run: null };
  const e$ = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const N = 5, ABCD = "ABCD";

  /* ---------- the bank ---------- */
  const BELTS = [
    ["white", "White Belt", "#F4F4F4", "The basics, in real situations: waste, 5S, PDCA, going to see."],
    ["yellow", "Yellow Belt", "#F2C94C", "Spotting the problem behind the problem, and measuring before you change."],
    ["green", "Green Belt", "#2D9C6B", "Root causes, data, pilots and making change stick."],
    ["black", "Black Belt", "#1E1E24", "Leading change: people pushing back, culture and the tough calls."]];
  const beltOf = id => BELTS.find(b => b[0] === id) || BELTS[1];
  const Q = (id, belt, q, a, w, why) => ({ id, belt, q, a, w, why });
  const BANK = [
    Q("w1", "white", "A team spends 20 minutes every morning hunting for the right drill bits. Which waste is that?", "Motion", ["Overproduction", "Defects", "Over-processing"], "People searching and moving more than the job needs is motion. A shadow board or a kitted set of bits would sort it."),
    Q("w2", "white", "The stores reorder 500 pairs of gloves \"to be safe\" when 50 get used a month. What's the main waste?", "Inventory", ["Transport", "Unused skills", "Waiting"], "Stock on a shelf ties up cash and space, and it hides problems. Order to what you actually use."),
    Q("w3", "white", "You're starting 5S in a messy welfare cabin. What comes first?", "Sort: clear out what isn't needed", ["Shine: give it a deep clean", "Standardise: write the rules", "Set in order: label everything"], "Sort first. There's no point cleaning or labelling things you're about to get rid of."),
    Q("w4", "white", "A manager makes a change and moves straight on to the next one without looking at whether it worked. Which part of PDCA got skipped?", "Check", ["Plan", "Do", "Act"], "Check is where you compare what happened with what you expected. Skip it and you never find out if the change helped."),
    Q("w5", "white", "What's the point of a gemba walk?", "To see the work where it happens and ask the people doing it", ["To check people are working hard", "To walk the site with the safety team", "To hand out the monthly figures"], "Gemba means the real place. You learn by watching and asking questions, not by policing people."),
    Q("w6", "white", "A form asks for your address three times on three different pages. Which waste?", "Over-processing", ["Defects", "Transport", "Inventory"], "Doing more work than the customer needs is over-processing."),
    Q("w7", "white", "Two experienced fitters spend most of their week taking minutes in meetings. Which waste is that?", "Unused skills", ["Waiting", "Motion", "Overproduction"], "Not using people's skills and know-how is the eighth waste: the S in TIMWOODS."),
    Q("w8", "white", "A report gets printed and sent round every Monday. Nobody reads it. Which waste?", "Overproduction", ["Inventory", "Defects", "Waiting"], "Making something nobody needs, or before it's needed, is overproduction."),
    Q("w9", "white", "Which of these is a visual control?", "Floor tape showing where the pallet truck lives", ["An email reminding people to put the pallet truck back", "A policy on the intranet", "A meeting about pallet trucks"], "Visual controls show normal and not normal at a glance, right where the work is."),
    Q("w10", "white", "What does kaizen mean?", "Small improvements, all the time, by everyone", ["One big restructure", "A Japanese word for audit", "Cutting costs by cutting people"], "Kaizen is continuous improvement: lots of small changes, made by the people who do the work."),
    Q("w11", "white", "A new starter gets their timesheet wrong every week. What's the best first step?", "Check the instructions are clear and easy to follow", ["Give them a written warning", "Fill it in for them", "Tell them to ask a colleague"], "Most mistakes come from the process, not the person. Fix the instructions first."),
    Q("w12", "white", "Error-proofing (poka-yoke) means...", "Setting it up so the mistake can't happen, or gets caught straight away", ["Telling people to be more careful", "Adding another sign-off", "Checking everything at the end"], "Being careful isn't a control. Design the mistake out, or make it obvious the moment it happens."),
    Q("w13", "white", "Materials get driven between two buildings three times before they're used. Which waste?", "Transport", ["Motion", "Waiting", "Overproduction"], "Moving materials or information more than needed is transport. Motion is people moving."),
    Q("w14", "white", "What's a standard operating procedure (SOP) mainly for?", "Doing the job the current best way, every time, whoever does it", ["Proving to auditors there's paperwork", "Stopping people suggesting changes", "Training managers"], "And when someone finds a better way, you change the standard."),
    Q("w15", "white", "Which of these is a defect?", "A permit issued with the wrong isolation point", ["A permit that waits two days for approval", "A permit printed in colour", "A permit kept in a drawer"], "A defect is an error that needs rework or causes harm. Waiting is a different waste."),
    Q("w16", "white", "In PDCA, what happens in Act?", "Make the change standard if it worked, or adjust and go round again", ["Start doing the change", "Tell everyone about the project", "Write the plan"], "Act is where you lock in what worked, or learn from what didn't and plan the next try."),

    Q("y1", "yellow", "Deliveries keep turning up at the wrong gate. Someone says \"let's put up a bigger sign\". What should you do first?", "Find out why they go to the wrong gate", ["Put up the bigger sign", "Fine the haulier", "Put someone on the gate"], "Understand the cause before you pick the fix. It might be the postcode drivers are given, not the sign."),
    Q("y2", "yellow", "A 5S area looked great after the event. Three weeks later it's a mess again. What was most likely missing?", "A routine and an owner to keep it up", ["A deeper clean on day one", "More red tags", "Better labels"], "Sustain is the hardest S. Without a routine, an owner and checks, it slides back."),
    Q("y3", "yellow", "You ask why timesheets are late. The answer: \"People forget.\" What next?", "Ask why they forget", ["Send a reminder email", "Stop: that's the root cause", "Make it a disciplinary matter"], "\"People forget\" is a symptom. Keep asking until you reach something in the process you can change."),
    Q("y4", "yellow", "You want the team to lay out every possible cause of a problem. Which tool?", "A fishbone (Ishikawa) diagram", ["A Pareto chart", "A Gantt chart", "A RACI matrix"], "A fishbone groups the possible causes so you can test them. A Pareto chart is for deciding which to tackle first."),
    Q("y5", "yellow", "Most of the complaints come from a few causes. Which chart shows that best?", "A Pareto chart", ["A run chart", "A fishbone diagram", "A spaghetti diagram"], "A Pareto chart ranks causes biggest first, so you can see the vital few."),
    Q("y6", "yellow", "Before you change the canteen layout, what should you have?", "A measure of how it works now, like queue times", ["Sign-off from everyone who uses it", "A new menu", "A budget for new furniture"], "Without a baseline you can't show the change made it better."),
    Q("y7", "yellow", "A process map of clocking in shows 14 steps and 4 sign-offs. Where do you start?", "Take out the steps that add nothing for the person getting paid", ["Automate the slowest steps", "Find who's slowest at their step", "Add a fifth sign-off to catch errors"], "Strip out the waste first. Automating a bad process just gets you a faster bad process."),
    Q("y8", "yellow", "You want to know how long permits really take. What's best?", "Time real permits from request to issue", ["Ask the permit office", "Use the target in the procedure", "Use last year's survey"], "Go and measure the real thing. Opinions and targets aren't data."),
    Q("y9", "yellow", "What's a spaghetti diagram for?", "Showing the routes people or materials take, to spot wasted movement", ["Splitting up a budget", "Showing the order of project tasks", "Showing who reports to who"], "Draw every trip on a plan of the area. The tangles show where the motion and transport are."),
    Q("y10", "yellow", "A supervisor says: \"We tried stand-ups once. Didn't work.\" Best response?", "Ask what didn't work, then try a changed version", ["Agree and drop it", "Tell them it's compulsory now", "Escalate it to their manager"], "One failed try is data, not a verdict. Learn from it and go round PDCA again."),
    Q("y11", "yellow", "Which is the best example of standard work?", "A one-page sequence with timings and key points, written with the people who do the job", ["A 40-page manual from head office", "Whatever the most experienced person does", "A list of rules everyone has signed"], "Standard work is short, visual and owned by the people doing it."),
    Q("y12", "yellow", "In Lean, what's flow?", "Work moving steadily from step to step without stopping or piling up", ["Everyone being as busy as possible", "Doing work in big batches", "Moving people between teams"], "Busy people don't mean good flow. Queues between steps are the thing to kill."),
    Q("y13", "yellow", "All expenses get processed in one go at the end of the month. What does that usually cause?", "Long waits, piles of work, and mistakes found late", ["Fewer mistakes, as it's all done together", "Faster payment", "Less work overall"], "Big batches mean waiting, a pile-up, and errors you don't spot until weeks later."),
    Q("y14", "yellow", "The red tag area is full of things people say \"might come in handy\". What should happen?", "Set a date. Anything not claimed by then goes", ["Keep it all, just in case", "Move it to another cabin", "Bin it all now without asking"], "A holding area with a deadline is fair: people get a chance to claim it, then it's cleared."),
    Q("y15", "yellow", "The delivery KPI is red every week and nothing happens. What's missing?", "An owner, and actions whenever it goes red", ["A bigger board", "A different colour scheme", "More KPIs"], "A board only helps if red sets off a response."),
    Q("y16", "yellow", "What's a quick win best for, early in an improvement project?", "Showing people that change can make their job easier", ["Replacing the proper analysis", "Hitting the savings target early", "Avoiding talking to the team"], "Early wins build trust and momentum. They don't replace finding the real causes."),

    Q("g1", "green", "Average queue time in the canteen fell from 9 to 8 minutes the week after your change. What can you say?", "Not much yet: one week could just be normal variation", ["It worked: an 11% improvement", "It failed: the goal was 5 minutes", "Roll it out everywhere now"], "Look at the run over several weeks before you claim a win (or a failure)."),
    Q("g2", "green", "A fix worked brilliantly in your pilot area. What's the biggest risk when you roll it out?", "The other areas weren't involved, so they don't own it", ["It'll work too well", "It's too cheap to be taken seriously", "The pilot data will be too good to believe"], "People support what they help create. Bring each area in; don't just hand it over."),
    Q("g3", "green", "The investigation's root cause is \"human error\". What do you do?", "Ask what in the process let the error happen", ["Retrain that person", "Accept it and close the action", "Add a second person to check"], "Human error is where the investigation starts, not where it ends."),
    Q("g4", "green", "Which of these is a leading indicator for safety?", "Safety walks done and their actions closed", ["Lost-time injuries this year", "Days since the last accident", "Insurance claims"], "Leading indicators measure what you do to prevent harm. Lagging ones count the harm after it's happened."),
    Q("g5", "green", "Timesheets were moved onto a new system and errors went up. Most likely reason?", "The old process was automated without fixing it first", ["Software is always worse than paper", "People don't like change", "Errors always rise for good after a change"], "Fix the process, then automate it. Otherwise you just move the problems onto a screen."),
    Q("g6", "green", "Two shifts do the same job two different ways, and both say theirs is best. What's the CI approach?", "Measure both, then agree one standard together", ["Let the more senior shift decide", "Keep both: whatever works", "Have head office write a third way"], "Let the data settle it, then build the standard with both shifts so both own it."),
    Q("g7", "green", "A fix sorted the problem, but it came back a month later. What does that tell you?", "It didn't reach the root cause", ["The team didn't follow it", "Problems always come back", "It needed a bigger budget"], "If it comes back, you treated a symptom. Go back to the causes."),
    Q("g8", "green", "Quality on your SQDCP board is green every day, but customer complaints keep rising. What's wrong?", "The board isn't measuring what matters to the customer", ["Customers complain too much", "The board needs updating more often", "Nothing: the board says green"], "When the measure and reality disagree, fix the measure."),
    Q("g9", "green", "In DMAIC, when do you choose the solution?", "In Improve, once Analyse has proved the causes", ["In Define, so everyone knows the plan", "In Measure, once you've got the data", "In Control, at the end"], "Jumping to a solution in Define is the most common way DMAIC projects go wrong."),
    Q("g10", "green", "A problem costs about £50 a year. A full root-cause study would take £2,000 of people's time. What's right?", "Take the quick fix: the study costs more than the problem", ["Always find the root cause, whatever it costs", "Do nothing at all", "Escalate it to the steering committee"], "Match the effort to the size of the problem. Save the deep dives for the big ones."),
    Q("g11", "green", "The team agrees a change in the meeting, then nobody does it. Most likely cause?", "Nobody owned an action with a date", ["They didn't really agree", "The change was wrong", "People can't be bothered"], "No owner, no date, no action. Write down who's doing what by when."),
    Q("g12", "green", "You're looking at delays in vetting. Which data is most useful?", "The start and finish date of each step, for every new starter", ["Last year's average total time", "How long the team thinks it takes", "The number of complaints"], "Step-by-step data shows where the time actually goes, not just that it's slow."),
    Q("g13", "green", "What does a \"stop the line\" culture mean?", "Anyone can stop the work to flag a problem, and gets thanked for it", ["Only supervisors can stop the work", "Work stops after an accident", "The line never stops"], "Problems get fixed when they're small, because nobody's afraid to raise them."),
    Q("g14", "green", "A workaround has quietly become \"how we do it\". What's the risk?", "The real problem stays hidden and keeps costing", ["None: it works", "The SOP gets too long", "People get bored"], "Workarounds hide problems. Bring them into the open and fix the cause."),
    Q("g15", "green", "What's the best sign an improvement has stuck?", "It keeps running the new way after you've stepped away", ["It got a write-up in the newsletter", "The pilot data looked good", "Everyone signed the new SOP"], "If it only works while you're watching, it hasn't stuck."),
    Q("g16", "green", "Someone in the room says, \"We've always done it this way.\" Best reply?", "\"Good to know. Why did we start doing it that way?\"", ["\"That's exactly the attitude we need to change.\"", "Ignore it and carry on", "Ask them to leave if they won't take part"], "Curiosity beats confrontation. There's often a reason worth knowing, and asking brings them in."),

    Q("b1", "black", "A respected supervisor is openly against your change, and the crew follow her lead. What's the best move?", "Bring her in early: ask her to help shape and test it", ["Go round her and talk to the crew directly", "Escalate it to her manager", "Push on: she'll come round when she sees results"], "Influential sceptics who help design a change often end up its best champions."),
    Q("b2", "black", "An improvement frees up 6 hours a week. The team are worried it means job cuts. What should leaders do?", "Say clearly what the freed time will be used for, before it goes live", ["Say nothing and let it blow over", "Tell them it's confidential", "Promise nothing will ever change"], "If improvement leads to people losing jobs, nobody suggests the next one. Be straight about where the time goes."),
    Q("b3", "black", "A KPI suddenly turns green after people are told they'll be judged on it. What should you suspect first?", "People are managing the number, not the process", ["The process has improved", "The data system is broken", "The target was too easy"], "When a measure becomes a target, it stops being a good measure. Go and see what's changed."),
    Q("b4", "black", "A director wants every site to copy your pilot's solution next month. What do you advise?", "Keep the principles fixed and let each site adapt the detail", ["Copy it exactly everywhere", "Refuse until it's perfect", "Only roll it out where the managers like it"], "Sites differ. Fix what matters, let them own how it fits their work."),
    Q("b5", "black", "After an incident, the investigation names one operative as the cause. What's your view as a CI leader?", "Look for what in the system made the mistake likely", ["Agree: they broke the rule", "Stay out of it: it's for HR", "Push for a tougher disciplinary policy"], "Blame stops people reporting things. Find and fix the conditions."),
    Q("b6", "black", "Your team brings you a problem. What's the best leadership response?", "Ask what they think is causing it and what they'd try", ["Give them the answer quickly", "Take it away and fix it yourself", "Ask them to raise a formal request"], "Coaching builds problem-solvers. Handing out answers builds a queue at your door."),
    Q("b7", "black", "Ideas boxes went in, and since then fewer people suggest improvements. Most likely reason?", "Ideas went in and nothing came back out", ["People ran out of ideas", "The boxes are in the wrong place", "Staff just don't care"], "Every idea needs a reply and a decision, fast. Silence kills suggestion schemes."),
    Q("b8", "black", "The daily stand-up runs for 40 minutes and people dread it. What do you change first?", "Cut it back to the board: what's red, who owns it, by when", ["Make attendance compulsory", "Move it to the afternoon", "Add more KPIs so it's thorough"], "A stand-up is a quick look at the board and the actions, not a meeting about everything."),
    Q("b9", "black", "A fifth of the team are pushing back on a change everyone else has agreed. What's most useful first?", "Find out what they're worried about: they may have spotted a real problem", ["Push on: most people agreed", "Refer them to HR", "Start the whole change again from scratch"], "Resistance is often information. Listen first: you'll either fix a flaw or learn what reassurance they need."),
    Q("b10", "black", "What's leader standard work mainly for?", "Making sure leaders keep the routines that sustain improvements", ["Checking up on the team's timekeeping", "Filling leaders' diaries", "Replacing one-to-ones"], "Improvements slide back when leaders stop looking. Standard work keeps the checks going."),
    Q("b11", "black", "A project hit its savings target, but the people in it say they'd never do another one. Was it a success?", "Only partly: it's made the next improvement harder", ["Yes: the target was hit", "No: savings don't matter", "Their opinion doesn't matter"], "How you improve matters as much as what you save. Burnt-out teams don't volunteer twice."),
    Q("b12", "black", "Someone suggests a low-risk change you're fairly sure won't work. Best response?", "Let them test it small and learn from what happens", ["Explain why it won't work and move on", "Say yes, then quietly shelve it", "Suggest they raise it at the next review"], "A cheap, safe test teaches more than an argument, and you might be wrong."),
    Q("b13", "black", "Which is the best sign of a healthy improvement culture?", "People raise problems early, without fear", ["There are no problems on the board", "Every KPI is green", "Managers solve all the problems"], "A board with no problems usually means problems are being hidden."),
    Q("b14", "black", "A department head says CI is \"just common sense\". Best reply?", "Agree, then ask why the common-sense fix isn't happening yet", ["Explain the Lean Six Sigma body of knowledge", "Ignore it", "Report them for not supporting change"], "Common sense isn't common practice. Asking why gets you to the real barriers."),
    Q("b15", "black", "You need a senior sponsor for a change across several sites. What do you most need from them?", "Visible backing, and help clearing blockers", ["Their signature on the charter", "To run the project themselves", "To approve every small decision"], "Sponsors remove obstacles and show it matters. They don't need to run it."),
    Q("b16", "black", "The team have fixed the easy problems and improvement has stalled. What next?", "Go back to the gemba and the data to find the next biggest problem", ["Celebrate and stop: the job's done", "Bring in a consultant to tell them what to do", "Set a bigger savings target"], "Continuous means continuous. Go and see where the next big problem is.")
  ];
  const QB_KEY = (typeof KEY !== "undefined" ? KEY : "ci-game") + "-qbank";
  function qbLoad() { try { const x = JSON.parse(localStorage.getItem(QB_KEY) || "{}"); return { mine: Array.isArray(x.mine) ? x.mine : [], off: Array.isArray(x.off) ? x.off : [] }; } catch (e) { return { mine: [], off: [] }; } }
  function qbSave(b) { try { localStorage.setItem(QB_KEY, JSON.stringify(b)); } catch (e) {} }
  const qbAll = () => BANK.concat(qbLoad().mine);
  /* five for a belt, topped up from the nearest belts if this one runs short. Stored as the words themselves, so a
     question edited or deleted later doesn't change a game already played */
  function qbPick(belt, n, not) {
    const off = qbLoad().off, all = qbAll().filter(q => !off.includes(q.id) && !(not || []).includes(q.id));
    const order = BELTS.map(b => b[0]), bi = Math.max(0, order.indexOf(belt));
    const pool = shuf(all.filter(q => q.belt === belt));
    for (let d = 1; pool.length < n && d < 4; d++) [bi - d, bi + d].forEach(k => { if (order[k] && pool.length < n) pool.push(...shuf(all.filter(q => q.belt === order[k] && !pool.includes(q))).slice(0, n - pool.length)); });
    return pool.slice(0, n).map(q => { const o = shuf([0, 1, 2, 3]), all4 = [q.a].concat(q.w); return { id: q.id, q: q.q, opts: o.map(k => all4[k]), r: o.indexOf(0), why: q.why || "", belt: q.belt }; });
  }
  window.QBANK = { BELTS, BANK, all: qbAll, load: qbLoad, pick: qbPick };

  /* ---------- the main menu: Present a game ---------- */
  window.presItem = bd => bd === "ind" || (typeof PROD !== "undefined" && PROD.id === "ind") ? null : ["present", "Present a game", "🖥️ For a room: a presenter's window, a warm-up quiz, a before and after"];
  window.presentGame = function () {
    PRES.on = true; PRES.stage = "setup"; PRES.run = null;
    if (typeof openPresenter === "function") openPresenter(true);   // now, while the click still counts: browsers only allow the second window from a click
    playScreen(boardNow());
    setTimeout(() => { try { pvRender(); } catch (e) {} }, 80);
  };
  /* setup's Start: in a presented game, the warm-up quiz comes first */
  window.presStart = function (cfg, go) {
    if (!PRES.on) return false;
    cfg.present = true; PRES.on = false;
    pqChoice(cfg, go);
    return true;
  };

  /* ---------- before you start: the quiz, or not ---------- */
  const CH_ = { belt: "yellow", same: true };
  function pqChoice(cfg, go) {
    try { const k = JSON.parse(localStorage.getItem(QB_KEY + "-last") || "{}"); if (k.belt) CH_.belt = k.belt; if (typeof k.same === "boolean") CH_.same = k.same; } catch (e) {}
    const draw = () => openOv(sheetHead("Before you start", "Warm-up quiz") + `<div class="sheet-body pq-choice">
      <p style="margin:0">Five questions now, answered as teams, and five more at the end. The before and after shows what the game taught them. It adds about 10 minutes.</p>
      <div class="field"><span class="lab">How hard</span><div class="pq-belts">${BELTS.map(([id, name, col, blurb]) => { const n = qbAll().filter(q => q.belt === id && !qbLoad().off.includes(q.id)).length;
        return `<button class="pq-beltb ${CH_.belt === id ? "on" : ""}" data-pqc="belt" data-v="${id}" style="--b:${col}"><i></i><b>${name}</b><small>${e$(blurb)}</small><em>${n} questions</em></button>`; }).join("")}</div></div>
      <div class="field"><span class="lab">At the end</span><div class="seg wrap"><button data-pqc="same" data-v="1" class="${CH_.same ? "on" : ""}">The same 5 again</button><button data-pqc="same" data-v="0" class="${!CH_.same ? "on" : ""}">5 new questions</button></div>
        <small class="note">${CH_.same ? "Fairest before and after. The answers stay hidden at the start, so teams find out at the end whether they got it right both times." : "Teams see each answer as they go. At the end, five different questions at the same level."}</small></div>
      <div class="chips"><button class="chip" data-pqc="bank">📚 Question bank: see them, switch some off, add your own</button></div></div>
      <div class="sheet-foot"><button class="btn" data-pqc="skip">Skip the quiz</button><button class="primary" data-pqc="go" data-focus>Start the quiz</button></div>`);
    PQC.draw = draw; PQC.cfg = cfg; PQC.go = go;
    draw();
  }
  const PQC = {};
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-pqc]"); if (!b) return;
    e.stopPropagation(); const k = b.dataset.pqc, v = b.dataset.v;
    if (k === "belt") { CH_.belt = v; PQC.draw(); }
    else if (k === "same") { CH_.same = v === "1"; PQC.draw(); }
    else if (k === "bank") qbOpen(() => PQC.draw());
    else if (k === "skip") { closeOv(); PQC.go(); }
    else if (k === "go") {
      try { localStorage.setItem(QB_KEY + "-last", JSON.stringify(CH_)); } catch (e) {}
      const cfg = PQC.cfg;
      cfg.pq = { belt: CH_.belt, same: CH_.same, stage: "pre", pre: { qs: qbPick(CH_.belt, N), ans: {} }, post: null };
      closeOv(); pqRun(cfg, "pre", () => { cfg.pq.stage = "game"; PRES.stage = "game"; PQC.go(); setTimeout(() => { try { pvRender(); } catch (e) {} }, 300); });
    }
  }, true);

  /* ---------- the quiz itself: on the big screen, answers tapped in by the presenter (here or in their window) ---------- */
  const teamsOf = cfg => Array.from({ length: cfg.teams }, (_, i) => i + 1).filter(t => !(cfg.cpu || []).includes(t));
  const hexOf = (cfg, t) => (C.colours[(cfg.colours || [])[t - 1]] || C.colours[t - 1] || { hex: "#888" }).hex;
  const nameOf = (cfg, t) => (cfg.names || [])[t - 1] || "Team " + t;
  function pqRun(cfg, phase, done) {
    const pq = cfg.pq, P = pq[phase]; P.ans = P.ans || {};
    teamsOf(cfg).forEach(t => { if (!P.ans[t]) P.ans[t] = Array(P.qs.length).fill(-1); });
    PRES.stage = "quiz"; PRES.run = { cfg, phase, i: 0, shown: false, end: false, done };
    pqDraw(); try { pvRender(); } catch (e) {}
    try { sfx("whoosh"); } catch (e) {}
  }
  const holdBack = R => R.phase === "pre" && R.cfg.pq.same;
  const scoreOf = (P, t) => P && P.ans && P.ans[t] ? P.ans[t].filter((a, i) => a === P.qs[i].r).length : 0;
  function pqDraw() {
    const R = PRES.run; if (!R) return;
    const { cfg, phase } = R, pq = cfg.pq, P = pq[phase], belt = beltOf(pq.belt), T = teamsOf(cfg);
    let el = document.getElementById("pq");
    if (!el) { el = document.createElement("div"); el.id = "pq"; el.className = "pq"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el); }
    const head = `<div class="pq-top"><span class="pq-belt" style="--b:${belt[2]}"><i></i>${belt[1]}</span><span>${phase === "pre" ? "Warm-up quiz" : "The quiz again"}${R.end ? "" : ` · question ${R.i + 1} of ${P.qs.length}`}</span></div>`;
    if (R.end) {
      const lines = T.map(t => { const s = scoreOf(P, t); return `<div class="pq-sum" style="--c:${hexOf(cfg, t)}"><b>${e$(nameOf(cfg, t))}</b>${holdBack(R) ? `<span>Answers locked in 🔒</span>` : `<span class="pq-n">${s} / ${P.qs.length}</span>`}</div>`; }).join("");
      el.innerHTML = `<div class="pq-card pq-end">${head}<h2 class="pq-q">${phase === "pre" ? (holdBack(R) ? "Answers locked away" : "That's the warm-up") : "Done. Let's see what changed"}</h2>
        <p class="pq-lead">${phase === "pre" ? (holdBack(R) ? "Nobody finds out if they were right yet. Same questions at the end: let's see who changes their mind." : "Remember these. Five more at the end.") : "Before and after, side by side."}</p>
        <div class="pq-sums">${lines}</div><div class="pq-foot"><span></span><button class="primary" data-pq="go" data-focus>${phase === "pre" ? "Start the game ▶" : "See the before and after ▶"}</button></div></div>`;
    } else {
      const q = P.qs[R.i], shown = R.shown, pre = pq.pre && phase === "post" && pq.same ? pq.pre : null;
      const opts = q.opts.map((o, k) => `<div class="pq-opt ${shown && k === q.r ? "right" : ""} ${shown && k !== q.r ? "dim" : ""}"><b>${ABCD[k]}</b><span>${e$(o)}</span></div>`).join("");
      const rows = T.map(t => { const a = P.ans[t][R.i], ok = a === q.r, was = pre ? pre.ans[t] && pre.ans[t][R.i] : null;
        return `<div class="pq-team ${shown ? (ok ? "ok" : "no") : ""}" style="--c:${hexOf(cfg, t)}"><b>${e$(nameOf(cfg, t))}</b><div class="pq-abcd">${[0, 1, 2, 3].map(k => `<button data-pq="a" data-t="${t}" data-k="${k}" class="${a === k ? "on" : ""}" ${shown ? "disabled" : ""} aria-pressed="${a === k}">${ABCD[k]}</button>`).join("")}</div>
          <span class="pq-mark">${shown ? (ok ? "✓" : a < 0 ? "–" : "✗") + (pre && was != null ? ` <small>${was === q.r ? "was right before" : was < 0 ? "no answer before" : "was wrong before"}</small>` : "") : a >= 0 ? "In" : ""}</span></div>`; }).join("");
      const left = T.filter(t => P.ans[t][R.i] < 0).length;
      const btn = shown ? (R.i + 1 < P.qs.length ? "Next question ▶" : "Finish ▶") : holdBack(R) ? (R.i + 1 < P.qs.length ? "Lock in, next question ▶" : "Lock in ▶") : "Show the answer";
      el.innerHTML = `<div class="pq-card">${head}<h2 class="pq-q">${e$(q.q)}</h2><div class="pq-opts">${opts}</div>
        ${shown && q.why ? `<p class="pq-why"><b>${ABCD[q.r]}.</b> ${e$(q.why)}</p>` : ""}
        <div class="pq-teams">${rows}</div>
        <div class="pq-foot"><span class="pq-hint">${shown ? "" : left ? `Each team picks A, B, C or D. Tap their letter. ${left === T.length ? "" : `Waiting for ${left}.`}` : "Everyone's in."}</span><button class="primary" data-pq="go" data-focus>${btn}</button></div></div>`;
    }
    const f = el.querySelector("[data-focus]"); if (f) f.focus({ preventScroll: true });
  }
  function pqAct(a, t, k) {
    const R = PRES.run; if (!R) return;
    const P = R.cfg.pq[R.phase];
    if (a === "a" && !R.end && !R.shown) { const cur = P.ans[t][R.i]; P.ans[t][R.i] = cur === k ? -1 : k; try { sfx("tick"); } catch (e) {} }
    else if (a === "go") {
      if (R.end) { const done = R.done; PRES.run = null; const el = document.getElementById("pq"); if (el) el.remove(); PRES.stage = R.phase === "pre" ? "game" : "results"; done(); return; }
      if (!R.shown && !holdBack(R)) { R.shown = true; const q = P.qs[R.i], any = teamsOf(R.cfg).some(t => P.ans[t][R.i] === q.r); try { sfx(any ? "tada" : "bwomp"); } catch (e) {} }
      else { R.shown = false; if (R.i + 1 < P.qs.length) R.i++; else { R.end = true; try { sfx("fanfare"); } catch (e) {} } }
    }
    if (G.cfg === R.cfg) { try { save(); } catch (e) {} }
    pqDraw(); try { pvRender(); } catch (e) {}
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("#pq [data-pq]"); if (!b) return;
    e.stopPropagation(); pqAct(b.dataset.pq, +b.dataset.t, +b.dataset.k);
  }, true);
  document.addEventListener("keydown", e => {
    if (!PRES.run || !document.getElementById("pq")) return;
    if (e.key === " " || e.key === "Enter") { if (e.target.closest && e.target.closest("#pq button") && e.key === "Enter") return; e.preventDefault(); e.stopPropagation(); pqAct("go"); }
  }, true);

  /* ---------- the end: quiz again, then the before and after, then the usual results ---------- */
  const origFinal = window.showFinal;
  if (typeof origFinal === "function") window.showFinal = function () {
    const pq = G.cfg && G.cfg.pq, args = arguments, self = this;
    if (pq && pq.stage === "game" && !(typeof isStory === "function" && isStory())) {
      if (!pq.post) pq.post = { qs: pq.same ? pq.pre.qs : qbPick(pq.belt, N, pq.pre.qs.map(q => q.id)), ans: {} };
      pq.stage = "post"; save();
      return pqRun(G.cfg, "post", () => { pq.stage = "done"; save(); showBeforeAfter(() => origFinal.apply(self, args)); });
    }
    if (pq && pq.stage === "post" && !PRES.run) return pqRun(G.cfg, "post", () => { pq.stage = "done"; save(); showBeforeAfter(() => origFinal.apply(self, args)); });
    return origFinal.apply(this, arguments);
  };
  function beforeAfter(cfg) {
    const pq = cfg && cfg.pq; if (!pq || !pq.pre) return null;
    const T = teamsOf(cfg), n = pq.pre.qs.length;
    const rows = T.map(t => ({ t, name: nameOf(cfg, t), hex: hexOf(cfg, t), before: scoreOf(pq.pre, t), after: pq.post && pq.stage === "done" ? scoreOf(pq.post, t) : null }));
    const tot = k => rows.reduce((s, r) => s + (r[k] || 0), 0);
    return { rows, n, before: tot("before"), after: pq.post && pq.stage === "done" ? tot("after") : null, max: n * T.length, same: pq.same, belt: beltOf(pq.belt) };
  }
  window.PQ_RESULTS = beforeAfter;
  function baHtml(cfg) {
    const B = beforeAfter(cfg); if (!B) return "";
    const pct = v => Math.round(v / Math.max(1, B.max) * 100);
    const best = B.after != null ? B.rows.slice().sort((a, b) => (b.after - b.before) - (a.after - a.before))[0] : null;
    return `<div class="ba"><div class="ba-head"><span class="pq-belt" style="--b:${B.belt[2]}"><i></i>${B.belt[1]}</span><span>${B.same ? "Same five questions, before and after" : "Five questions before, five after"}</span></div>
      <div class="ba-room"><div><small>Before</small><b>${pct(B.before)}%</b></div><div class="ba-arrow">→</div><div><small>After</small><b>${B.after == null ? "–" : pct(B.after) + "%"}</b></div>
        ${B.after != null ? `<div class="ba-delta ${B.after >= B.before ? "up" : "down"}">${B.after >= B.before ? "+" : ""}${pct(B.after) - pct(B.before)} points</div>` : ""}</div>
      <div class="ba-rows">${B.rows.map(r => `<div class="ba-row" style="--c:${r.hex}"><b>${e$(r.name)}</b><div class="ba-bars"><i class="b" style="width:${r.before / B.n * 100}%"></i>${r.after != null ? `<i class="a" style="width:${r.after / B.n * 100}%"></i>` : ""}</div><span>${r.before}${r.after != null ? ` → ${r.after}` : ""} / ${B.n}</span></div>`).join("")}</div>
      ${best && best.after - best.before > 0 ? `<p class="ba-note">Biggest jump: <b>${e$(best.name)}</b>, up ${best.after - best.before}.</p>` : ""}</div>`;
  }
  window.PQ_HTML = baHtml;
  function showBeforeAfter(next) {
    let el = document.getElementById("pq"); if (el) el.remove();
    el = document.createElement("div"); el.id = "pq"; el.className = "pq"; document.body.appendChild(el);
    PRES.stage = "results"; try { pvRender(); } catch (e) {}
    el.innerHTML = `<div class="pq-card pq-end"><div class="pq-top"><span>Warm-up quiz</span><span>Before and after</span></div><h2 class="pq-q">What changed?</h2>${baHtml(G.cfg)}
      <div class="pq-foot"><span class="pq-hint">It's in the results and the export too.</span><button class="primary" data-ba="go" data-focus>On to the results ▶</button></div></div>`;
    try { sfx("tada"); confetti(teamsOf(G.cfg).map(t => hexOf(G.cfg, t)), 90); } catch (e) {}
    el.querySelector("[data-ba]").addEventListener("click", () => { el.remove(); PRES.stage = "game"; try { pvRender(); } catch (e) {} next(); });
    const f = el.querySelector("[data-focus]"); if (f) f.focus({ preventScroll: true });
  }
  window.showBeforeAfter = () => { if (!beforeAfter(G.cfg)) return; openOv(sheetHead("Warm-up quiz", "Before and after") + `<div class="sheet-body">${baHtml(G.cfg)}</div>`); };

  /* ---------- the presenter's window: setup, the quiz and the before and after ---------- */
  const HOW = [
    ["🎲", "Teams take turns to roll and move round the board."],
    ["🏭", "Land on a process (Car Park, Timesheets…) and the team can buy it. Others landing there pay them rent."],
    ["🪜", "At the end of a turn, a team can improve one of its processes up the ladder: Red Tag, 5S, Visual Management, Error-Proofing. Rent goes up each rung."],
    ["🗑️", "Waste squares cost money, and it goes in the Cost of Poor Quality pot."],
    ["🕵️", "Audit cards give three fixes. Quick fixes come back to bite. The one that gets to the root cause wins the pot."],
    ["🏁", "Most net worth after the last round wins. The debrief is where the learning happens."]];
  window.presPv = function (w) {
    if (!w || w.closed || !["setup", "quiz", "results"].includes(PRES.stage)) return false;
    const d = w.document; if (!d.getElementById("pv-cur")) return true;
    const box = (lab, v, cls) => v ? `<div class="box ${cls || ""}"><b>${lab}</b>${v}</div>` : "";
    d.getElementById("pv-stop-l").textContent = "This bit";
    if (PRES.stage === "setup") {
      d.getElementById("pv-title").textContent = "Presenting The CI Game · getting set up";
      d.getElementById("pv-cur").innerHTML = `<span class="kind">Before the room arrives</span><h1>You're presenting</h1>
        <p>This window is just for you: keep it on your laptop and put the main window on the projector (drag it to the second screen and press F11). It follows the game and tells you what to say.</p>
        ${box("Fill in the setup (on the main screen)", "<ul><li>How many teams: 2 to 4 works best, 3 to 5 people in each.</li><li>Team names: let them pick their own, it gets them talking.</li><li>Rounds: 8 is about 45 minutes. Add 10 minutes for the warm-up quiz.</li><li>Press <i>Start the game</i> when everyone's sat down.</li></ul>")}
        ${box("Then the warm-up quiz", "You pick how hard (the belts), then five questions. Teams talk it through and hold up a letter, or call it out. You tap each team's letter. Same again at the end, so you can see what the game taught them.")}
        ${box("Say this to open", "\"This is a board game about improving how we work. Every square is something real: the car park, timesheets, permits. You'll buy processes, fix them up, and see what happens when you patch things instead of fixing them properly. There's money, there's an auditor, and there's a winner.\"", "notes")}`;
      d.getElementById("pv-side").innerHTML = box("How the game works", `<ul>${HOW.map(([i, t]) => `<li>${i} ${e$(t)}</li>`).join("")}</ul>`) + box("What you need", "<ul><li>A screen everyone can see</li><li>Teams sat together</li><li>A way to answer A to D: fingers, cards or shouting</li></ul>");
      d.getElementById("pv-foot").innerHTML = `<span class="dim" style="align-self:center">Waiting for setup on the main screen…</span>`;
      return true;
    }
    if (PRES.stage === "results") {
      d.getElementById("pv-title").textContent = "The CI Game · before and after";
      d.getElementById("pv-cur").innerHTML = `<span class="kind">Warm-up quiz</span><h1>Before and after</h1>${baHtml(G.cfg)}
        ${box("Ask the room", "Which question did you change your mind on? What in the game made you change it?", "notes")}`;
      d.getElementById("pv-side").innerHTML = box("Next", "Press the button on the main screen (or Next here) for the usual results, then the debrief.");
      d.getElementById("pv-foot").innerHTML = `<button class="go" data-pv="next">Results ▶</button>`;
      return true;
    }
    const R = PRES.run; if (!R) return true;
    const P = R.cfg.pq[R.phase], T = teamsOf(R.cfg), belt = beltOf(R.cfg.pq.belt);
    d.getElementById("pv-title").textContent = `Warm-up quiz · ${belt[1]}${R.end ? "" : ` · question ${R.i + 1} of ${P.qs.length}`}`;
    if (R.end) {
      d.getElementById("pv-cur").innerHTML = `<span class="kind">${R.phase === "pre" ? "Quiz done" : "Quiz again: done"}</span><h1>${R.phase === "pre" ? "On to the game" : "Before and after next"}</h1>
        ${box("Say this", R.phase === "pre" ? (holdBack(R) ? "\"Your answers are locked away. You'll get the same questions at the end. Let's see if the game changes any minds.\"" : "\"Hang on to those. There's another five at the end.\"") : "\"Let's see what changed.\"", "notes")}`;
      d.getElementById("pv-side").innerHTML = box("Scores", T.map(t => `<div><span style="color:${hexOf(R.cfg, t)}">●</span> ${e$(nameOf(R.cfg, t))}: ${scoreOf(P, t)} / ${P.qs.length}${holdBack(R) ? " (hidden from the room)" : ""}</div>`).join(""));
      d.getElementById("pv-foot").innerHTML = `<button class="go" data-pv="pqgo">${R.phase === "pre" ? "Start the game ▶" : "Before and after ▶"}</button>`;
      return true;
    }
    const q = P.qs[R.i];
    const hide = w.inline && !R.shown;   // notes on the same screen as the room: no giving the answer away
    d.getElementById("pv-cur").innerHTML = `<span class="kind">${R.phase === "pre" ? "Warm-up quiz" : "The quiz again"}${holdBack(R) ? " · answers held back" : ""}</span><h1>${e$(q.q)}</h1>
      ${hide ? box("The answer", "Hidden while the room can see this panel. It shows here once you press Show the answer" + (holdBack(R) ? " (at the end, this time)." : ".")) : `<div class="box"><b>Options</b>${q.opts.map((o, k) => `<div class="${k === q.r ? "ok" : ""}">${ABCD[k]}. ${e$(o)}${k === q.r ? " ✓" : ""}</div>`).join("")}</div>
      ${box("Why", e$(q.why), "right")}`}
      ${box("Say this", holdBack(R) ? "\"Talk it over in your teams. You won't find out yet, so go with your gut.\"" : R.shown ? "Ask a team that got it wrong why they picked theirs. Then read out the why." : "\"Thirty seconds. Talk it through, then show me your letter.\"", "notes")}`;
    d.getElementById("pv-side").innerHTML = `<div class="box"><b>Their answers</b>${T.map(t => { const a = P.ans[t][R.i]; return `<div class="pv-team"><span style="color:${hexOf(R.cfg, t)}">●</span> ${e$(nameOf(R.cfg, t))}<div class="pv-abcd">${[0, 1, 2, 3].map(k => `<button data-pv="pqa:${t}:${k}" class="${a === k ? "on" : ""}" ${R.shown ? "disabled" : ""}>${ABCD[k]}</button>`).join("")}</div></div>`; }).join("")}</div>`;
    d.getElementById("pv-foot").innerHTML = `<button class="go" data-pv="pqgo">${R.shown ? (R.i + 1 < P.qs.length ? "Next question ▶" : "Finish ▶") : holdBack(R) ? "Lock in ▶" : "Show the answer"}</button>`;
    if (!w.inline && !d.getElementById("pq-pv-css")) { const st = d.createElement("style"); st.id = "pq-pv-css"; st.textContent = ".pv-team{display:flex;align-items:center;gap:8px;margin:6px 0}.pv-abcd{margin-left:auto;display:flex;gap:4px}.pv-abcd button{font-size:15px;padding:6px 11px;border-radius:8px}.pv-abcd button.on{background:#B4F03C;color:#141B3A;border-color:#B4F03C}.ba-rows,.ba-room{margin:8px 0}.ba-row{display:flex;gap:8px;align-items:center}.ba-bars{flex:1;height:8px;background:#2A3570;border-radius:4px;position:relative}.ba-bars i{position:absolute;left:0;top:0;height:100%;border-radius:4px}.ba-bars .b{background:#5A6390}.ba-bars .a{background:#B4F03C;opacity:.85;top:4px;height:4px}.ba-room{display:flex;gap:14px;align-items:center;font-size:22px}.ba-room small{display:block;font-size:11px;color:#9AA3BF}.pq-belt i{display:none}"; d.head.appendChild(st); }
    return true;
  };
  window.presPvAct = function (a) {
    if (PRES.stage === "results" && a === "next") { const b = document.querySelector("#pq [data-ba]"); if (b) b.click(); return true; }
    if (PRES.stage !== "quiz" || !PRES.run) return false;
    if (a === "next" || a === "pqgo") { pqAct("go"); return true; }
    if (a.startsWith("pqa:")) { const [, t, k] = a.split(":"); pqAct("a", +t, +k); return true; }
    return false;
  };
  window.PV_HOW = HOW;

  /* ---------- the question bank: see them all, switch some off, add your own ---------- */
  const QBO = { belt: "all", back: null, msg: "", add: false };
  function qbOpen(back) { QBO.back = back || null; QBO.msg = ""; qbDraw(); }
  window.qbOpen = qbOpen;
  function qbDraw() {
    const b = qbLoad(), all = qbAll(), list = all.filter(q => QBO.belt === "all" || q.belt === QBO.belt), mine = new Set(b.mine.map(q => q.id));
    const cnt = id => { const xs = all.filter(q => id === "all" || q.belt === id); return `${xs.filter(q => !b.off.includes(q.id)).length}/${xs.length}`; };
    openOv(sheetHead("Warm-up quiz", "Question bank") + `<div class="sheet-body qb">
      <p style="margin:0">The warm-up quiz picks five from the belt you choose. Switch off any you don't want, or add your own: your site, your processes, your words.</p>
      <div class="seg wrap qb-tabs">${[["all", "All"]].concat(BELTS.map(x => [x[0], x[1]])).map(([id, n]) => `<button data-qb="tab" data-v="${id}" class="${QBO.belt === id ? "on" : ""}">${n} <small>${cnt(id)}</small></button>`).join("")}</div>
      ${QBO.msg ? `<p class="qb-msg">${e$(QBO.msg)}</p>` : ""}
      <details class="qb-add" ${QBO.add ? "open" : ""}><summary>➕ Add a question</summary>
        <div class="field"><span class="lab">Belt</span><div class="seg">${BELTS.map(x => `<button data-qb="nb" data-v="${x[0]}" class="${(QBO.nb || "yellow") === x[0] ? "on" : ""}">${x[1].replace(" Belt", "")}</button>`).join("")}</div></div>
        <div class="field"><label for="qb-q">Question</label><textarea id="qb-q" rows="2" maxlength="260" placeholder="A real situation works best: \"The skip's overflowing again on Friday. What do you do first?\""></textarea></div>
        <div class="fields qb-four"><div class="field"><label for="qb-a">Right answer</label><input id="qb-a" maxlength="140"></div>
          <div class="field"><label for="qb-w1">Wrong answer</label><input id="qb-w1" maxlength="140"></div><div class="field"><label for="qb-w2">Wrong answer</label><input id="qb-w2" maxlength="140"></div><div class="field"><label for="qb-w3">Wrong answer</label><input id="qb-w3" maxlength="140"></div></div>
        <div class="field"><label for="qb-why">Why (read out after the answer, optional)</label><input id="qb-why" maxlength="260"></div>
        <div class="chips"><button class="primary" data-qb="add">Add it</button></div>
        <div class="field"><label for="qb-paste">Or paste rows from Excel: Belt · Question · Right answer · Wrong · Wrong · Wrong · Why</label><textarea id="qb-paste" class="csvbox" rows="3" placeholder="Yellow&#9;The skip's overflowing again…&#9;Find out why it fills so fast&#9;Order a bigger skip&#9;Empty it daily&#9;Ban cardboard&#9;Fix the cause"></textarea>
        <div class="chips"><button class="btn" data-qb="paste">Add these rows</button></div></div></details>
      <div class="qb-list">${list.map(q => { const on = !b.off.includes(q.id), bt = beltOf(q.belt);
        return `<div class="qb-q ${on ? "" : "off"}"><button class="qb-tog ${on ? "on" : ""}" data-qb="tog" data-v="${e$(q.id)}" aria-pressed="${on}" title="${on ? "In the quiz: tap to switch off" : "Switched off: tap to switch on"}">${on ? "✓" : ""}</button>
          <div><span class="pq-belt sm" style="--b:${bt[2]}"><i></i>${bt[1].replace(" Belt", "")}</span>${mine.has(q.id) ? `<span class="qb-mine">Yours</span>` : ""}<p>${e$(q.q)}</p><small>✓ ${e$(q.a)}</small></div>
          ${mine.has(q.id) ? `<button class="btn qb-del" data-qb="del" data-v="${e$(q.id)}">Delete</button>` : ""}</div>`; }).join("") || `<p class="note">Nothing here yet.</p>`}</div></div>
      <div class="sheet-foot"><button class="btn" data-qb="allon">Switch them all on</button><button class="primary" data-qb="done" data-focus>${QBO.back ? "Back" : "Done"}</button></div>`);
  }
  document.addEventListener("click", e => {
    const el = e.target.closest && e.target.closest("[data-qb]"); if (!el) return;
    e.stopPropagation(); const k = el.dataset.qb, v = el.dataset.v, b = qbLoad();
    const val = id => ((document.getElementById(id) || {}).value || "").trim();
    if (k === "tab") { QBO.belt = v; QBO.msg = ""; }
    else if (k === "nb") { QBO.nb = v; QBO.add = true; const keep = ["qb-q", "qb-a", "qb-w1", "qb-w2", "qb-w3", "qb-why"].map(val); qbDraw(); ["qb-q", "qb-a", "qb-w1", "qb-w2", "qb-w3", "qb-why"].forEach((id, i) => { const x = document.getElementById(id); if (x) x.value = keep[i]; }); return; }
    else if (k === "tog") { const i = b.off.indexOf(v); if (i >= 0) b.off.splice(i, 1); else b.off.push(v); qbSave(b); QBO.msg = ""; }
    else if (k === "allon") { b.off = []; qbSave(b); QBO.msg = "All switched on."; }
    else if (k === "del") { if (el.dataset.sure !== "1") { el.dataset.sure = "1"; el.textContent = "Sure?"; return; } b.mine = b.mine.filter(q => q.id !== v); b.off = b.off.filter(x => x !== v); qbSave(b); QBO.msg = "Deleted."; }
    else if (k === "add") {
      const q = { q: val("qb-q"), a: val("qb-a"), w: [val("qb-w1"), val("qb-w2"), val("qb-w3")], why: val("qb-why") };
      QBO.add = true;
      if (!q.q || !q.a || q.w.some(x => !x)) { QBO.msg = "It needs a question, the right answer and three wrong ones."; qbDraw(); const keep = q; setTimeout(() => { [["qb-q", keep.q], ["qb-a", keep.a], ["qb-w1", keep.w[0]], ["qb-w2", keep.w[1]], ["qb-w3", keep.w[2]], ["qb-why", keep.why]].forEach(([id, x]) => { const f = document.getElementById(id); if (f) f.value = x; }); }, 0); return; }
      if (new Set([q.a.toLowerCase()].concat(q.w.map(x => x.toLowerCase()))).size < 4) { QBO.msg = "The four answers need to be different."; qbDraw(); return; }
      b.mine.push(Object.assign({ id: "u" + Date.now().toString(36), belt: QBO.nb || "yellow" }, q)); qbSave(b); QBO.msg = "Added. It's in the quiz from now on."; QBO.belt = QBO.nb || "yellow"; QBO.add = false;
    }
    else if (k === "paste") {
      const rows = val("qb-paste").split(/\r?\n/).map(r => r.split(r.includes("\t") ? "\t" : ",").map(x => x.trim().replace(/^"|"$/g, ""))).filter(r => r.length >= 6 && r[1]);
      let n = 0; const ids = new Set(BELTS.map(x => x[0]));
      rows.forEach(r => { const bl = (r[0] || "").toLowerCase().replace(/\s*belt$/, ""); if (!r[2] || !r[3] || !r[4] || !r[5]) return; b.mine.push({ id: "u" + Date.now().toString(36) + n, belt: ids.has(bl) ? bl : "yellow", q: r[1].slice(0, 260), a: r[2].slice(0, 140), w: [r[3], r[4], r[5]].map(x => x.slice(0, 140)), why: (r[6] || "").slice(0, 260) }); n++; });
      qbSave(b); QBO.msg = n ? `Added ${n} question${n === 1 ? "" : "s"}.` : "Nothing added. Each row needs: belt, question, right answer, then three wrong answers (and a why if you like).";
    }
    else if (k === "done") { if (QBO.back) { const f = QBO.back; QBO.back = null; return f(); } return closeOv(); }
    qbDraw();
  }, true);

  /* ---------- the in-game menu and the export ---------- */
  if (typeof PANEL_ACTS === "object") Object.assign(PANEL_ACTS, {
    "qb-open": () => {
      const inSetup = !!document.getElementById("su-rows");   // from the setup: keep what's been typed, and go back to it
      if (inSetup && typeof readSetup === "function") readSetup();
      qbOpen(inSetup ? () => playScreen(boardNow()) : () => { if (typeof showMenu === "function" && G.cfg) showMenu(); else closeOv(); });
    },
    "pq-res": () => window.showBeforeAfter() });
})();
