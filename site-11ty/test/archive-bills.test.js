// The bills tracker's logic (src/_includes/archive/bills.js), on small fixtures worked out by hand
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildBillList,
  buildSponsorLine,
  buildStages,
  canVoteAgain,
  computeSteps,
  computeTally,
  filterMainActions,
  findActionIcon,
  findMember,
  findPathStep,
  formatDocumentName,
  formatMember,
  formatNext,
  formatOutcome,
  formatPill,
  formatSession,
  formatStop,
  formatWhere,
  getSessionLength,
  getSessionSlug,
  isSentTo,
  isSentToWaysAndMeans,
  parseBillText,
  sortDocuments,
} from "../src/_includes/archive/bills.js";

const NO_STEPS = { committee: null, first_chamber: null, second_chamber: null, governor: null };
const bill = (b) => ({
  bill: "HB1",
  catch_line: "Studies schools.",
  status: "hearing",
  chamber: "H",
  committee: null,
  subcommittee: null,
  last_action: { date: "2027-02-01", chamber: "H", text: "Referred to Education." },
  next_meeting: null,
  chapter: null,
  history: [],
  ...b,
  steps: { ...NO_STEPS, ...b.steps },
});
const stages = buildStages([
  { stage: "ended", pattern: "^(In committee|At (President's )?[Dd]esk) upon adjournment" },
  { stage: "governor", pattern: "^Governor |[Vv]eto" },
  { stage: "floor-failed", pattern: "Third reading.*Failed\\." },
  { stage: "floor-passed", pattern: "Third reading.*Passed\\." },
  { stage: "second-reading", pattern: "^Second reading" },
  { stage: "introduced", pattern: "^First reading" },
  { stage: "committee-report", pattern: "^(Minority )?Recommendation" },
  {
    stage: "referred",
    pattern:
      "^Referred to\\b|^Motion to ((re)?refer|withdraw)\\b.*carried|^(Subsequent referral|Referral) to\\b.*rescinded",
  },
  { stage: "hearing", pattern: "^Public Hearing held" },
  { stage: "conference", pattern: "conferees" },
  { stage: "signed-by-officers", pattern: "^(Speaker|President) signed" },
  { stage: "tabled", pattern: "^Motion to table carried" },
  { stage: "procedural", pattern: "^Carried over" },
]);
const acts = (...texts) => texts.map((text, i) => ({ date: `2027-02-0${i + 1}`, chamber: "H", text }));

describe("sessions", () => {
  it("names a regular session by its year and a special one by its number", () => {
    assert.equal(getSessionSlug("2025R1"), "2025");
    assert.equal(getSessionSlug("2027S1"), "2027s1");
    assert.equal(formatSession("2025R1"), "2025 session");
    assert.equal(formatSession("2027S2"), "2027 special session 2");
    assert.equal(formatSession("2025I1"), "2025-26 interim");
  });
  it("tells a long session from a short one by its year, and gives a special session no limit", () => {
    assert.deepEqual(getSessionLength("2025R1"), { name: "long", days: 160 });
    assert.deepEqual(getSessionLength("2026R1"), { name: "short", days: 35 });
    assert.equal(getSessionLength("2027S2"), null);
  });
});

describe("computeTally: a session's numbers", () => {
  const steps = { committee: "2027-02-24", first_chamber: "2027-03-01", second_chamber: "2027-05-01" };
  const committee = "House Committee on Education";
  const law = bill({ status: "law", steps });
  const signed = bill({
    status: "passed-both",
    chamber: null,
    steps,
    history: acts("Speaker signed.", "President signed."),
  });
  const vetoed = bill({ status: "stopped", chamber: null, steps, history: acts("Governor vetoed.") });
  const waiting = bill({ committee });
  const late = bill({ status: "past-deadline", committee });
  const second = bill({ committee, chamber: "S", steps: { committee: "2027-02-24", first_chamber: "2027-03-01" } });
  const ended = bill({ status: "stopped", committee, history: acts("In committee upon adjournment.") });
  const tally = (...bills) => {
    const file = { session: "2027R1", refreshed: "2027-06-12", bills };
    return computeTally(buildBillList(file, [], stages, "2027-06-12"), stages).map((x) => `${x.n} ${x.label}`);
  };
  it("counts during a session how many are law, with the Governor, waiting for a hearing and past the deadline", () =>
    assert.deepEqual(tally(law, signed, waiting, second, late, vetoed), [
      "1 law so far",
      "1 with the Governor",
      "2 waiting for a hearing",
      "1 past the deadline",
    ]));
  it("counts a bill waiting for a hearing in Ways and Means, but not one it has heard", () => {
    const there = { committee: "Joint Committee on Ways and Means" };
    assert.deepEqual(tally(waiting, bill(there), bill({ ...there, status: "committee-vote" })), [
      "0 law so far",
      "2 waiting for a hearing",
    ]);
  });
  it("counts after it how many became law, were vetoed and died, which add up to all of them", () =>
    assert.deepEqual(tally(law, vetoed, ended, ended), ["1 became law", "1 vetoed", "2 died"]));
  it("counts the bills the Governor still has once the Legislature adjourns", () =>
    assert.deepEqual(tally(law, signed, ended), ["1 became law", "1 could still become law", "1 died"]));
  it("leaves out a zero, except for laws", () => assert.deepEqual(tally(ended), ["0 became law", "1 died"]));
});

