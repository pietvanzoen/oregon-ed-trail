// pattern: functional core
// The bills tracker's logic: what a bill's record in analysis/data/bills/<session>.json (written by
// tools/olis_bills.py) says in words. pages/bills.js turns it into pages. Tested in test/archive-bills.test.js.

import { formatApDate } from "./format.js";

export const LIST = "/bills/";
export const CHAMBER = { H: "House", S: "Senate" };

// A bill's status in the data file: the short label and icon on its page and, until it's finished, what can happen next
export const STATUS = {
  "passed-both": {
    pill: "Passed both chambers",
    icon: "onward",
    next: (b) =>
      isSigned(b)
        ? "The Governor can sign it, veto it or let it become law without signing."
        : "If the second chamber changed the bill, the first has to agree. Then it goes to the Governor.",
  },
  conference: {
    pill: "In conference",
    icon: "conferees",
    next: () => "Members from both chambers work out one version, and each chamber votes on it.",
  },
  "floor-vote": {
    pill: "On the floor",
    icon: "capitol",
    next: (b) => `A vote of the full ${CHAMBER[b.chamber]}.`,
  },
  "committee-vote": {
    pill: "In committee",
    icon: "committee",
    next: () => "The committee can vote to send the bill on, or not take it up again.",
  },
  hearing: {
    pill: "In committee",
    icon: "hearing",
    next: (b) => (b.committee ? "The committee decides whether to hold a hearing." : "Assignment to a committee."),
  },
  "past-deadline": {
    pill: "Past the deadline",
    icon: "clock",
    next: () =>
      "It can still move if it's sent to a committee the deadline doesn't cover, such as Ways and Means, Revenue or Rules.",
  },
  law: { pill: "Law", icon: "law" },
  stopped: { pill: "Died", icon: "stop" },
};

const WAYS = "Ways and Means";
// The How a bill becomes law diagram's steps, with Ways and Means apart. [heading, note] of a step's group: for bills waiting there, and that died there
function buildChamberSteps(first) {
  return {
    introduced: {
      name: first ? "Introduced" : "Read a first time",
      icon: "bill",
      waiting: ["Waiting to go to a committee", "Not sent to a committee yet."],
      stopped: ["Died before reaching a committee", ""],
    },
    hearing: {
      name: "Hearing",
      icon: "hearing",
      waiting: ["Waiting for a hearing", "Assigned to a committee, which decides whether to hold a hearing."],
      stopped: ["Died without a hearing", "Assigned to a committee that didn't hold a hearing or work session on it."],
    },
    vote: {
      name: "Committee vote",
      icon: "committee",
      waiting: [
        "Heard, waiting for a committee vote",
        "A committee has held a hearing or work session. It can vote to send the bill on, or not take it up again.",
      ],
      stopped: [
        "Heard, but died in committee",
        "A committee held a hearing or work session. A bill that one committee sends on can still die in the next.",
      ],
    },
    ways: {
      name: WAYS,
      icon: "committee",
      waiting: [
        `In ${WAYS}`,
        "Sent to the Legislature's budget committee, which can vote to send the bill on, or not take it up.",
      ],
      stopped: [`Died in ${WAYS}`, "Sent to the Legislature's budget committee, which didn't send it on."],
    },
    floor: {
      name: "Floor vote",
      icon: "capitol",
      waiting: ["Waiting for a floor vote", "Out of committee and headed for a vote of the full House or Senate."],
      stopped: ["Died on the floor", "Voted down or tabled, or the session ended before a vote."],
    },
  };
}
const LATE = {
  name: "Past the deadline",
  icon: "clock",
  // shortcut: cites the 2025 session's resolution; cite the 2027 one once it's adopted and archived (#589)
  waiting: [
    "Past the committee deadline",
    "Still in a policy committee, or never assigned to one, after the deadline for a bill's first chamber. These bills aren't dead: one can still be sent to a committee the deadline doesn't cover, such as Ways and Means, Revenue or Rules [SRC:legislature/bills/2025R1_HCR15_enrolled.pdf p.1].",
  ],
};
const STOPPED = {
  name: "Died or vetoed",
  icon: "stop",
  waiting: [
    "Died or vetoed",
    "Voted down, tabled or vetoed, or the two chambers never agreed on one version. A bill voted down can come back only if the chamber agrees to vote again.",
  ],
};
// The cards, in the order a bill travels. off: where a bill leaves the route while the session is under way
export const PATH = [
  { id: "first", name: "First chamber", steps: buildChamberSteps(true), off: { deadline: LATE } },
  { id: "second", name: "Second chamber", steps: buildChamberSteps(false), off: {} },
  {
    id: "final",
    name: "Final steps",
    steps: {
      conference: {
        name: "Conference committee",
        icon: "conferees",
        waiting: [
          "In conference committee",
          "The chambers passed different versions. A committee with members from both works out one.",
        ],
        stopped: ["Died in conference committee", "The chambers passed different versions and never agreed on one."],
      },
      agree: {
        name: "Agree and sign",
        icon: "onward",
        waiting: [
          "Passed both chambers",
          "If the second chamber changed the bill, the first has to agree. Then the House Speaker and Senate President sign it.",
        ],
        stopped: ["Passed both chambers, then died", "The chambers never agreed on one version."],
      },
      governor: {
        name: "Governor",
        icon: "signed",
        waiting: [
          "Waiting for the Governor",
          "The Governor can sign it, veto it or let it become law without signing.",
        ],
        stopped: ["Vetoed by the Governor", ""],
      },
      law: { name: "Law", icon: "law", waiting: ["Became law", ""] },
    },
    off: { stopped: STOPPED },
  },
];

