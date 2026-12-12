"""The Senior Leadership board's content: squares, cards, dilemmas, pitfalls and the scorecard. Writes it into the CI
Game's data (const C = {...} in index.html): C.themes.lead, C.opts.lead and C.sc.lead. Run: python3 lead_content.py index.html"""
import json, sys

# meters: 0 Trust, 1 Delivery, 2 Risk (up is worse)
SQUARES = {
    0: ["Year End", "📅", "The new budget lands as you pass. Collect it."],
    1: ["Purpose", "🧭", "If people can't say what the organisation is for, they'll make up their own version."],
    2: ["Curveball", "🌪️", "Draw a Curveball card."],
    3: ["Strategy", "🗺️", "A strategy is as much about what you'll stop doing as what you'll start."],
    4: ["Short-termism", "⏱️", "SHORT-TERMISM: hitting this year's number by borrowing from next year's.", "Short-term"],
    5: ["Supply Partner", "🤝", "Squeeze a supplier hard enough and they stop telling you when something's wrong.", "Supplier"],
    6: ["Culture", "💎", "Culture is what people do when no senior person is in the room."],
    7: ["Good Call", "💡", "Draw a Good Call card."],
    8: ["Sunk Cost", "🕳️", "SUNK COST: 'we've spent too much to stop now.' The money's gone either way. Decide on what's ahead."],
    9: ["Business Cases", "📑", "A business case with only one option is a decision looking for a signature.", "Business Case"],
    10: ["Awaiting Sign-off", "⏳", "Every sign-off should add something. If it doesn't, it's just a queue.", "Sign-off"],
    11: ["Investment Choices", "⚖️", "Saying yes to one thing is saying no to another. Make the trade-off out loud.", "Investment"],
    12: ["Board Pack", "📘", "If the board pack runs to 200 pages, the page that matters is hiding somewhere in it."],
    13: ["Benefits Realisation", "📈", "Benefits don't turn up on their own. Someone has to own them and check they arrived.", "Benefits"],
    14: ["Initiative Overload", "🗂️", "INITIATIVE OVERLOAD: forty priorities means none. Something has to stop.", "Overload"],
    15: ["JV Partner", "🤝", "A joint venture works when both sides would still sign it, knowing what they know now."],
    16: ["Succession", "🪜", "If you were hit by a bus tomorrow, who'd step in? If nobody knows, that's the risk."],
    17: ["Curveball", "🌪️", "Draw a Curveball card."],
    18: ["Talent", "🌱", "Your best people are the easiest to lose. They've got options."],
    19: ["Balanced Scorecard", "🎯", "Money, people, customers and risk. Watch one and the others drift.", "Scorecard"],
    20: ["Back to the Floor", "👣", "Go and see the work for yourself. An hour there beats a month of reports.", "Floor Walk"],
    21: ["Difficult Conversations", "💬", "Early, private, specific and kind. Avoiding it isn't kind.", "Difficult Talks"],
    22: ["Audit", "🕵️", "Draw an Audit card."],
    23: ["Employee Voice", "📣", "If people only speak up in their exit interview, you're finding out too late.", "Voice"],
    24: ["Watermelon Reporting", "🍉", "WATERMELON REPORTING: green on the outside, red on the inside. Ask what's really going on.", "Watermelon"],
    25: ["Key Client", "🏢", "Your biggest client knows how much you need them. Don't build the business on one relationship."],
    26: ["Audit", "🕵️", "Draw an Audit card."],
    27: ["Silo Thinking", "🏝️", "SILO THINKING: every department hits its targets and the organisation still misses.", "Silos"],
    28: ["Risk Appetite", "🎚️", "Know how much risk you'll take before you're in the middle of taking it."],
    29: ["Delegated Authority", "✍️", "If people don't know what they're allowed to decide, it all comes to you. Then you're the bottleneck.", "Delegation"],
    30: ["Called to the Board", "🚨", "The board heard about it from someone else first. Go to Awaiting Sign-off.", "Called In"],
    31: ["Risk & Assurance", "🛡️", "Assurance means someone checked, not someone said it was fine.", "Assurance"],
    32: ["Board Reporting", "📊", "Good reporting tells the board what's going wrong before it goes wrong.", "Reporting"],
    33: ["Hero Culture", "🦸", "HERO CULTURE: the same people save the day every time, until they burn out or leave.", "Heroes"],
    34: ["The HiPPO", "🦛", "THE HiPPO: the Highest Paid Person's Opinion wins, so people stop offering theirs."],
    35: ["Local Community", "🏘️", "You need the community's goodwill long before you need their patience.", "Community"],
    36: ["Audit", "🕵️", "Draw an Audit card."],
    37: ["Leading Change", "🚀", "People don't resist change. They resist being changed without a say."],
    38: ["Groupthink", "🐑", "GROUPTHINK: everyone agrees too quickly, so nobody checks. Ask who'd argue the other side."],
    39: ["Leading by Example", "🏛️", "People copy what you do, not what you say. Especially when it's hard.", "By Example"],
}