describe("computeSteps: a step for Ways and Means, only on a bill sent there", () => {
  const JWM = "Joint Committee on Ways and Means";
  const track = (b) => computeSteps(bill(b), stages).map((s) => [s.name, s.state, s.date].filter(Boolean).join(" "));
  const sent = ["Referred to Education.", "Recommendation: Do pass.", "Referred to Ways and Means."]; // Feb. 1, 2 and 3
  const steps = { committee: "2027-02-02" };
  it("follows Committee, which is done, while Ways and Means has the bill or when it dies there", () => {
    const rest = ["House todo", "Senate todo", "Governor todo"];
    const there = { committee: JWM, steps, history: acts(...sent) };
    assert.deepEqual(track(there), ["Committee done 2027-02-02", "Ways and Means now", ...rest]);
    assert.deepEqual(track({ ...there, status: "stopped" }), [
      "Committee done 2027-02-02",
      "Ways and Means stop",
      ...rest,
    ]);
  });
  it("is left out when a referral is only planned", () =>
    assert.deepEqual(
      track({
        committee: "House Committee on Education",
        history: acts("Referred to Education with subsequent referral to Ways and Means."),
      }),
      ["Committee now", "House todo", "Senate todo", "Governor todo"],
    ));
  it("is done, with the date Ways and Means sent the bill on, once it's on the floor", () =>
    assert.deepEqual(
      track({ status: "floor-vote", steps, history: acts(...sent, "Work Session held.", "Recommendation: Do pass.") }),
      ["Committee done 2027-02-02", "Ways and Means done 2027-02-05", "House now", "Senate todo", "Governor todo"],
    ));
  it("takes Committee's place on a bill no other committee had, as SB 5516 (2025)", () => {
    const history = acts("First reading. Referred to Speaker's desk.", "Referred to Ways and Means.");
    assert.deepEqual(track({ committee: JWM, history }), [
      "Ways and Means now",
      "House todo",
      "Senate todo",
      "Governor todo",
    ]);
  });
  it("marks the first visit only: a second one is part of the second chamber's step", () => {
    const history = [
      ...acts(...sent, "Recommendation: Do pass.", "Third reading. Passed."),
      { date: "2027-03-02", chamber: "S", text: "Referred to Ways and Means." },
    ];
    const b = { chamber: "S", committee: JWM, steps: { ...steps, first_chamber: "2027-02-05" }, history };
    assert.deepEqual(track(b), [
      "Committee done 2027-02-02",
      "Ways and Means done 2027-02-04",
      "House done 2027-02-05",
      "Senate now",
      "Governor todo",
    ]);
  });
  it("comes after the first chamber on a bill first sent there by the second, as SB 819 (2023)", () => {
    const history = [
      ...acts("Referred to Education.", "Recommendation: Do pass.", "Third reading. Passed."),
      { date: "2027-03-02", chamber: "S", text: "Referred to Ways and Means." },
    ];
    const b = { chamber: "S", committee: JWM, steps: { ...steps, first_chamber: "2027-02-03" }, history };
    assert.deepEqual(track(b), [
      "Committee done 2027-02-02",
      "House done 2027-02-03",
      "Ways and Means now",
      "Senate todo",
      "Governor todo",
    ]);
  });
  it("is done while a later committee has the bill", () =>
    assert.deepEqual(
      track({
        committee: "House Committee on Rules",
        steps,
        history: acts(...sent, "Recommendation: Do pass.", "Motion to rerefer to Committee on Rules carried."),
      }),
      ["Committee now", "Ways and Means done 2027-02-04", "House todo", "Senate todo", "Governor todo"],
    ));
  it("keeps Committee on a budget bill that goes on to another committee", () =>
    assert.deepEqual(
      track({
        committee: "House Committee on Rules",
        steps,
        history: acts("Referred to Ways and Means.", "Recommendation: Do pass.", "Referred to Rules."),
      }),
      ["Committee now", "Ways and Means done 2027-02-02", "House todo", "Senate todo", "Governor todo"],
    ));
  it("goes when the bill is pulled out before Ways and Means sends it on", () => {
    const history = acts(...sent, "Referral to Ways and Means rescinded. Referred to Education.");
    assert.deepEqual(track({ committee: "House Committee on Education", steps, history }), [
      "Committee now",
      "House todo",
      "Senate todo",
      "Governor todo",
    ]);
    // a later committee's report isn't Ways and Means' own
    const later = [...history, { date: "2027-02-20", chamber: "H", text: "Recommendation: Do pass." }];
    assert.deepEqual(track({ status: "floor-vote", steps, history: later }), [
      "Committee done 2027-02-02",
      "House now",
      "Senate todo",
      "Governor todo",
    ]);
  });
  it("takes Committee's place when the first committee never sent the bill on", () =>
    assert.deepEqual(
      track({
        committee: JWM,
        history: acts("Referred to Education.", "Referred to Ways and Means by order of Speaker."),
      }),
      ["Ways and Means now", "House todo", "Senate todo", "Governor todo"],
    ));
  it("comes back when the bill is sent there again", () => {
    const again = acts(...sent, "Motion to withdraw from Ways and Means carried.", "Referred to Ways and Means.");
    const rest = ["Senate todo", "Governor todo"];
    assert.deepEqual(track({ committee: JWM, steps, history: again }).slice(0, 2), [
      "Committee done 2027-02-02",
      "Ways and Means now",
    ]);
    const report = { date: "2027-02-20", chamber: "H", text: "Recommendation: Do pass." };
    assert.deepEqual(track({ status: "floor-vote", steps, history: [...again, report] }), [
      "Committee done 2027-02-02",
      "Ways and Means done 2027-02-20",
      "House now",
      ...rest,
    ]);
  });
  it("counts only another committee's own report as Committee's: not a minority report or a second one", () => {
    const only = ["Ways and Means done 2027-02-02", "House now", "Senate todo", "Governor todo"];
    const direct = ["Referred to Ways and Means.", "Recommendation: Do pass."];
    for (const more of [
      ["Minority Recommendation: Do pass."],
      ["Referred to Ways and Means.", "Recommendation: Do pass."],
    ])
      assert.deepEqual(track({ status: "floor-vote", steps, history: acts(...direct, ...more) }), only);
  });
  it("is done, undated, when the clerks entered no report before the floor", () =>
    assert.deepEqual(track({ status: "floor-vote", history: acts("Referred to Ways and Means.", "Second reading.") }), [
      "Ways and Means done",
      "House now",
      "Senate todo",
      "Governor todo",
    ]));
  it("stays through the end of a later referral that was only planned", () =>
    assert.deepEqual(
      track({
        status: "floor-vote",
        steps,
        history: acts(...sent, "Subsequent referral to Revenue rescinded.", "Recommendation: Do pass."),
      })[1],
      "Ways and Means done 2027-02-05",
    ));
  it("shows from the report that sends the bill there, before the referral has its own entry", () =>
    assert.deepEqual(
      track({
        committee: JWM,
        steps,
        history: acts("Referred to Education.", "Recommendation: Do pass and be referred to Ways and Means."),
      }),
      ["Committee done 2027-02-02", "Ways and Means now", "House todo", "Senate todo", "Governor todo"],
    ));
});

