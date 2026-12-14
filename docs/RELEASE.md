# Release hold · 14 December 2026

This supersedes earlier copy and reconciliation blockers. The owner confirms no offline starts. Live clinics JSON was empty and D1 had no recorded setup purchases. Migration 0008 starts empty. Do not seed old reservations or infer inventory from marketing. Set monthly limits 5 total and 2 within that for aesthetics. Confirm actual starts before publishing counts via the dashboard. Local synthetic registration tests are disposable.

The supplied Markdown is tracked unchanged. Landing and bridge pages are reconstructed drafts. Owner review images are in ~/Downloads/Leaky-Business-review with the operational drafts. Application and booking copy unchanged. Local previews at 390 and 1440 pixels passed width checks. The fresh local two-Worker run omitted production custom routes, SMTP and cron, using isolated local D1 and the temporary compatibility date documented in LEAKY-BUSINESS.md. This avoided local host rewriting and the previous first POST 403. Keep strict Origin checks. Verify cold start again on the target host. No production change.

## MailerLite

Draft 206815155882821225 is inactive. Eight separate LB groups. Marketing Subscribers entry, repeat disabled, native exit, Booked and Client exclusions. Each email requires membership and a negative exit check. Immediate first message, then next 08:30 Europe/London (timezone 342), then guarded copy to Nurture. A signup before 08:30 could receive Day 2 that morning. Resolve the first delay before activation. No nurture workflow. MailerLite handles unsubscribe suppression.

Readback matched all 14 subjects and full HTML strings including punctuation, P.S., sender footer, {$name|default('there')} and {$unsubscribe}. Direct PDF URL under /assets/guides/the-leaky-business-refined.pdf and /consultation on https://piersblinco.com replace CTAs including the two fragment links. No provider test sends or rendered inbox verification. Readback IDs in mailerlite-check.txt are step IDs followed by subject match, eligible for sending and HTML match.

## Claude Code continuation · 14 December 2026

Implemented in clinics: the LB delivery queue (`src/lb-outbox.js`, migration 0009), general-funnel operational email wording and no-show follow-up, and a guard that makes a backlog held while disabled obsolete instead of sending it late. Full detail, flags and activation order: clinics `operations/lb-delivery.md`. Website: `/api/local/outbox` (owner-only Retry/Dismiss) and delivery history in the dashboard. All outgoing LB channels are off: `LB_GUIDE_MAIL_ENABLED`, `LB_MARKETING_ENABLED` and `LB_OPERATIONAL_MAIL_ENABLED` are `false`.

### Origin check (previous cold-start 403)

Cause: the earlier local run used the production config, whose `piersblinco.com` custom-domain route makes `wrangler dev` rewrite the request URL to that host. `url.origin` then read `https://piersblinco.com` while the browser sent `Origin: http://localhost:8797`, so the strict check returned 403. A cold start on 14 December without production routes accepted the first POST from the page's own origin (422 for the deliberately empty body). It refused `127.0.0.1`, a foreign origin and a missing Origin with 403. Production risk is low. On the custom domain and on workers.dev the Worker sees the host the browser used, and the live contact form and assessment already depend on the identical check. Keep the check strict. Verify after deployment with the two smoke requests below. They are rejected before any record is written.

### Release (only after explicit owner approval)

1. Recheck live versions (`wrangler deployments list` in each repo) and record the rollback IDs. Back up production D1: `wrangler d1 export clinics-calculator --remote --output <private path>`.
2. Clinics: apply migrations 0005–0009 (`wrangler d1 migrations apply DB --remote`). They are additive. The upgrade rehearsal test proves that populated 0001–0004 data is unchanged and the reservation register starts empty. Deploy clinics from `feature/leaky-business` with the three LB flags `false`. Existing secrets suffice (admin key, rate-limit key, MailerLite key, Stripe webhook secret). No new secret.
3. Clinics smoke: calculator, offer, consultation booking pages and `/api/onboarding-availability` return 200. The aesthetics consultation admin works. No LB job is processed while the flags are off.
4. Website: merge to main so the existing GitHub Action deploys it. Smoke: run `npm run check:deployment -- https://piersblinco.com` (its usage takes the origin as an argument). `/leaky-business`, `/leaky-business/thank-you`, `/consultation` and `/admin/consultations` return 200, and the PDF downloads. Then:
   - `curl -X POST https://piersblinco.com/api/local/guide -H 'Origin: https://piersblinco.com' -H 'Content-Type: application/json' -d '{}'` should return 422
   - the same request with `Origin: https://example.com` should return 403
5. Owner end-to-end journey, then activation per clinics `operations/lb-delivery.md`.

### Rollback

Turn the LB flags off first. Then stop new intake by reverting the website (redeploy the previous version or revert the merge). Then roll back clinics with `wrangler rollback <id>` only after held queues, timed blocks and reservations are reconciled. Never drop the additive tables. Never replay held emails automatically. Pause the LB MailerLite automation in MailerLite if it is active. Leave the aesthetics workflows untouched.

## Remaining gates (updated)

1. Owner approval of both page drafts, `CONSULTATION-EMAIL-DRAFTS.md` (plus the cancellation, rescheduling and guide-only wording in `operations/lb-delivery.md`), and the privacy and retention update.
2. MailerLite: record the LB Subscribers, Booked and Client group IDs. Insert the 00:05 step before Day 2 and read back the delays. Neither Chrome profile had a live MailerLite session, and the API key is a Worker secret, so the owner needs to sign in or provide read access.
3. Outreach: apply the two-subject allowlist patch and deploy before enabling guide or no-show email.
4. The owner runs the end-to-end journey after deployment. Codex's original gates follow for reference.

## Remaining gates

1. Approve both page drafts and CONSULTATION-EMAIL-DRAFTS.md. Update privacy and retention information.
2. Implement and test the pending LB outbox consumer, consent and suppression checks, immutable enrolment, group updates, active-run cancellation and retries. Keep guide delivery separate. For nonconsenting recipients send only the Day 1 greeting, guide introduction, download link, five-page sentence and sign-off through an approved transactional channel. Avoid duplicate delivery to marketing subscribers. No outgoing LB transport has been activated.
3. Test provider personalisation, exits, unsubscribe, timing, transactional delivery, operational reminders and failure recovery with synthetic contacts only. Confirm real runtime compatibility and verify target origins.
4. After explicit release approval follow LEAKY-BUSINESS.md and clinics operations/onboarding-availability.md. Check current versions, back up D1, apply 0005–0008, stage clinics before website, verify both funnels and live links before separate activation approval. Roll back by stopping the new workflow and intake, reverting website first, retaining D1 and shared calendar protections, then reconciling queues and reservations before backend rollback. Leave aesthetics workflows untouched.