// "2025R1" -> "2025", "2027S1" -> "2027s1": the session's part of a bill page's address, since every session reuses bill numbers
export function getSessionSlug(session) {
  return session.replace(/R1$/, "").toLowerCase();
}
export function formatSession(session) {
  const year = Number(session.slice(0, 4));
  if (session[4] === "I") return `${year}-${String(year + 1).slice(2)} interim`; // from one long session to the next
  const special = session.match(/^(\d{4})S(\d+)$/);
  return special ? `${special[1]} special session ${special[2]}` : `${session.slice(0, 4)} session`;
}
// The Constitution's limit on a regular session, by the year it starts in; null for a special session, which has none
export function getSessionLength(session) {
  if (!/^\d{4}R1$/.test(session)) return null;
  const odd = Number(session.slice(0, 4)) % 2 === 1;
  return odd ? { name: "long", days: 160 } : { name: "short", days: 35 };
}
// A session's own list. /bills/ is the page that links them all
export function getListUrl(session) {
  return `${LIST}${getSessionSlug(session)}/`;
}
export function getBillUrl(session, id) {
  return `${getListUrl(session)}${id.replace(/(\d+)/, "-$1").toLowerCase()}/`;
}
export function formatBillNumber(id) {
  return id.replace(/^([A-Z]+)/, "$1 ");
}

// tools/olis_action_stages.csv's rows: the first pattern that matches an action's text names its stage
export function buildStages(rows) {
  return rows.map((r) => ({ stage: r.stage, re: new RegExp(r.pattern) }));
}
function findStage(text, stages) {
  return stages.find((s) => s.re.test(text))?.stage;
}
// The last entry that moved the bill
function findLastStage(b, stages) {
  return b.history.map((a) => findStage(a.text, stages)).findLast((s) => s && s !== "procedural" && s !== "ended");
}
// Read in or passed to a chamber that never sent it to a committee
function isUnassigned(lastStage) {
  return !lastStage || ["introduced", "floor-passed"].includes(lastStage);
}
function isSigned(b) {
  return ["Speaker", "President"].every((who) => b.history.some((a) => a.text.startsWith(`${who} signed`)));
}
function isVetoed(b) {
  return b.history.some((a) => a.text.startsWith("Governor vetoed"));
}