# a question for the room on every leadership area
ASK = {
    1: "Ask three people in your organisation what it's for. Would you get the same answer?",
    3: "Name one thing your organisation stopped doing because of its strategy. Can you?",
    6: "What happens to someone who raises a problem here? Be honest.",
    9: "When did a business case last recommend doing nothing? Why is that so rare?",
    11: "What did you say no to this year, so you could say yes to something else?",
    13: "Pick a project that finished last year. Who checked the benefits actually arrived?",
    16: "If two of your key people left tomorrow, what would stop?",
    18: "Who's your best person, and when did you last ask what would make them stay?",
    21: "What's the conversation your team keeps putting off? What's it costing?",
    23: "The last time someone junior challenged a decision, what happened next?",
    29: "What decision came up to you this month that should have been made lower down?",
    31: "Which 'green' risk would you least like to bet your job on?",
    32: "What bad news took the longest to reach the top? Why?",
    37: "Think of a change that stuck. Who was involved before it was decided?",
    39: "Which rule do senior people bend that everyone else notices?",
}
# which meter a leadership area builds when it reaches halfway (Owned) and the top (Lived): 0 Trust, 1 Delivery, 2 Risk (down)
SQ_METER = {1: 1, 3: 1, 6: 0, 9: 1, 11: 1, 13: 1, 16: 0, 18: 0, 21: 0, 23: 0, 29: 2, 31: 2, 32: 2, 37: 1, 39: 0}

PITFALL_LINES = {"Short-termism": "Just hit the number…", "Sunk Cost": "We've come this far…", "Initiative Overload": "One more priority…",
                 "Watermelon Reporting": "It's all green!", "Silo Thinking": "Not my department.", "Hero Culture": "Leave it with me!",
                 "The HiPPO": "Because I said so.", "Groupthink": "We all agree, right?"}

