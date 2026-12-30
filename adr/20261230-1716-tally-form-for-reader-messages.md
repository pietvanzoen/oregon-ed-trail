# Readers send questions and corrections through an embedded Tally form

Status: accepted (2026-12-30, PR #683)

## Context
Readers could reach us only by GitHub issue or by email. Most have no GitHub account, and an email link does nothing on a
computer with no mail app set up. The site is static, so a form needs a server somewhere else (#218).

## Decision
`/feedback/` (`website/feedback.md`) embeds a free Tally form. Every page's "About this page" box and every section but In short of a
topic page link to it, with the page's address and the section's heading in the link; Tally's script copies both into
the form, where the reader sees them and can change them. Links are written by the build and Tally's code loads only on
`/feedback/`. The email address stays, in the footer and on that page. Messages go to us, never straight to a public
issue. We delete them from Tally by hand after 90 days.

## Options weighed
- **Tally, free plan** (chosen): optional fields filled in from the link, no account for the reader, no cookies in our
  tests, stored in Europe. Costs a "Made with Tally" badge, limited styling, and deleting messages by hand.
- **Web3Forms or Formspree**: our own HTML form, sent to their server. Matches the site fully, but the free plans we
  compared cap messages, and spam filtering and the thank-you page are ours to build.
- **Our own Cloudflare Worker**: no outside company, but code, storage and spam filtering to maintain. Fits best once
  hosting moves (#615).
- **Google Forms**: free, but looks least like the site and adds Google's tracking.
- **Better email links**: no new service, but still nothing for a reader without a mail app.
- **Our own script to fill in and size the form**: keeps Tally's script off the page, but repeats what it does.
- **Tally's reCAPTCHA**: off, because it loads Google's code. The form has no spam filter of ours.

## Revisit when
Hosting moves (#615), spam arrives, a reader can't use the form with a keyboard or screen reader, or Tally changes its
free plan or where it stores messages.