// A vetoed bill is counted apart from those that died
export function isDead(b) {
  return b.status === "stopped" && !isVetoed(b);
}
// The last thing that happened to the bill is a lost floor vote
function isVotedDown(b, stages) {
  return isDead(b) && findLastStage(b, stages) === "floor-failed";
}
// A member served notice after the lost vote, so the chamber can still take it again, as it did on SB 726 (2025)
export function canVoteAgain(b, over, stages) {
  if (over || !isVotedDown(b, stages)) return false;
  const after = b.history.slice(b.history.findLastIndex((a) => findStage(a.text, stages) === "floor-failed") + 1);
  const has = (re) => after.some((a) => re.test(a.text));
  return has(/notice of possible reconsideration/) && !has(/reconsider.*failed/);
}
// The label on a bill's status box
export function formatPill(b, stages) {
  if (isVotedDown(b, stages)) return "Voted down";
  return b.status === "stopped" && isVetoed(b) ? "Vetoed" : STATUS[b.status].pill;
}

function buildReferralRegex(name) {
  return new RegExp(
    `^(First reading\\. )?Referred to ${name}\\b|^Motion to (re)?refer to (the )?(Committee on )?${name}\\b.*carried`,
  );
}
// How the Legislature's history says a bill went to each committee we have a page for: [the chamber, or null for a joint
// committee, the action]. The House's committee is "P-12 Education" from 2027 [SRC:legislature/appointments/2026-12-18_house-committee-appointments-2027.pdf p.3]
const SENT_TO = {
  JWM: [null, buildReferralRegex("Ways and Means")],
  JWMED: [null, /^Assigned to Subcommittee On Education\b/i],
  HED: ["H", buildReferralRegex("(P-12 )?Education")],
  SED: ["S", buildReferralRegex("Education")],
  JPEA: [null, buildReferralRegex("Public Education Appropriation")],
  HREV: ["H", buildReferralRegex("Revenue")],
  SFR: ["S", buildReferralRegex("Finance and Revenue")],
};
// An action that sent the bill to the committee, now or before; "with subsequent referral to Ways and Means" only plans to
export function isSentTo(b, code) {
  if (!SENT_TO[code]) throw new Error(`committee ${code}: add how a bill is sent to it to SENT_TO (bills.js)`);
  const [chamber, action] = SENT_TO[code];
  return b.history.some((a) => (!chamber || a.chamber === chamber) && action.test(a.text));
}
export function isSentToWaysAndMeans(b) {
  return isSentTo(b, "JWM");
}
function isInWaysAndMeans(b) {
  return !!b.committee?.endsWith(WAYS);
}

// How a bill ended, for its search description; the lasting facts only, as a search result can be weeks old
export function formatOutcome(b, again) {
  if (b.status === "law") return "became law";
  if (b.status !== "stopped" || again) return "hasn't become law yet";
  return isVetoed(b) ? "was vetoed" : "didn't become law";
}

// Calendar moves, readings and signatures stay in the full history
const MINOR = new Set(["procedural", "second-reading", "third-reading", "signed-by-officers"]);
export function filterMainActions(history, stages) {
  return history.filter((a) => {
    const stage = findStage(a.text, stages);
    return stage && !MINOR.has(stage);
  });
}

// The icon of the step an action belongs to, as on the path card; none for readings, referrals and work sessions
const ACTION_ICON = {
  hearing: "hearing",
  "committee-report": "committee",
  "floor-passed": "capitol",
  "floor-failed": "capitol",
  tabled: "stop",
  conference: "conferees",
  concurrence: "onward",
  governor: "signed",
  law: "law",
  ended: "stop",
};
export function findActionIcon(text, stages) {
  return /^(Governor vetoed|Veto sustained)/.test(text) ? "stop" : ACTION_ICON[findStage(text, stages)];
}