describe("computeSteps: the four steps in the order the bill travels", () => {
  const states = (b) => computeSteps(bill(b), stages).map((s) => s.state);
  it("starts a Senate bill in the Senate", () =>
    assert.deepEqual(
      computeSteps(bill({ bill: "SB9", chamber: "S" }), stages).map((s) => s.name),
      ["Committee", "Senate", "House", "Governor"],
    ));
  it("stays at the committee step while a second committee has the bill", () =>
    assert.deepEqual(states({ committee: "House Committee on Revenue", steps: { committee: "2027-02-24" } }), [
      "now",
      "todo",
      "todo",
      "todo",
    ]));
  it("moves to the first chamber once the bill is on its floor", () => {
    assert.deepEqual(states({ status: "floor-vote", steps: { committee: "2027-02-24" } }), [
      "done",
      "now",
      "todo",
      "todo",
    ]);
    // withdrawn from a committee by a floor motion: no committee date
    assert.deepEqual(states({ status: "floor-vote" }), ["done", "now", "todo", "todo"]);
  });
  it("is at the second chamber from its first reading there through a conference committee", () => {
    const steps = { committee: "2027-02-24", first_chamber: "2027-03-01" };
    assert.deepEqual(states({ chamber: "S", steps }), ["done", "done", "now", "todo"]);
    assert.deepEqual(
      states({ status: "conference", chamber: null, steps: { ...steps, second_chamber: "2027-05-01" } }),
      ["done", "done", "now", "todo"],
    );
  });
  it("is at the Governor once both chambers passed it and their leaders signed it, and done when it's law", () => {
    const steps = { committee: "2027-02-24", first_chamber: "2027-03-01", second_chamber: "2027-05-01" };
    const signed = acts("Speaker signed.", "President signed.");
    assert.deepEqual(states({ status: "passed-both", steps, history: signed }), ["done", "done", "done", "now"]);
    // not signed yet: the first chamber may still have to agree
    assert.deepEqual(states({ status: "passed-both", steps }), ["done", "done", "done", "todo"]);
    assert.deepEqual(states({ status: "law", steps }), ["done", "done", "done", "done"]);
    assert.deepEqual(states({ status: "stopped", chamber: null, steps, history: acts("Governor vetoed.") }), [
      "done",
      "done",
      "done",
      "stop",
    ]);
  });
  it("keeps both chambers done and the Governor not reached when the two never agreed on a text, as HB 2670 (2025)", () => {
    const steps = { committee: "2027-02-24", first_chamber: "2027-03-01", second_chamber: "2027-05-01" };
    const history = acts("Third reading. Passed.", "Motion to table carried. Tabled.");
    assert.deepEqual(states({ status: "stopped", chamber: null, steps, history }), ["done", "done", "done", "todo"]);
  });
  it("stops a bill pulled out of committee at the floor it died on, and one never assigned at the committee step", () => {
    const history = acts("Referred to Education.", "Second reading.", "Third reading. Failed.");
    assert.deepEqual(states({ status: "stopped", history }), ["done", "stop", "todo", "todo"]);
    const desk = acts("First reading.", "At Desk upon adjournment.");
    assert.deepEqual(states({ status: "stopped", history: desk }), ["stop", "todo", "todo", "todo"]);
  });
  it("marks where a bill stopped or passed the deadline", () => {
    assert.equal(states({ status: "stopped", committee: "House Committee on Education" })[0], "stop");
    assert.equal(states({ status: "past-deadline" })[0], "late");
    // failed on the first chamber's floor: no committee has it any more
    assert.deepEqual(states({ status: "stopped", steps: { committee: "2027-02-24" } }), [
      "done",
      "stop",
      "todo",
      "todo",
    ]);
  });
  it("dates only the steps that are done", () =>
    assert.deepEqual(
      computeSteps(bill({ committee: "House Committee on Revenue", steps: { committee: "2027-02-24" } }), stages).map(
        (s) => s.date,
      ),
      ["", "", "", ""],
    ));
});

