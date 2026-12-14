# Release hold · 14 December 2026

This supersedes earlier copy and reconciliation blockers. The owner confirms no offline starts. Live clinics JSON was empty and D1 had no recorded setup purchases. Migration 0008 starts empty. Do not seed old reservations or infer inventory from marketing. Set monthly limits 5 total and 2 within that for aesthetics. Confirm actual starts before publishing counts via the dashboard. Local synthetic registration tests are disposable.

The supplied Markdown is tracked unchanged. Landing and bridge pages are reconstructed drafts. Owner review images are in ~/Downloads/Leaky-Business-review with the operational drafts. Application and booking copy unchanged. Local previews at 390 and 1440 pixels passed width checks. The fresh local two-Worker run omitted production custom routes, SMTP and cron, using isolated local D1 and the temporary compatibility date documented in LEAKY-BUSINESS.md. This avoided local host rewriting and the previous first POST 403. Keep strict Origin checks. Verify cold start again on the target host. No production change.

## MailerLite

Draft 206815155882821225 is inactive. Eight separate LB groups. Marketing Subscribers entry, repeat disabled, native exit, Booked and Client exclusions. Each email requires membership and a negative exit check. Immediate first message, then next 08:30 Europe/London (timezone 342), then guarded copy to Nurture. A signup before 08:30 could receive Day 2 that morning. Resolve the first delay before activation. No nurture workflow. MailerLite handles unsubscribe suppression.

Readback matched all 14 subjects and full HTML strings including punctuation, P.S., sender footer, {$name|default('there')} and {$unsubscribe}. Direct PDF URL under /assets/guides/the-leaky-business-refined.pdf and /consultation on https://piersblinco.com replace CTAs including the two fragment links. No provider test sends or rendered inbox verification. Readback IDs in mailerlite-check.txt are step IDs followed by subject match, eligible for sending and HTML match.

## Remaining gates

1. Approve both page drafts and CONSULTATION-EMAIL-DRAFTS.md. Update privacy and retention information.
2. Implement and test the pending LB outbox consumer, consent and suppression checks, immutable enrolment, group updates, active-run cancellation and retries. Keep guide delivery separate. For nonconsenting recipients send only the Day 1 greeting, guide introduction, download link, five-page sentence and sign-off through an approved transactional channel. Avoid duplicate delivery to marketing subscribers. No outgoing LB transport has been activated.
3. Test provider personalisation, exits, unsubscribe, timing, transactional delivery, operational reminders and failure recovery with synthetic contacts only. Confirm real runtime compatibility and verify target origins.
4. After explicit release approval follow LEAKY-BUSINESS.md and clinics operations/onboarding-availability.md. Check current versions, back up D1, apply 0005–0008, stage clinics before website, verify both funnels and live links before separate activation approval. Roll back by stopping the new workflow and intake, reverting website first, retaining D1 and shared calendar protections, then reconciling queues and reservations before backend rollback. Leave aesthetics workflows untouched.