// The bill's place among the four steps every bill has (4: past them all). A bill a first committee passed is still at the
// committee step while a second committee has it; computeSteps moves it on if that one is Ways and Means
function findStepAt(b, stages) {
  const s = b.steps;
  if (b.status === "law") return 4;
  if (s.second_chamber) return b.status === "conference" ? 2 : 3;
  if (s.first_chamber) return 2;
  if (b.committee) return 0;
  // a floor motion can pull a bill out of committee, so it can reach the floor with no committee date
  const onFloor = b.status === "floor-vote" || (b.status === "stopped" && !isUnassigned(findLastStage(b, stages)));
  return s.committee || onFloor ? 1 : 0;
}
const ON_FLOOR = new Set(["second-reading", "third-reading", "floor-passed", "floor-failed"]);
// What an entry says became of a bill Ways and Means had: it sent the bill on, or the bill was pulled out
function findExit({ text }, stages) {
  const stage = findStage(text, stages);
  if (stage === "committee-report") return text.startsWith("Minority") ? null : "sent-on";
  // the clerks don't always enter a report
  if (ON_FLOOR.has(stage) || (stage === "ended" && text.startsWith("At "))) return "sent-on";
  // the end of a planned later referral moves nothing
  return stage === "referred" && !text.startsWith("Subsequent") ? "pulled-out" : null;
}
// A bill's first visit to Ways and Means that didn't end in its being pulled out
function findWaysAndMeansVisit(b, stages) {
  const [, action] = SENT_TO.JWM;
  const isReport = (a) => findStage(a.text, stages) === "committee-report";
  let visit = null;
  let isThere = false;
  let isOnly = true; // no other committee of the first chamber sent the bill on
  for (const a of b.history) {
    const exit = action.test(a.text) ? null : findExit(a, stages);
    if (action.test(a.text)) isThere = true;
    else if (exit && isThere) {
      if (exit === "sent-on") visit ??= { chamber: a.chamber, left: isReport(a) ? a.date : "" };
      isThere = false;
    } else if (exit === "sent-on" && isReport(a) && a.chamber === b.bill[0]) isOnly = false;
  }
  const isIn = isInWaysAndMeans(b);
  if (!visit && !isIn) return null;
  const { chamber, left } = visit || b;
  const isFirst = chamber === b.bill[0];
  return { index: isFirst ? 1 : 2, isHere: isIn && b.chamber === chamber, left, isOnly: isFirst && isOnly };
}
// [{ name, date, state }], state: done, now, stop (stopped here), late (past the deadline here) or todo. Why some
// bills have a step for Ways and Means: adr/20261230-1957-ways-and-means-is-its-own-step.md
export function computeSteps(b, stages) {
  const first = b.bill[0];
  const steps = [
    { name: "Committee", date: b.steps.committee },
    { name: CHAMBER[first], date: b.steps.first_chamber },
    { name: CHAMBER[first === "H" ? "S" : "H"], date: b.steps.second_chamber },
    { name: "Governor", date: b.steps.governor },
  ];
  let at = findStepAt(b, stages);
  // both chambers passed it, but they haven't agreed on one text and signed it, or never did: it's between them and the
  // Governor, at no step
  const between = at === 3 && !isVetoed(b) && (b.status === "stopped" || !isSigned(b));
  const here = between ? "todo" : { stopped: "stop", "past-deadline": "late" }[b.status] || "now";
  const visit = findWaysAndMeansVisit(b, stages);
  const isWaiting = at === 0 && !visit?.isHere; // at the Committee step
  if (visit) {
    steps.splice(visit.index, 0, { name: WAYS, date: visit.left });
    if (visit.isHere) at = visit.index;
    else if (at >= visit.index) at += 1;
  }
  const all = steps.map(({ name, date }, i) => {
    // a later committee can have a bill that Ways and Means is done with
    const isDone = i < at || (name === WAYS && !visit.isHere);
    const state = isDone ? "done" : i === at ? here : "todo";
    return { name, state, date: (isDone && date) || "" };
  });
  return visit?.isOnly && !isWaiting ? all.slice(1) : all; // no other committee sent it on, so Committee isn't done
}

// How a bill that no committee has ended up
function formatStoppedWhere(b, stages) {
  if (isVetoed(b)) return "Vetoed by the Governor";
  const tabled = b.history.find((a) => findStage(a.text, stages) === "tabled");
  if (tabled) return `Tabled on the ${CHAMBER[tabled.chamber]} floor`;
  const last = findLastStage(b, stages);
  const chamber = CHAMBER[b.chamber];
  if (!chamber) return "Passed by both chambers in different versions";
  if (last === "floor-failed") return `Voted down on the ${chamber} floor`;
  return isUnassigned(last) ? `${chamber}, not assigned to a committee` : `${chamber} floor`;
}
export function formatWhere(b, session, stages) {
  if (b.status === "law")
    return b.chapter
      ? `Chapter ${b.chapter}, Oregon Laws ${session.slice(0, 4)}`
      : "Law, chapter number not posted yet";
  if (b.status === "passed-both") return "Passed by the House and Senate";
  if (b.status === "conference") return "Conference committee";
  if (b.committee) return b.committee + (b.subcommittee ? `, ${b.subcommittee.replace(/^Joint /, "")}` : "");
  if (b.status === "stopped") return formatStoppedWhere(b, stages);
  if (b.status === "floor-vote") return `${CHAMBER[b.chamber]} floor`;
  return `${CHAMBER[b.chamber]}, not assigned to a committee`;
}