it("formatStop: says where a bill died and what that means", () => {
  const stop = (b) => formatStop(bill({ status: "stopped", ...b }), stages);
  const committee = "House Committee on Education";
  assert.match(
    stop({ committee, history: acts("In committee upon adjournment.") }),
    /^Died without a hearing\. Assigned/,
  );
  assert.match(stop({ committee, history: acts("Public Hearing held.") }), /^Heard, but died in committee\. /);
  assert.match(stop({ committee: "Joint Committee on Ways and Means" }), /^Died in Ways and Means\. Sent to/);
  const steps = { committee: "2027-02-24", first_chamber: "2027-03-01", second_chamber: "2027-05-01" };
  assert.equal(stop({ steps, history: acts("Governor vetoed.") }), "Vetoed by the Governor.");
});

it("formatPill: a bill that died and one the Governor vetoed have their own word", () => {
  const pill = (b) => formatPill(bill(b), stages);
  assert.equal(pill({ status: "stopped", history: acts("In committee upon adjournment.") }), "Died");
  assert.equal(pill({ status: "stopped", history: acts("Governor vetoed.") }), "Vetoed");
  // the chamber can vote again, as it did on SB 726 (2025), so a lost vote alone isn't called a death
  const failed = ["Third reading. Failed.", "Bowman served notice of possible reconsideration."];
  assert.equal(pill({ status: "stopped", history: acts(...failed) }), "Voted down");
  assert.equal(pill({ status: "past-deadline" }), "Past the deadline");
});

it("canVoteAgain: only after a notice, until a motion to reconsider fails or the session ends", () => {
  const FAILED = "Third reading. Failed.";
  const NOTICE = "Bowman served notice of possible reconsideration.";
  const can = (over, ...texts) => canVoteAgain(bill({ status: "stopped", history: acts(...texts) }), over, stages);
  assert.equal(can(false, FAILED, NOTICE), true);
  assert.equal(can(true, FAILED, NOTICE), false);
  assert.equal(can(false, FAILED), false); // SB 233 (2025): no notice, and no second vote
  assert.equal(can(false, FAILED, NOTICE, "Motion to reconsider failed."), false);
  assert.equal(can(false, NOTICE, FAILED), false); // the notice was about an earlier vote
});

it("isSentToWaysAndMeans: counts a referral there, not a plan for one, a committee's advice or a failed motion", () => {
  const sent = (...texts) => isSentToWaysAndMeans(bill({ history: acts(...texts) }));
  for (const text of [
    "Referred to Ways and Means.",
    "Referred to Ways and Means by prior reference.",
    "First reading. Referred to Ways and Means Committee.",
    "Motion to refer to Ways and Means carried. Referred.",
    "Motion to rerefer to Committee on Ways and Means carried.",
  ])
    assert.equal(sent("Referred to Education.", text, "Third reading. Passed."), true, text);
  for (const text of [
    "Referred to Education with subsequent referral to Ways and Means.",
    "Referred to Education, then Ways and Means.",
    "Referred to Revenue by prior reference and then Ways and Means .",
    "Recommendation: Do pass and be referred to Ways and Means by prior reference.",
    "Subsequent referral to Ways and Means rescinded by order of the Speaker.",
    "Motion to refer to Ways and Means failed.",
  ])
    assert.equal(sent(text), false, text);
});