# the pitfall squares: what's happening, a question for the room, and three ways to respond. [text, cost, grade, why, [T, D, R]]
PITFALLS = {
    4: {"sit": "To hit the year-end number, the plan is to delay maintenance, freeze hiring and pull a big invoice forward.",
        "ask": "Whose number is it, and who pays for it next year?",
        "opts": [["Hit the number: delay the maintenance and freeze hiring", 0, 2, "The number's hit. The kit's older, the team's stretched, and next year starts behind.", [-1, 2, 1]],
                 ["Tell the board you'll miss it, and why", 10, 2, "Honest, and the board respects it. A miss still has consequences, and they land on you.", [1, -1, -1]],
                 ["Rebuild the plan with the team to protect next year", 30, 2, "It costs time and money now. The team trusts the plan because they built it.", [1, 0, -1]]]},
    8: {"sit": "The new system is 18 months late and well over budget. The team says another £400k will finish it. Nobody's sure.",
        "ask": "If you were starting today, with no money spent, would you start this?",
        "opts": [["Spend the £400k and finish it", 40, 2, "It might well finish. If it doesn't, you'll be back here in six months.", [0, 2, 1]],
                 ["Stop it now and write it off", 0, 2, "The bleeding stops. Two years of work goes in the bin, and so does the team's morale.", [-1, -1, -2]],
                 ["Pause for an independent review, then decide", 20, 2, "A clear-eyed decision in six weeks. Six more weeks of drift, and some people think you're dodging it.", [1, -1, -1]]]},
    14: {"sit": "There are 37 'priority' projects. Everyone's busy, nothing's finishing, and two more were added last week.",
         "ask": "Which three would you keep if you could only keep three?",
         "opts": [["Stop half of them, today", 0, 2, "Focus at last. The sponsors of the stopped projects are furious, and some of them sit on the board.", [-1, 2, 0]],
                  ["Ask each director to rank theirs and cut the bottom third", 10, 2, "Everyone has a say. The rankings are political, and a few pet projects survive.", [1, 1, 1]],
                  ["Nothing new starts until something finishes", 10, 2, "It stops it getting worse. Nothing on today's list actually stops.", [0, 0, -1]]]},
    24: {"sit": "Every project report has been green for months. Then the biggest one announces it's six months late.",
         "ask": "What happens here to the person who reports red?",
         "opts": [["Make it safe to report red: no blame for bad news", 20, 2, "Reports get honest. The first month is a sea of red and the board panics.", [2, -1, 0]],
                  ["Bring in independent project assurance", 50, 2, "Someone checks the colours. It's dear, and the project managers feel policed.", [-1, 0, -3]],
                  ["Hold the project managers to account for the miss", 0, 2, "People know it matters now. They also learn to hide bad news better.", [-1, 1, 0]]]},
    27: {"sit": "Operations hit their target by holding lots of stock. Finance hit theirs by cutting it. Customers are waiting for orders.",
         "ask": "Who owns the customer's experience from start to finish?",
         "opts": [["Give operations and finance one shared target", 20, 2, "They pull together. Each director has less control, and doesn't like it.", [1, 1, 1]],
                  ["Put both directors in a room and make them sort it", 0, 2, "It's sorted, this time. The relationship's worse.", [-1, 1, 0]],
                  ["Restructure so one director owns the whole flow", 60, 2, "Clear ownership, end to end. It's a big change, people are unsettled, and it costs.", [-1, 2, -1]]]},
    33: {"sit": "The same three people fix every crisis. One has just been signed off with stress, and the other two are covering her work.",
         "ask": "Are your heroes a strength, or a sign of a weakness?",
         "opts": [["Bring in cover now and spread the load", 40, 2, "The heroes get a breather. Things are slower while new people learn.", [2, -1, 0]],
                  ["Thank the heroes and pay them a bonus", 30, 2, "They feel valued. Nothing's changed, and next month it'll be the same three people.", [1, 1, 1]],
                  ["Write down what only they know and train others", 20, 2, "The knowledge spreads, slowly. It takes the heroes' time, and they're already stretched.", [-1, 0, -2]]]},
    34: {"sit": "The MD gave her view at the start of the meeting. Now everyone round the table agrees with her.",
         "ask": "When did someone last change the most senior person's mind in a meeting here?",
         "opts": [["Ask her to speak last from now on", 0, 2, "A simple change. It only works if she agrees, and today's decision's already made.", [1, 0, 1]],
                  ["Re-open the decision with a pre-mortem", 10, 2, "Real challenge at last. The MD feels undermined, and the decision's delayed.", [1, -1, -1]],
                  ["Go with her call: she's usually right", 0, 2, "Fast. She might well be right. Nobody will tell you if she isn't.", [-1, 2, 1]]]},
    38: {"sit": "The leadership team agreed the acquisition in 20 minutes. Nobody asked what happens if it goes wrong.",
         "ask": "Who in your team is allowed to be the awkward one?",
         "opts": [["Appoint someone to argue against it, then decide again", 10, 2, "The holes get found. The deal slips and the seller gets nervous.", [1, -1, -1]],
                  ["Get an independent view before signing", 50, 2, "Expert and defensible. It's dear, and the team feels second-guessed.", [-1, 0, -3]],
                  ["Go ahead: the team knows what it's doing", 0, 2, "Momentum, and a confident team. If it goes wrong, nobody said a word.", [0, 2, 2]]]},
}

