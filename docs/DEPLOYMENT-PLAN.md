# The Leaky Business: coordinated release plan

Prepared 14 December 2026. Nothing has been deployed, pushed or migrated. Every step below needs your explicit approval. **All outgoing email channels stay off at release**, and each one is switched on separately later (Phase 5).

## What is being released

| System | Source | Commit | Notes |
|---|---|---|---|
| Clinics backend (Worker `clinics`, D1 `clinics-calculator`) | `~/projects/lb-clinics`, branch `feature/leaky-business` | `9e4893d` | Migrations 0005–0009 (additive). LB flags `false`. |
| Website (Worker `piers-portfolio-static`) | `~/projects/lb-site`, branch `feature/leaky-business` | `3ccd51c` + this plan | Deploys through the existing GitHub Action on `main`. |
| Outreach (Worker `outreach`) | `~/projects/outreach-lb`, branch `lb-mail-subjects` | `cfc3f64` | Two subject lines added to `ConsultationMail`. Builds on `consultation-mail` (`f29ada7`), which exists **only locally**: it is on neither GitHub nor `main`. |
| MailerLite automation `206815155882821225` | dashboard | n/a | Stays inactive. Day 2 delay correction and read-back: see the MailerLite section. |

Evidence already gathered (not to be repeated):

- Clinics: 73 of 73 tests, including the populated-data upgrade rehearsal for 0005–0009.
- Website: build, check and browser suite.
- Outreach: typecheck, and 346 of 346 tests with the patch.
- Both Worker dry runs.
- A local two-Worker run of both browser journeys with all channels off.

## Phase 0: before anything changes

1. Read the current production versions and keep them as rollback targets: `wrangler deployments list` in `lb-clinics`, `lb-site` and `outreach`. Previously recorded: clinics `d1a21621-ffc1-43f6-9adb-da62322391de`, website `cd69b799-23bd-49a7-952c-083dcc485db6`.
2. **Outreach source check.** Confirm that the deployed Outreach version was built from `consultation-mail` (`f29ada7`), plus `main` up to `de6d6f5`. If production contains anything that branch lacks, stop and reconcile before deploying Outreach. Push `consultation-mail` and `lb-mail-subjects` to GitHub so the deployed code is backed up.
3. Back up D1: `wrangler d1 export clinics-calculator --remote --output <private path outside Git>`. Note the D1 Time Travel bookmark.
4. Confirm that the reservation register is still meant to start empty (no confirmed starts to enter).

## Phase 1: Outreach (independent and safe to do first)

`wrangler deploy` from `~/projects/outreach-lb`. Its only change is two extra allowed subjects, which nothing sends while the clinics flags are off.

Smoke checks:

- The Outreach admin loads.
- The existing scheduled jobs keep running (check the logs for one cron cycle).
- An aesthetics consultation notification still delivers. Use the next real one, or check the owner copy of the last one; don't create a test booking.

Rollback: `wrangler rollback <previous id>`.

## Phase 2: clinics backend

1. `wrangler d1 migrations apply DB --remote`. Expect 0005, 0006, 0007, 0008 and 0009 to be applied and nothing else.
2. `wrangler deploy` from `lb-clinics`. Confirm that the deployed variables show `LB_MARKETING_ENABLED`, `LB_GUIDE_MAIL_ENABLED` and `LB_OPERATIONAL_MAIL_ENABLED` as `false`. No new secrets are needed.
3. Smoke checks:
   - `https://clinics.piersblinco.com/`, `/calculator`, `/offer` and `/consultation` return 200.
   - `/api/onboarding-availability` returns 200 with no counts.
   - `/consultation-admin` signs in.
   - One calculator cron cycle shows no errors.

Rollback: set the flags to `false` (already the case). Then `wrangler rollback` to the Phase 0 version. Keep the tables. The older binary ignores them.

## Phase 3: website

1. Open a pull request `feature/leaky-business` → `main`. Merging it triggers the existing GitHub Action deployment.
2. Smoke checks:
   - `npm run check:deployment -- https://piersblinco.com`
   - `/leaky-business`, `/leaky-business/thank-you`, `/consultation` and `/admin/consultations` return 200
   - the PDF downloads
   - `/privacy` shows the approved amendments
3. Origin check. Both requests are rejected before anything is stored:
   - `curl -s -o /dev/null -w '%{http_code}' -X POST https://piersblinco.com/api/local/guide -H 'Origin: https://piersblinco.com' -H 'Content-Type: application/json' -d '{}'` should return 422
   - the same request with `Origin: https://example.com` should return 403

Rollback: revert the merge commit on `main`, or `wrangler rollback` the website. Do this before any clinics rollback.

## Phase 4: your acceptance journey

You run the live journey: guide request, download, application and booking. In the dashboard you should see:

- the contact
- the application
- the appointment in the calendar
- the owner notification email
- the queued but unsent delivery jobs

## Phase 5: switching email channels on (one at a time, each separately approved)

1. **Guide email:** set `LB_GUIDE_MAIL_ENABLED=true` and redeploy clinics. Request the guide once without ticking the box and check that the email arrives. Requests older than 24 hours have already expired, so there's no backlog.
2. **MailerLite:**
   - Record the three LB group IDs in `wrangler.jsonc`.
   - Confirm the corrected delays have been read back.
   - Activate automation `206815155882821225` in MailerLite.
   - Set `LB_MARKETING_ENABLED=true` and redeploy.
   - Check the dashboard for pending `marketing` jobs first. Anything older than 7 days expires on its own.
   - Do one consenting journey of your own, then book it and confirm that you leave the automation.
3. **Appointment emails:** after copy approval, set `LB_OPERATIONAL_MAIL_ENABLED=true` and redeploy. Messages queued more than six hours earlier are made obsolete, not sent.

To stop any channel: set its flag to `false` and redeploy. To stop MailerLite immediately, pause the automation in the dashboard.

## Full rollback order

1. Turn off all flags and pause the LB automation.
2. Roll back the website.
3. Roll back clinics only after held jobs, timed calendar blocks and reservations have been reconciled.
4. Roll back Outreach last. It is harmless to leave it in place.

Never drop the new tables. Never replay held emails automatically. Never change the aesthetics automations or groups.

## MailerLite

Pending: these results are to be filled in from the editor after you sign in.

- LB Subscribers (trigger) group ID:
- LB Booked group ID:
- LB Client group ID:
- Delay semantics observed:
- Correction made:
- Read-back of all delay steps:
- Exit settings (booked / client exclusion, "exit when joining an excluded group"):