describe("isSentTo", () => {
  const sent = (code, chamber, text) => isSentTo(bill({ history: [{ date: "2025-02-01", chamber, text }] }), code);
  it("tells the two chambers' committees of one name apart", () => {
    assert.equal(sent("HED", "H", "Referred to Education."), true);
    assert.equal(sent("SED", "H", "Referred to Education."), false);
    assert.equal(sent("SED", "S", "Referred to Education, then Ways and Means."), true);
    assert.equal(sent("HREV", "H", "Referred to Revenue."), true);
    assert.equal(sent("SFR", "S", "Referred to Finance and Revenue."), true);
  });
  it("knows the House committee's 2027 name, and a Ways and Means subcommittee", () => {
    assert.equal(sent("HED", "H", "Referred to P-12 Education."), true);
    assert.equal(sent("JWMED", "S", "Assigned to Subcommittee On Education."), true);
    assert.equal(sent("JWMED", "S", "Assigned to Subcommittee On Natural Resources."), false);
  });
  it("throws on a committee it has no wording for", () =>
    assert.throws(() => sent("XX", "H", ""), /committee XX: add/));
});

describe("formatWhere", () => {
  const where = (b) => formatWhere(bill(b), "2027R1", stages);
  it("names the committee and its subcommittee", () => {
    assert.equal(where({ committee: "House Committee on Education" }), "House Committee on Education");
    assert.equal(
      where({ committee: "Joint Committee on Ways and Means", subcommittee: "Joint Subcommittee on Education" }),
      "Joint Committee on Ways and Means, Subcommittee on Education",
    );
  });
  it("says a bill has no committee yet", () => assert.equal(where({}), "House, not assigned to a committee"));
  it("says which floor a bill is on", () =>
    assert.equal(where({ status: "floor-vote", chamber: "S" }), "Senate floor"));
  it("gives a law its chapter", () => {
    assert.equal(where({ status: "law", chapter: "422" }), "Chapter 422, Oregon Laws 2027");
    assert.equal(where({ status: "law" }), "Law, chapter number not posted yet");
  });
  it("says how a bill outside committee stopped", () => {
    const stopped = (chamber, ...texts) => where({ status: "stopped", chamber, history: acts(...texts) });
    assert.equal(stopped(null, "Governor vetoed.", "Motion to table carried. Tabled."), "Vetoed by the Governor");
    assert.equal(
      stopped(null, "Third reading. Passed.", "Motion to table carried. Tabled."),
      "Tabled on the House floor",
    );
    assert.equal(
      stopped("H", "Second reading.", "Third reading. Failed.", "Carried over."),
      "Voted down on the House floor",
    );
    assert.equal(stopped("H", "Second reading.", "Carried over.", "At Desk upon adjournment."), "House floor");
    assert.equal(
      stopped("S", "First reading.", "At President's desk upon adjournment."),
      "Senate, not assigned to a committee",
    );
  });
});

it("formatOutcome: says how a bill ended, or that it hasn't", () => {
  const veto = [{ date: "2025-08-01", chamber: "H", text: "Governor vetoed." }];
  assert.deepEqual(
    [{ status: "law" }, { status: "stopped", history: veto }, { status: "stopped" }, { status: "hearing" }].map((b) =>
      formatOutcome(bill(b)),
    ),
    ["became law", "was vetoed", "didn't become law", "hasn't become law yet"],
  );
});

describe("formatNext", () => {
  it("says what's left for a bill both chambers passed: agreement, then the Governor once both officers signed", () => {
    const next = (...texts) => formatNext(bill({ status: "passed-both", history: acts(...texts) }), "2027-06-10");
    assert.match(next("Speaker signed."), /^If the second chamber changed/);
    assert.match(next("Speaker signed.", "President signed."), /^The Governor can sign it/);
  });
  const meeting = { date: "2027-02-03T13:00", committee: "House Committee on Education", type: "Public Hearing" };
  it("puts a scheduled meeting first, with its day and time", () =>
    assert.match(
      formatNext(bill({ next_meeting: meeting }), "2027-02-03"),
      /^Public hearing Feb\. 3, 2027, at 1 p\.m\., House Committee on Education\. /,
    ));
  it("drops a meeting that has passed", () =>
    assert.doesNotMatch(formatNext(bill({ next_meeting: meeting }), "2027-02-04"), /Public hearing Feb/));
});