# the Audit squares: real situations with no clean answer. [situation, question for the room, lesson, options]
DILEMMAS = [
    ["Internal audit: your best site manager has been approving his own overtime. About £14k over two years. He says everyone knew and nobody minded.",
     "Does it change anything that he's your best performer? Should it?",
     "How you treat a high performer who breaks the rules tells everyone what the rules really are.",
     [["Formal investigation, by the book", 30, 2, "Fair and visible. You lose him for weeks, his site wobbles, and some think you've hung a good manager out to dry.", [1, -1, -2]],
      ["Deal with it quietly: pay it back, fix the sign-off, move on", 10, 2, "His site keeps running and he's grateful. People notice the rules bend for high performers.", [-1, 2, 1]],
      ["Fix the sign-off for everyone, and treat it as a lesson, not a case", 20, 2, "The gap's closed for everyone and nobody's scapegoated. Some feel he got away with it.", [-1, 1, -1]]]],
    ["The staff survey's in. Engagement is down 18 points, and the comments say people don't trust the leadership team. The chair wants your response on Thursday.",
     "What would make people believe this time is different?",
     "Asking for feedback and doing nothing with it is worse than not asking.",
     [["Publish the results in full and say what you'll change, by when", 20, 2, "People respect the honesty. It's all out in the open, comments and all, and now you have to deliver.", [2, -1, 1]],
      ["Commission an independent culture review before responding", 60, 2, "Thorough and defensible. Months of silence while people wait to see if anything happens.", [-1, 0, -2]],
      ["Pick three things people raised and fix them in 90 days", 30, 2, "Quick, visible action. The deeper issues in the comments don't get touched.", [1, 1, 1]]]],
    ["The whistleblowing line: someone says a supplier is paying one of your buyers for orders. It's your cheapest, most reliable supplier, and the evidence is thin.",
     "What do you owe the buyer if they're innocent? What do you owe the whistleblower if they're right?",
     "How you handle the first whistleblowing case decides whether there's ever a second.",
     [["Suspend the supplier while it's investigated", 40, 2, "Clean, and nobody can say you looked away. Deliveries stall, and the buyer may well be innocent.", [1, -2, -2]],
      ["Investigate quietly and keep trading", 20, 2, "Supply keeps flowing. If it turns out to be true, 'we kept trading' looks terrible.", [0, 1, 1]],
      ["External investigation, and move the buyer off the account meanwhile", 60, 2, "Fair to both sides and properly independent. It's dear, and the buyer's team is unsettled.", [-1, 0, -2]]]],
    ["The regulator writes: your reporting has 'material weaknesses', and they want a plan within 30 days. Your finance director thinks they're overreacting.",
     "When is it right to push back on a regulator? Who gets to decide?",
     "Regulators remember how you responded long after they've forgotten the finding.",
     [["Accept it in full and fund a proper fix", 60, 2, "The regulator's satisfied. People and money come off other work for a year.", [0, -1, -3]],
      ["Challenge the findings you disagree with, accept the rest", 20, 2, "Your FD feels backed, and some findings were wrong. The regulator remembers the push-back.", [1, 0, 1]],
      ["Do what the letter asks and no more", 10, 2, "Cheap and quick. The weaknesses underneath are still there, and so is the regulator.", [0, 1, 1]]]],
    ["Your biggest client says they'll walk unless you replace the project lead they've fallen out with. Your own review says she's done nothing wrong.",
     "What will your people learn from each choice?",
     "Your people watch what you do when backing them costs you something.",
     [["Back her: keep her on and manage the client yourself", 10, 2, "Your people see you back them. The client relationship's on a knife edge.", [2, -1, 1]],
      ["Move her to another project and call it a promotion", 20, 2, "The client's happy. She knows what really happened, and so does everyone else.", [-2, 2, 0]],
      ["Get her and the client in a room with you to reset it", 20, 2, "Brave. It might fix it. It might also make it worse, in front of you.", [1, 1, 1]]]],
    ["The board wants overheads down 10% by year end. The quickest way is 40 redundancies in the support functions.",
     "Who should be in the room when this gets decided?",
     "Cuts that save money this year can cost you the people you'll need next year.",
     [["Make the 40 redundancies", -120, 2, "The number's hit and the budget's healthier. The people who stay are frightened, and some of the good ones start looking.", [-3, 1, 1]],
      ["Freeze hiring and let people leaving do the rest", -50, 2, "Slower and kinder. Gaps open up wherever people happen to leave, not where it makes sense.", [0, -1, 0]],
      ["Ask every team to find its own 10%", 0, 2, "People feel trusted and some ideas are brilliant. It's slow, and some teams protect their own.", [1, -1, 0]]]],
    ["A near miss on site: a load dropped where someone had been standing a minute before. The site manager wants to handle it locally and keep it off the monthly report.",
     "What does the rest of the organisation learn if this never reaches the report?",
     "Near misses are free lessons. Hide them and you pay for the next one.",
     [["Report it and run a full investigation from head office", 30, 2, "Everyone sees near misses count. The site loses two days and the manager feels undermined.", [-1, -1, -3]],
      ["Let the site manager handle it locally", 0, 2, "Quick, and he feels trusted. The next site never hears about it.", [1, 1, 2]],
      ["Report it, and let the site manager lead the investigation", 20, 2, "It's on the record and owned locally. Slower than he'd like, and not quite independent.", [1, -1, -1]]]],
    ["IT says the old finance system could fail at any time. Replacing it is an 18-month job that costs a fortune. Patching it buys about a year.",
     "How would you explain your choice to the board if the system failed next month?",
     "Every 'not yet' on a creaking system is a bet. Make it on purpose.",
     [["Replace it now", 80, 2, "Done properly. Eighteen months of disruption, and the money's gone from everything else.", [0, -2, -3]],
      ["Patch it, and plan the replacement properly", 30, 2, "Sensible, and it buys time. In a year you'll be having this conversation again.", [0, 0, -1]],
      ["Keep running it: it hasn't failed yet", 0, 2, "No cost and no disruption. Every month it carries on is a month closer to the day it doesn't.", [0, 2, 2]]]],
]
SUSTAIN = [
    ["Board effectiveness review: six months on, are the changes still happening? Anything that isn't Lived yet slips a level.", "Changes stick when they're built into how things work, not when someone's pushing them."],
    ["The new decision log hasn't been opened since the away day. Anything that isn't Lived yet slips a level.", "If nobody uses it, it didn't happen."],
    ["The culture programme faded when its sponsor left. Anything that isn't Lived yet slips a level.", "A change that depends on one person isn't embedded yet."],
]

