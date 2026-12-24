# A research issue plans the page: the takeaway and the questions it answers, before research starts

Status: accepted (2026-12-24, PR #593)

## Context
[20261224-1921-topic-pages-open-for-a-newcomer.md](20261224-1921-topic-pages-open-for-a-newcomer.md) makes a page open
with what a parent new to the subject should take away, but nothing decided what that is until the page was written. An
issue already held one question, the expected answers and when it's done. The maintainer wants the most important thing
for a reader, and the page's structure, known when the issue is created.

## Decision
A research issue about a topic page has a `Takeaway:`, written as a question, and `Page questions:`, the questions the
page answers in a newcomer's order (`RESEARCH.md`, "An issue body holds"). Whoever opens the issue drafts them and the
maintainer confirms them by adding `next`. The run plans the page from them, and the page editor compares the finished
page with them after its cold read. The evidence wins: a run that finds the plan wrong changes it and says why in the PR.

## Options weighed
- **Takeaway as a question (chosen)**: fixes what the page must tell a reader without fixing the answer.
- **Takeaway as a finding**: clearer to write toward; steers research toward confirming it. Not chosen.
- **The plan in the topic page's front matter**: stays with the page after the issue closes; a second copy of the
  section headings to keep in step. Not chosen.
- **A separate label for a confirmed plan**: explicit; one more state for the maintainer to set, when `next` already
  means the maintainer has set the scope. Not chosen.
- **Block older `next` issues until they have a plan**: consistent at once; stops nightly runs. Not chosen: a run drafts
  the plan in the issue, marked as unconfirmed, and says so in the PR.
- **Have `tools/next_issue.py` require `next`**: it picks on `auto` today, so a run can start on an unconfirmed plan. A
  code change to how the queue works; left for a separate decision.

## Revisit when
Runs often change the plan, pages answer the planned questions but the maintainer still finds the takeaway wrong, or
drafting plans slows the queue.