describe("members", () => {
  const seat = (session, label) => ({ session, label });
  const people = [
    { id: "ruiz", seats: [seat("2025R1", "Rep Ruiz")] },
    { id: "linthicumd", seats: [seat("2023R1", "Sen Linthicum")] },
    { id: "linthicumdi", seats: [seat("2025R1", "Sen Linthicum")] },
    { id: "nerona", seats: [seat("2023R1", "Rep Neron"), seat("2025R1", "Sen Neron Misslin")] },
    { id: "kotek", seats: [] },
  ];
  const id = (name, session) => findMember(name, session, people)?.id;
  it("finds who had that name in that session", () => {
    assert.equal(id("Rep Ruiz", "2025R1"), "ruiz");
    assert.equal(id("Rep Ruiz", "2023R1"), undefined);
    assert.equal(id("Sen Ruiz", "2025R1"), undefined);
    assert.equal(id("Sen Linthicum", "2023R1"), "linthicumd");
    assert.equal(id("Sen Linthicum", "2025R1"), "linthicumdi");
    assert.equal(id("Rep Neron", "2023R1"), id("Sen Neron Misslin", "2025R1"));
  });
  it("writes a name the way the site does", () => {
    assert.equal(formatMember("Rep Nguyen H"), "Rep. H. Nguyen");
    assert.equal(formatMember("Sen Smith DB"), "Sen. D.B. Smith");
    assert.equal(formatMember("Sen Manning Jr"), "Sen. Manning Jr.");
    assert.equal(formatMember("Rep Speaker Fahey"), "Rep. Fahey");
    assert.equal(formatMember("House Committee on Education"), "House Committee on Education");
  });
});

describe("documents", () => {
  it("says which version of the bill each one is about", () => {
    assert.equal(formatDocumentName("Introduced"), "Bill as introduced");
    assert.equal(formatDocumentName("B-Engrossed"), "Bill as amended (B-Engrossed)");
    assert.equal(formatDocumentName("Enrolled"), "Bill as passed (Enrolled)");
    assert.equal(formatDocumentName("Staff Measure Summary ()"), "Staff Measure Summary");
    assert.equal(
      formatDocumentName("Fiscal Impact Statement (INTRO)"),
      "Fiscal Impact Statement on the introduced bill",
    );
    assert.equal(formatDocumentName("Budget Report (A)"), "Budget Report on the A version");
    assert.equal(formatDocumentName("House Amendments to Introduced"), "House Amendments to Introduced");
    assert.equal(formatDocumentName("Minority Report A-Engrossed"), "Minority Report A-Engrossed");
  });
  it("puts the bill's texts first, in the order they were written, and encodes spaces", () => {
    const docs = ["A-Engrossed", "Enrolled", "House Amendments to Introduced", "Introduced", "Budget Report (A)"].map(
      (name) => ({
        name,
        url: `https://o/${name}`,
      }),
    );
    assert.deepEqual(
      sortDocuments(docs).map((d) => d.name),
      ["Introduced", "A-Engrossed", "Enrolled", "House Amendments to Introduced", "Budget Report (A)"],
    );
    assert.equal(sortDocuments(docs)[3].url, "https://o/House%20Amendments%20to%20Introduced");
  });
});

describe("filterMainActions", () => {
  it("keeps the steps and drops calendar entries", () =>
    assert.deepEqual(
      filterMainActions(
        acts("First reading.", "Second reading.", "Carried over.", "Third reading. Passed."),
        stages,
      ).map((a) => a.text),
      ["First reading.", "Third reading. Passed."],
    ));
});

describe("findActionIcon", () => {
  const icon = (text) => findActionIcon(text, stages);
  it("gives an action its step's icon", () =>
    assert.deepEqual(
      ["Public Hearing held.", "Recommendation: Do pass.", "Third reading. Passed.", "Governor signed."].map(icon),
      ["hearing", "committee", "capitol", "signed"],
    ));
  it("marks a veto and the end of the session as stops", () =>
    assert.deepEqual(["Governor vetoed.", "Veto sustained.", "In committee upon adjournment."].map(icon), [
      "stop",
      "stop",
      "stop",
    ]));
  it("has none for a reading or a referral", () =>
    assert.deepEqual(["First reading.", "Referred to Education."].map(icon), [undefined, undefined]));
});