# cards: [story, lesson], matched to each card's effect in the base deck. CARD_SC: what each does to the scorecard
GOOD_CALLS = [
    ["A site supervisor quotes your one-page strategy back to you, word for word.", "If the front line can say it, the strategy's landed."],
    ["Other organisations ask to copy how you do business cases.", "Good practice should travel. Share it."],
    ["You agreed your risk appetite with the board before you needed it.", "Decide how much risk you'll take before you're in the middle of taking it."],
    ["You spend a day working alongside the front line, and mostly listen.", "You learn more in a day on the floor than a month of reports."],
    ["You stopped a failing project early and moved the money to one that's working.", "Stopping the wrong thing is a decision too. Often the best one."],
    ["A pre-mortem catches the risk everyone was too polite to mention.", "Ask 'it's failed: why?' before it does."],
    ["You pay your suppliers on time, every time, and warn them early when plans change.", "Trust with partners is built in the boring months."],
    ["The benefits were checked and verified early, so the budget comes early.", "Benefits only count when someone's checked them."],
    ["You cut the board pack from 180 pages to 30. The board actually reads it.", "Less paper, better decisions."],
    ["Your succession plan works: a director leaves and her deputy steps straight in.", "Grow your own leaders before you need them."],
    ["You admitted a mistake in front of the whole organisation, and said what you'd change.", "When leaders own their mistakes, people report theirs."],
    ["You asked the quietest person in the room what they thought. They'd spotted the flaw.", "Speak last. Ask the quiet ones first."],
]
GOOD_SC = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [1, 0, 0], [0, 1, 0], [0, 0, -1], [1, 0, 0], [0, 1, 0], [0, 0, -1], [1, 1, 0], [1, 0, 0], [1, 0, 0]]
CURVEBALLS = [
    ["A board paper goes out with last year's figures in it.", "Sense-check before you send. Every time."],
    ["The restructure leaks on social media before staff have been told.", "People should hear news that affects them from you, first."],
    ["Your decision needs sign-off from a committee that doesn't meet till next month.", "Every approval layer needs a reason to exist."],
    ["Another meeting with no agenda, no decision and no actions.", "No purpose, no meeting."],
    ["A key supplier goes bust. The backup supplier was never set up.", "A single point of failure only looks cheap until it fails."],
    ["A reorganisation undoes half the progress while everyone learns new reporting lines.", "Reorganising is quick to start and slow to recover from."],
    ["A laptop full of customer data is left on a train.", "Policies don't protect data. Habits do."],
    ["The flagship project's 'on track' report turns out to be fiction.", "Ask for the evidence, not the colour."],
    ["A crisis eats the whole week. Nothing else gets done.", "If you're always in a crisis, find out what keeps causing them."],
    ["An old contract turns up with a rebate clause nobody ever claimed.", "Read what you sign. Then read it again."],
    ["Your best engineer resigns. Her exit interview says nobody ever asked what she wanted.", "Stay interviews are cheaper than exit interviews."],
    ["A KPI went green because someone quietly changed the target.", "Measure honestly, or the measure's useless."],
    ["A journalist calls about a complaint you've never heard of.", "Bad news that doesn't travel up still gets out."],
]
CURVE_SC = [[0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, -1, 0], [0, -1, 1], [-1, -1, 0], [0, 0, 1], [-1, 0, 1], [0, -1, 0], [0, 0, 0], [-1, 0, 0], [-1, 0, 1], [0, 0, 1]]