// A meeting stays on the page until its day is over: a build can run days after the last refresh
function getMeeting(b, today) {
  return b.next_meeting && b.next_meeting.date.slice(0, 10) >= today ? b.next_meeting : null;
}
// "Public hearing Feb. 3, 2027"
export function formatMeeting(m) {
  return `${m.type[0]}${m.type.slice(1).toLowerCase()} ${formatApDate(m.date.slice(0, 10))}`;
}
function formatTime(time) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "a.m." : "p.m."}`;
}
export function formatNext(b, today) {
  const m = getMeeting(b, today);
  const meeting = m ? `${formatMeeting(m)}, at ${formatTime(m.date.slice(11))}, ${m.committee}. ` : "";
  return meeting + STATUS[b.status].next(b);
}

// A legislator as the API writes them ("Rep Smith G", "Sen President Wagner"): chamber, last name and initials, or
// null for a committee
function parseMember(name) {
  const m = name.match(/^(Rep|Sen) (?:Speaker |President )?(.+?)(?: ([A-Z]{1,2}))?$/);
  return m && { office: m[1] === "Rep" ? "House" : "Senate", title: `${m[1]}.`, last: m[2], initials: m[3] || "" };
}
// The person a bill's sponsor or voter is. A name needs its session: "Sen Linthicum" is two people, years apart
export function findMember(name, session, people) {
  return people.find((p) => p.seats.some((s) => s.session === session && s.label === name));
}
// The legislators who sponsored a bill, chief or not; a committee is no one
export function findSponsors({ sponsors }, session, people) {
  const names = [...sponsors.chief, ...sponsors.regular];
  return [...new Set(names.map((name) => findMember(name, session, people)).filter(Boolean))];
}
export function formatMember(name) {
  const m = parseMember(name);
  if (!m) return name;
  const initials = [...m.initials].map((c) => `${c}.`).join("");
  return [m.title, initials, m.last.replace(/ Jr$/, " Jr.")].filter(Boolean).join(" ");
}

// The party a sponsor had in the bill's session: "D", or undefined for a committee
export function findParty(name, session, people) {
  const seats = findMember(name, session, people)?.seats;
  return seats?.find((s) => s.session === session && s.label === name).party;
}

const CHIEFS = 3; // chief sponsors a row names before "and 2 more"
// Who is behind a bill, for its row in a list; null when the records name no one. A bill with no chief sponsor is a
// committee's. hidden: the names the row only counts, for the search
export function buildSponsorLine({ chief, regular }, session, people) {
  const lead = chief.length ? chief : regular;
  if (!lead.length) return null;
  const getParty = (name) => findParty(name, session, people);
  // no line break inside a name and its party, or a count and its party
  const names = lead
    .slice(0, CHIEFS)
    .map((n) => (getParty(n) ? `${formatMember(n)} (${getParty(n)})`.replaceAll(" ", "\u00a0") : formatMember(n)));
  const rest = lead.slice(CHIEFS);
  const parties = Object.entries(Object.groupBy(rest.filter(getParty), getParty)).sort();
  const mix = parties.length ? ` (${parties.map(([party, list]) => `${list.length}\u00a0${party}`).join(", ")})` : "";
  const label = `${chief.length ? "Chief sponsor" : "Sponsor"}${lead.length > 1 ? "s" : ""}`;
  const others = chief.length ? regular : [];
  return {
    text: `${label}: ${names.join(", ")}${rest.length ? ` and ${rest.length} more${mix}` : ""}`,
    others: others.length ? `${others.length} other sponsor${others.length > 1 ? "s" : ""}` : "",
    hidden: [...rest, ...others].map(formatMember).join(", "),
  };
}

export function formatDocumentName(name) {
  if (name === "Introduced") return "Bill as introduced";
  if (name === "Enrolled") return "Bill as passed (Enrolled)";
  if (/^[A-Z]-Engrossed$/.test(name)) return `Bill as amended (${name})`;
  const [, kind, version] = name.match(/^(.*?) \((.*)\)$/) || [];
  if (!kind) return name;
  if (!version) return kind;
  return `${kind} on the ${version === "INTRO" ? "introduced bill" : `${version} version`}`;
}
// The bill's own texts first, as it changed, then the rest in the API's order; its addresses hold raw spaces
export function sortDocuments(documents) {
  const rank = (d) => {
    const i = [/^Introduced$/, /^[A-Z]-Engrossed$/, /^Enrolled$/].findIndex((re) => re.test(d.name));
    return i < 0 ? 3 : i;
  };
  return documents.map((d) => ({ ...d, url: encodeURI(d.url) })).sort((a, b) => rank(a) - rank(b));
}

// Our note on a bill, if any. analysis/bill_notes.csv's ids name the session and bill: "2025R1-HB2953"
function getNote(notes, session, b) {
  return notes.find((r) => r.id === `${session}-${b.bill}`);
}
export function getMechanisms(notes, session, b) {
  return getNote(notes, session, b)?.mechanisms.split(/;\s*/).filter(Boolean) || [];
}

// What our note says, or, for a bill without one, whether its summary names the State School Fund
function isFunding(notes, session, b) {
  const note = getNote(notes, session, b);
  return note ? note.school_funding === "yes" : b.catch_line.includes("State School Fund");
}

const HEARD = new Set(["hearing", "work-session", "committee-report"]);
// Heard in the chamber that has the bill, or by the joint committee that has it: a joint committee's hearing is recorded
// under the chamber that had the bill then, and serves both
function isHeard(b, stages) {
  const [, joint] = b.committee?.match(/^Joint Committee on (.+)/) || [];
  const sent = joint ? b.history.findIndex((a) => a.text.startsWith(`Referred to ${joint}`)) : -1;
  return b.history.some(
    (a, i) => (a.chamber === b.chamber || (sent >= 0 && i > sent)) && HEARD.has(findStage(a.text, stages)),
  );
}
function findFinalStep(b, stages) {
  const conferred = b.history.some((a) => findStage(a.text, stages) === "conference");
  // a vote taken again after both chambers passed the bill
  if (b.status === "floor-vote" && !conferred) return b.chamber === b.bill[0] ? "first-floor" : "second-floor";
  if (b.status === "floor-vote") return "final-conference";
  if (b.status === "conference" || (b.status === "stopped" && findLastStage(b, stages) === "conference"))
    return "final-conference";
  return isVetoed(b) || isSigned(b) ? "final-governor" : "final-agree";
}
// Which step of the path a bill is waiting at, or stopped at: "first-hearing"
export function findPathStep(b, stages) {
  if (b.status === "law") return "final-law";
  if (b.status === "past-deadline") return "first-deadline";
  if (b.steps.second_chamber) return findFinalStep(b, stages);
  const part = b.steps.first_chamber ? "second" : "first";
  if (isInWaysAndMeans(b)) return `${part}-ways`;
  if (b.status === "committee-vote") return `${part}-vote`;
  if (b.status === "floor-vote") return `${part}-floor`;
  const stopped = b.status === "stopped";
  if (b.committee) return `${part}-${stopped && isHeard(b, stages) ? "vote" : "hearing"}`;
  return `${part}-${stopped && !isUnassigned(findLastStage(b, stages)) ? "floor" : "introduced"}`;
}

// Where a stopped bill stopped and what that means, in its group's words
export function formatStop(b, stages) {
  const [part, key] = findPathStep(b, stages).split("-");
  const [label, note] = PATH.find((p) => p.id === part).steps[key].stopped;
  return note ? `${label}. ${note}` : `${label}.`;
}

export function isFinished(b) {
  return ["law", "stopped"].includes(b.status);
}
// The Legislature has adjourned; the Governor can still have bills for weeks
export function isOver(bills, stages) {
  return bills.every(isFinished) || bills.some((b) => b.history.some((a) => findStage(a.text, stages) === "ended"));
}
// Stopped bills share one group during the session. After it each goes to the step where it stopped, unless another bill
// is still waiting there: a group's heading has to be true of all its bills
function buildStepGroups(bills, over, stages) {
  const waiting = new Set(bills.filter((b) => !isFinished(b)).map((b) => findPathStep(b, stages)));
  return Map.groupBy(bills, (b) => {
    const step = findPathStep(b, stages);
    return b.status === "stopped" && (!over || waiting.has(step)) ? "final-stopped" : step;
  });
}
function formatGroup(id, bills) {
  const [part, key] = id.split("-");
  const { name, steps, off } = PATH.find((p) => p.id === part);
  const { icon, waiting, stopped } = steps[key] || off[key];
  const [label, note] = (bills[0].status === "stopped" && stopped) || waiting;
  const heading = part === "final" || off[key] ? label : `${label}, ${name.toLowerCase()}`;
  return { heading, note, icon, quiet: key in off };
}

const WEEK = 7 * 24 * 3600 * 1000;
// A group per step that has bills, furthest along first. In a group: funding bills, then the soonest meeting, then the latest action
export function buildBillList({ session, refreshed, bills }, notes, stages, today) {
  const listed = bills.map((b) => {
    if (!STATUS[b.status]) throw new Error(`${b.bill}: unknown status ${b.status}`);
    return {
      ...b,
      next_meeting: getMeeting(b, today),
      funding: isFunding(notes, session, b),
      recent: Date.parse(refreshed) - Date.parse(b.last_action?.date) <= WEEK,
    };
  });
  const meets = (b) => b.next_meeting?.date || "9";
  const last = (b) => b.last_action?.date || "";
  listed.sort(
    (a, b) =>
      b.funding - a.funding ||
      meets(a).localeCompare(meets(b)) ||
      last(b).localeCompare(last(a)) ||
      a.bill.localeCompare(b.bill, "en", { numeric: true }),
  );
  const over = isOver(bills, stages);
  const at = buildStepGroups(listed, over, stages);
  const route = PATH.flatMap((p) => Object.keys(p.steps).map((k) => `${p.id}-${k}`)).reverse();
  const moving = route.filter((id) => id !== "final-law");
  const order = over ? ["final-law", ...moving, "first-deadline"] : [...moving, "first-deadline", "final-law"];
  return [...order, "final-stopped"]
    .filter((id) => at.has(id))
    .map((id) => ({ id, bills: at.get(id), ...formatGroup(id, at.get(id)) }));
}

// The numbers that sum up a session's groups: { n, icon, label } in the order they read, each
// with the icon of its step. A zero is left out, except for laws
export function computeTally(groups, stages) {
  const bills = groups.flatMap((g) => g.bills);
  const count = (id) => groups.find((g) => g.id === id)?.bills.length || 0;
  const law = count("final-law");
  const governor = count("final-governor");
  const hearing = bills.filter((b) => b.status === "hearing" && b.committee).length; // in any committee, Ways and Means too
  const vetoed = bills.filter((b) => b.status === "stopped" && isVetoed(b)).length;
  const open = bills.filter((b) => !isFinished(b)).length;
  const died = bills.filter(isDead).length;
  const facts = isOver(bills, stages)
    ? [
        { n: law, icon: "law", label: "became law" },
        { n: open, icon: "signed", label: "could still become law" },
        { n: vetoed, icon: "stop", label: "vetoed" },
        { n: died, icon: "stop", label: "died" },
      ]
    : [
        { n: law, icon: "law", label: "law so far" },
        { n: governor, icon: "signed", label: "with the Governor" },
        { n: hearing, icon: "hearing", label: "waiting for a hearing" },
        { n: count("first-deadline"), icon: "clock", label: "past the deadline" },
      ];
  return facts.filter((x, i) => !i || x.n);
}

// analysis/bills/<id>.md, our own text on a funding bill: a name, two cited sections and the numbers of related bills
export function parseBillText(file, text) {
  const [head, ...parts] = text.split(/^## /m);
  const sections = Object.fromEntries(
    parts.map((p) => [p.slice(0, p.indexOf("\n")).trim(), p.slice(p.indexOf("\n")).trim()]),
  );
  const { "In short": short, "What the bill does": detail, "Related bills": related = "", ...rest } = sections;
  const name = head.match(/^# (.+)$/m)?.[1];
  for (const [what, value] of Object.entries({ "# name": name, "## In short": short, "## What the bill does": detail }))
    if (!value) throw new Error(`${file}: no ${what}`);
  if (Object.keys(rest).length) throw new Error(`${file}: unknown section ${Object.keys(rest).join(", ")}`);
  return { name, short, detail, related: related.split(",").flatMap((n) => n.replace(/\s/g, "") || []) };
}

// Every file of them, by bill: { "2025R1-HB1": { name, ... } }
export function parseBillTexts(billTexts) {
  return Object.fromEntries(
    Object.entries(billTexts).map(([f, text]) => [f.slice(0, -3), parseBillText(`analysis/bills/${f}`, text)]),
  );
}

// Every session's bills in one list, the last to move first, for the pages that aren't a session's own: { id, session, b }
export function buildTrackedBills(billFiles, notes, today) {
  return Object.values(billFiles)
    .flatMap(({ session, bills }) =>
      bills.map((b) => ({
        id: `${session}-${b.bill}`,
        session,
        b: { ...b, next_meeting: getMeeting(b, today), funding: isFunding(notes, session, b) },
      })),
    )
    .sort((x, y) => (y.b.last_action?.date || "").localeCompare(x.b.last_action?.date || ""));
}

// The bills a legislator sponsored: { id, session, b, role }, school funding bills first
export function filterSponsoredBills(tracked, person) {
  const role = ({ chief, regular }, isPerson) =>
    (chief.some(isPerson) && "Chief sponsor") || (regular.some(isPerson) && "Sponsor");
  return tracked
    .map((t) => {
      const isPerson = (name) => !!findMember(name, t.session, [person]);
      return { ...t, role: role(t.b.sponsors, isPerson) };
    })
    .filter((t) => t.role)
    .sort((x, y) => y.b.funding - x.b.funding);
}

// A roll call on passing the bill itself, and not on a motion, such as one to send it back to a committee.
// The concurrence and conference stages also match refusals and appointments, so those need the words too
function isBillVote({ text }, stages) {
  return ["floor-passed", "floor-failed"].includes(findStage(text, stages)) || /\brepassed bill\b/.test(text);
}
// The votes a legislator took in these roll calls: { kind, and the roll call's other fields }
function filterCast(calls, isPerson) {
  return calls.flatMap(({ votes, ...call }) =>
    Object.entries(votes)
      .filter(([, names]) => names.some(isPerson))
      .map(([kind]) => ({ ...call, kind })),
  );
}
// Whether a legislator carried the bill to a floor vote: "Third reading. Carried by McIntire, Ruiz. Passed." Case
// matters: a motion is "carried by Voice Vote". tools/olis_bills.py reads the same names, and fails on an unknown one
function isCarrier({ history }, isPerson) {
  return history.some(({ chamber, text }) => {
    const names = text.match(/\bCarried by ([^.]+)\./)?.[1].split(", ") || [];
    return names.some((name) => isPerson(`${chamber === "H" ? "Rep" : "Sen"} ${name}`));
  });
}
// The bills a legislator voted on: { id, session, b, committee, floor, carried }, school funding bills first, then the
// newest vote. committee: each vote they took in a committee. floor: their last yes or no with the full House or
// Senate, or their absence if they never voted, or undefined
export function filterVotes(tracked, person, stages) {
  const getDate = ({ committee, floor }) => [...committee, floor].reduce((d, v) => (v?.date > d ? v.date : d), "");
  return tracked
    .map((t) => {
      const isPerson = (name) => !!findMember(name, t.session, [person]);
      const cast = filterCast(
        t.b.floor_votes.filter((v) => isBillVote(v, stages)),
        isPerson,
      );
      return {
        ...t,
        committee: filterCast(t.b.committee_votes, isPerson),
        floor: cast.findLast((v) => ["Aye", "Nay"].includes(v.kind)) || cast.at(-1),
        carried: isCarrier(t.b, isPerson),
      };
    })
    .filter((t) => t.committee.length || t.floor)
    .sort((x, y) => y.b.funding - x.b.funding || getDate(y).localeCompare(getDate(x)));
}