describe("findPathStep: where a bill sits on the path", () => {
  const at = (b) => findPathStep(bill(b), stages);
  const committee = "House Committee on Education";
  const one = { committee: "2027-02-24", first_chamber: "2027-03-01" };
  const two = { ...one, second_chamber: "2027-05-01" };
  it("follows a moving bill's status, in the chamber it has reached", () => {
    assert.equal(at({}), "first-introduced");
    assert.equal(at({ committee }), "first-hearing");
    assert.equal(at({ status: "committee-vote", committee }), "first-vote");
    assert.equal(at({ status: "past-deadline", committee }), "first-deadline");
    assert.equal(at({ chamber: "S", steps: one }), "second-introduced");
    assert.equal(at({ status: "floor-vote", chamber: "S", steps: one }), "second-floor");
    assert.equal(at({ status: "conference", chamber: null, steps: two }), "final-conference");
    assert.equal(at({ status: "law", steps: two }), "final-law");
    // a vote to be taken again after both chambers passed the bill
    const again = { status: "floor-vote", chamber: "H", steps: two };
    assert.equal(at({ ...again, steps: { ...two, first_chamber: null } }), "first-floor");
    assert.equal(at({ ...again, chamber: "S" }), "second-floor");
    assert.equal(at({ ...again, history: acts("House conferees appointed.") }), "final-conference");
  });
  it("gives Ways and Means its own step in each chamber, whether the bill waits or died there", () => {
    const there = { committee: "Joint Committee on Ways and Means" };
    assert.equal(at(there), "first-ways");
    assert.equal(at({ ...there, status: "committee-vote" }), "first-ways");
    assert.equal(at({ ...there, status: "stopped", history: acts("Public Hearing held.") }), "first-ways");
    assert.equal(at({ ...there, chamber: "S", steps: one }), "second-ways");
  });
  it("sends a bill to the Governor once both presiding officers have signed it", () => {
    const passed = { status: "passed-both", chamber: null, steps: two };
    assert.equal(at({ ...passed, history: acts("Third reading. Passed.", "Speaker signed.") }), "final-agree");
    assert.equal(at({ ...passed, history: acts("Speaker signed.", "President signed.") }), "final-governor");
  });
  it("puts a stopped bill where it stopped", () => {
    const stopped = (b) => at({ status: "stopped", ...b });
    const heard = acts("Referred to Education.", "Public Hearing held.", "In committee upon adjournment.");
    assert.equal(stopped({ committee, history: acts("Referred to Education.") }), "first-hearing");
    assert.equal(stopped({ committee, history: heard }), "first-vote");
    // heard in the House, but not in the Senate, where it stopped
    assert.equal(stopped({ chamber: "S", committee, steps: one, history: heard }), "second-hearing");
    // a joint committee's hearing in the first chamber serves the second too, but another committee's doesn't
    const joint = { chamber: "S", committee: "Joint Committee on Public Education Appropriation", steps: one };
    const sent = "Referred to Public Education Appropriation.";
    assert.equal(stopped({ ...joint, history: acts(sent, "Public Hearing held.", sent) }), "second-vote");
    assert.equal(stopped({ ...joint, history: acts("Public Hearing held.", sent) }), "second-hearing");
    assert.equal(stopped({ history: acts("First reading.", "At Desk upon adjournment.") }), "first-introduced");
    assert.equal(stopped({ history: acts("Third reading. Failed.") }), "first-floor");
    const both = { chamber: null, steps: two };
    assert.equal(stopped({ ...both, history: acts("House conferees appointed.") }), "final-conference");
    assert.equal(stopped({ ...both, history: acts("Motion to table carried. Tabled.") }), "final-agree");
    assert.equal(stopped({ ...both, history: acts("Governor vetoed.") }), "final-governor");
  });
});

describe("buildBillList", () => {
  const file = {
    session: "2027R1",
    refreshed: "2027-02-10",
    first_chamber_deadline: null,
    bills: [
      bill({ bill: "HB1", last_action: { date: "2027-02-03", text: "x" } }),
      bill({ bill: "HB2", last_action: { date: "2027-02-02", text: "x" } }),
      bill({ bill: "HB3", next_meeting: { date: "2027-02-20T08:00", committee: "c", type: "Work Session" } }),
      bill({ bill: "HB4", next_meeting: { date: "2027-02-12T08:00", committee: "c", type: "Work Session" } }),
      bill({ bill: "HB5", catch_line: "Raises the State School Fund." }),
      bill({ bill: "SB6", status: "law" }),
      bill({
        bill: "SB7",
        status: "floor-vote",
        next_meeting: { date: "2027-02-09T08:00", committee: "c", type: "Work Session" },
      }),
    ],
  };
  const list = buildBillList(file, [{ id: "2027R1-HB2", mechanisms: "", school_funding: "yes" }], stages, "2027-02-10");
  const ids = (id) => list.find((g) => g.id === id)?.bills.map((b) => b.bill);
  it("orders groups by how far along they are, leaving out empty ones", () =>
    assert.deepEqual(
      list.map((g) => g.id),
      ["first-floor", "first-introduced", "final-law"],
    ));
  it("puts law first once the session is over, and names where the rest died", () => {
    const bills = [bill({ status: "stopped" }), bill({ bill: "HB2", status: "law" })];
    assert.deepEqual(
      buildBillList({ ...file, bills }, [], stages, "2027-07-10").map((g) => g.heading),
      ["Became law", "Died before reaching a committee, first chamber"],
    );
  });
  it("groups stopped bills together during the session, and by step once the Legislature adjourns", () => {
    const steps = { committee: "2027-02-24", first_chamber: "2027-03-01", second_chamber: "2027-05-01" };
    const passed = bill({ bill: "HB2", status: "passed-both", chamber: null, steps });
    const vetoed = bill({ bill: "HB3", status: "stopped", chamber: null, steps, history: acts("Governor vetoed.") });
    const build = (...bills) =>
      buildBillList({ ...file, bills }, [], stages, "2027-07-10").map((g) => [g.id, ...g.bills.map((b) => b.bill)]);
    const committee = "House Committee on Education";
    const failed = bill({ status: "stopped", committee, history: acts("Referred to Education.") });
    assert.deepEqual(build(passed, vetoed, failed), [
      ["final-agree", "HB2"],
      ["final-stopped", "HB1", "HB3"],
    ]);
    // adjourned, with a bill the Governor may still sign
    const ended = { ...failed, history: acts("Referred to Education.", "In committee upon adjournment.") };
    assert.deepEqual(build(passed, vetoed, ended), [
      ["final-governor", "HB3"],
      ["final-agree", "HB2"],
      ["first-hearing", "HB1"],
    ]);
    // a bill the records never closed still waits where HB1 stopped, so HB1 can't go under its heading
    const open = bill({ bill: "HB4", committee });
    assert.deepEqual(build(open, ended), [
      ["first-hearing", "HB4"],
      ["final-stopped", "HB1"],
    ]);
  });
  it("lists funding bills first, then the soonest meeting, then the latest action", () =>
    assert.deepEqual(ids("first-introduced"), ["HB2", "HB5", "HB4", "HB3", "HB1"]));
  it("marks a bill whose last action is in the week before the refresh", () =>
    assert.deepEqual(
      list.flatMap((g) => g.bills.filter((b) => b.recent).map((b) => b.bill)),
      ["HB1"],
    ));
  it("drops a meeting that has passed", () => assert.equal(list[0].bills[0].next_meeting, null));
  it("stops on a status it has no group for", () =>
    assert.throws(
      () => buildBillList({ ...file, bills: [bill({ status: "new" })] }, [], stages, "2027-02-10"),
      /HB1: .*new/,
    ));
});