THEME = {
    "id": "lead", "name": "Senior Leadership", "brand": ["THE", "LEADERSHIP", "GAME"], "title": "The Leadership Game",
    "strap": "Big calls, trade-offs and no easy answers", "dyk": "Leadership", "qpacks": ["leadership"],
    "teams": ["The Long View", "Open Door", "Straight Talkers", "The Turnaround Team"],
    "titles": ["🥇 Inspiring Leader", "🥈 Trusted Leader", "🥉 Steady Hand", "🌪️ Blown Off Course"],
    "bands": {"Waste": "PITFALL", "Kaizen card": "GOOD CALL", "Firefighting card": "CURVEBALL", "Audit card": "AUDIT", "Tool": "TOOL", "Cycle": "PARTNER"},
    "decks": {"1": "💡", "2": "🌪️"}, "stamp": "CALLED IN", "pot": "CoPD",
    "groups": {"Arriving": "Direction", "Getting paid": "Investment", "Onboarding": "People", "Working safely": "Engagement",
               "Materials": "Governance", "Leadership": "Leadership", "Digital tools": "Board Tools"},
    "ladder": {"name": "How embedded", "rungs": ["Written Down", "Owned", "Embedded", "Lived"]},
    "squares": {str(k): v for k, v in SQUARES.items()},
    "kaizen": GOOD_CALLS, "fire": CURVEBALLS,
    "audits": [[d[0], d[3][0][0], d[3][1][0], d[3][2][0], d[2]] for d in DILEMMAS] + [[x[0], "", "", "", x[1]] for x in SUSTAIN],
    "wasteLines": PITFALL_LINES,
    "ask": {str(k): v for k, v in ASK.items()},
    "auditAsk": [d[1] for d in DILEMMAS],
    "pitfalls": {str(k): {"sit": v["sit"], "ask": v["ask"]} for k, v in PITFALLS.items()},
    "replace": [
        ["That's waste", "That's a pitfall"], ["the CI lesson", "the leadership lesson"], ["each CI lesson", "each leadership lesson"],
        ["spotting waste", "spotting pitfalls"],
        ["Error-Proofing, Automated and Leader Standard Work never slip", "Lived, the top rung, never slips"],
        ["Error-Proofing, Automated or Leader Standard Work", "Lived"],
        ["Which ladder fitted which process? Where do we reach for 5S when a process map would do more?", "Which areas are written down but not yet lived? What would it take to move them up?"],
        ["Cost of Poor Quality", "Cost of Poor Decisions"], ["COST OF POOR QUALITY", "COST OF POOR DECISIONS"], ["cost of poor quality", "cost of poor decisions"], ["CoPQ", "CoPD"],
        ["Kaizen cards", "Good Call cards"], ["Kaizen card", "Good Call card"], ["KAIZEN CARD", "GOOD CALL CARD"], ["KAIZEN!", "GOOD CALL!"], ["KAIZEN", "GOOD CALL"], ["\\bKaizen\\b", "Good Call"],
        ["Firefighting cards", "Curveball cards"], ["Firefighting card", "Curveball card"], ["FIREFIGHTING CARD", "CURVEBALL CARD"], ["FIREFIGHTING!", "CURVEBALL!"], ["\\bFirefighting\\b", "Curveball"], ["FIRE\\b", "CURVEBALL"],
        ["The 8 wastes", "The 8 pitfalls"], ["the 8 wastes", "the 8 pitfalls"],
        ["TIMWOODS.", "Short-termism, sunk cost, initiative overload, watermelon reporting, silos, heroes, the HiPPO and groupthink."], ["TIMWOODS", "the 8 pitfalls"],
        ["\\bwastes\\b", "pitfalls"], ["\\bWastes\\b", "Pitfalls"], ["\\bwaste\\b", "pitfall"], ["\\bWaste\\b", "Pitfall"], ["\\bWASTE\\b", "PITFALL"],
        ["CI LESSON", "LEADERSHIP LESSON"], ["Lean Legend", "Inspiring Leader"],
        ["Month End", "Year End"], ["Payday", "Budget day"], ["PAYDAY!", "BUDGET DAY!"], ["Wages are in.", "The new budget's in."],
        ["Escalated to the Steering Committee", "Called to the Board"], ["Waiting for Approval", "Awaiting Sign-off"], ["waiting for approval", "awaiting sign-off"],
        ["Gemba Walk", "Back to the Floor"], ["Gemba card", "Floor Walk card"], ["GEMBA WALK!", "BACK TO THE FLOOR!"], ["\\bGemba\\b", "Floor Walk"],
        ["PDCA squares?", "partner"], ["a PDCA square", "a partner"], ["PDCA", "partner"],
        ["Improve a process", "Build up an area"], ["improve processes", "build up areas"], ["Buy a process first", "Buy an area first"],
        ["The CI Game", "The Leadership Game"], ["THE CI GAME", "THE LEADERSHIP GAME"],
        ["Three options. Pick the one you think fixes it.", "Three options, and every one costs something. Talk it through first."],
        ["Before the fix", "Before you decide"], ["Waiting for approval", "Awaiting sign-off"],
        ["Root-cause fixer", "Weighs it up"], ["looks for the fix that gets to the cause", "weighs up every trade-off"],
        ["always picks the cheapest fix", "always picks the cheapest option"], ["picks the dearest fix", "picks the dearest option"],
        ["goes for the middle option", "goes for the least risky option"],
        ["Kaizen champion", "Capability builder"], ["Waste magnet", "Pitfall magnet"], ["processes", "areas"], ["your processes", "your areas"],
    ],
}