describe("parseBillText", () => {
  const text =
    "# Remove the cap\n\n## In short\n\nIt would.\n\n## What the bill does\n\n- A\n- B\n\n## Related bills\n\nHB 2587, SB 317\n";
  it("reads the name, both sections and the related bills", () =>
    assert.deepEqual(parseBillText("x.md", text), {
      name: "Remove the cap",
      short: "It would.",
      detail: "- A\n- B",
      related: ["HB2587", "SB317"],
    }));
  it("stops on a missing or unknown section", () => {
    assert.throws(() => parseBillText("x.md", "# N\n\n## In short\n\nA\n"), /x\.md.*What the bill does/);
    assert.throws(() => parseBillText("x.md", `${text}\n## History\n\nB\n`), /x\.md.*History/);
  });
});

describe("the sponsors on a bill's row", () => {
  const seat = (last, party) => ({ id: last, seats: [{ session: "2025R1", label: `Rep ${last}`, party }] });
  const people = [seat("Ash", "D"), seat("Birch", "D"), seat("Cedar", "D"), seat("Doe", "R"), seat("Elm", "D")];
  const line = (chief, regular = []) => {
    const built = buildSponsorLine({ chief, regular }, "2025R1", people);
    return built && { ...built, text: built.text.replaceAll("\u00a0", " ") };
  };
  const reps = (...names) => names.map((n) => `Rep ${n}`);

  it("names up to three chief sponsors with party, then counts the others and keeps their names for the search", () => {
    assert.deepEqual(line(reps("Ash", "Birch", "Doe"), reps("Elm", "Cedar")), {
      text: "Chief sponsors: Rep. Ash (D), Rep. Birch (D), Rep. Doe (R)",
      others: "2 other sponsors",
      hidden: "Rep. Elm, Rep. Cedar",
    });
    assert.deepEqual(line(reps("Doe"), reps("Elm")), {
      text: "Chief sponsor: Rep. Doe (R)",
      others: "1 other sponsor",
      hidden: "Rep. Elm",
    });
  });
  it("says the parties of the chief sponsors it leaves out, so a bill with both doesn't read as one party's", () =>
    assert.deepEqual(line(reps("Ash", "Birch", "Cedar", "Doe", "Elm")), {
      text: "Chief sponsors: Rep. Ash (D), Rep. Birch (D), Rep. Cedar (D) and 2 more (1 D, 1 R)",
      others: "",
      hidden: "Rep. Doe, Rep. Elm",
    }));
  it("keeps a name and its party on one line", () =>
    assert.equal(
      buildSponsorLine({ chief: reps("Ash"), regular: [] }, "2025R1", people).text,
      "Chief sponsor: Rep.\u00a0Ash\u00a0(D)",
    ));
  it("names a committee without a party, as the sponsor of a bill with no chief sponsor", () =>
    assert.equal(line([], ["House Committee on Rules"]).text, "Sponsor: House Committee on Rules"));
  it("gives no party for a name with no seat in that session", () =>
    assert.equal(
      buildSponsorLine({ chief: ["Rep Ash"], regular: [] }, "2023R1", people).text,
      "Chief sponsor: Rep. Ash",
    ));
  it("is empty for a bill with no sponsor in the records", () => assert.equal(line([]), null));
});