def apply(path):
    s = open(path, encoding="utf8").read()
    i = s.index("const C = "); j = s.index("\n", i)
    line = s[i + 10:j].rstrip()
    semi = line.endswith(";")
    C = json.loads(line.rstrip(";"))
    assert len(C["kaizen"]) == len(GOOD_CALLS) and len(C["fire"]) == len(CURVEBALLS), "card counts changed"
    issues = [k for k, a in enumerate(C["audits"]) if a["kind"] == "Issue"]
    assert issues == list(range(len(DILEMMAS))), issues
    C["themes"]["lead"] = THEME
    C["opts"]["lead"] = {"audits": [d[3] for d in DILEMMAS], "wastes": {str(k): v["opts"] for k, v in PITFALLS.items()}}
    C.setdefault("sc", {})["lead"] = {"sq": {str(k): v for k, v in SQ_METER.items()}, "cards": {"1": GOOD_SC, "2": CURVE_SC}}
    for sid, name in [(4, "Short-termism"), (8, "Sunk Cost"), (14, "Initiative Overload"), (24, "Watermelon Reporting"), (27, "Silo Thinking"),
                      (33, "Hero Culture"), (34, "The HiPPO"), (38, "Groupthink")]:
        assert SQUARES[sid][0] == name
    for d in DILEMMAS + [[None, None, None, v["opts"]] for v in PITFALLS.values()]:
        nets = [o[4][0] + o[4][1] - o[4][2] for o in d[3]]
        assert all(-3 <= n <= 3 for n in nets), (d[0], nets)
    new = json.dumps(C, ensure_ascii=False, separators=(",", ":"))
    s = s[:i + 10] + new + (";" if semi else "") + s[j:]
    open(path, "w", encoding="utf8").write(s)
    print("lead content written:", len(SQUARES), "squares,", len(DILEMMAS), "dilemmas,", len(PITFALLS), "pitfalls")


if __name__ == "__main__":
    apply(sys.argv[1])
