# Mindspiration: Check-in + Adventskalender

One Netlify site, one lead list.

## Links

- Check-in quiz: `/` (or `/check-in`)
- Adventskalender: `/adventskalender/`
- Vision board webinar workbook: `/workbook/`
- QR code for the workbook (share screen or save for slides): `/workbook/qr.html`
- Short path for women who wrote on paper (show at the end): `/workbook/?papier`, QR code: `/workbook/qr.html?papier`
- Lead list for all: `/admin`

## Check-in quiz

- All wording lives in `config.js`: the 16 questions, the four patterns, the four areas, the weekly steps and the PDF texts.
- Eight scenario questions decide the pattern. An answer marked `null` ("Nichts davon trifft es", "Ich sage ab") counts for no pattern.
- If two or more patterns are level, one extra question appears and the visitor picks the sentence that fits her best. Her pick shows in `/admin` as the last answer.
- The results page offers a personal PDF (3 pages: her pattern, her four areas with the anchor exercise, her three steps with the call invitation). It is built in her browser, nothing is uploaded.
- The call button on the results page and in the PDF uses the `url` of the call offer in `config.js` (`offers`). Change it there.
- After changing questions, raise `storageVersion` in `config.js` so half-finished answers from the old version are dropped.

## Deploy

This replaces the quiz repo. Upload the contents of this folder to the same GitHub repo (index.html at the top level, the `adventskalender` folder next to it). Netlify redeploys on its own. The environment variables stay the same:

- `COACH_SLUG` = `mindspiration`
- `ADMIN_PIN` = her PIN
- `COACH_NAME` = `Mindspiration`

## Adventskalender signup

- Visitors enter first name and email to open the calendar. It's asked once per phone.
- Contact consent is a separate, unticked checkbox and is optional. To make it required, set `KONTAKT_PFLICHT = true` in `adventskalender/index.html`.
- Each signup is saved with the time, and when ticked, the exact consent text and time. In `/admin` it shows "Kontakt erlaubt" or "Kein Kontakt".
- If saving fails (bad signal), the visitor still gets in and the signup is sent again the next time they open the calendar.
- Preview with all doors open and no signup: `/adventskalender/?vorschau=1`

## Vision board workbook

- Answers stay in the visitor's browser until she sends them herself. Then they appear in `/admin` under "Vision Board".
- Booking link, call length and call name: the `CALL` line near the top of the script in `workbook/index.html`.
- Questions: the `FRAGEN` list just below it.

## Webinar signups (import)

- In `/admin`, "Liste importieren" takes a CSV exported from systeme.io (comma, semicolon or tab). It needs a column with the email address; first name, phone, signup date and "Herkunft" are used when present.
- Each row becomes a lead under the "Webinar" filter. Uploading the same file again adds nothing twice.
- These women gave their consent in systeme.io, so the systeme.io export shows "nicht gefragt" for them.

## One row per woman

- In `/admin` every woman (same email address) is one row. Her bubbles show how far she got: "Webinar angemeldet", "Webinar teilgenommen" (she opened the workbook), "Workbook ausgefüllt" (she sent it), and booked calls.
- Tap her to see the newest entry; "Weitere Einträge" opens her other entries.

## Calendly (booked calls)

- "Calendly verbinden" in `/admin` asks once for a Calendly personal access token (Calendly > Integrations & apps > API & webhooks). The token is not stored.
- From then on Calendly reports every booking and cancellation to `/.netlify/functions/calendly`. Bookings are matched to a woman by her email address and show as a bubble, e.g. "Vision Call am 5. Jan.".
- Connecting also fetches bookings of the last 30 days (up to 40).
- A booking by someone who is not in the lead list does not show up.

## systeme.io (new contacts, automatic)

- "systeme.io verbinden" in `/admin` creates a secret address. Paste it in systeme.io under Settings > Webhooks > Create, event "Opt-in".
- Every signup through a systeme.io form becomes a lead, with the funnel name as its origin. If the funnel, page or tag name contains the webinar word (default "webinar") it counts as a webinar signup, otherwise it is listed as a contact from systeme.io.
- The panel shows the last five messages from systeme.io (no names or emails) and what happened to each.

## Deleting entries

- "Ausblenden" hides an entry and can be undone. "Endgültig löschen" (second tap confirms) removes that one entry for good, meant for test entries.

## Links to fill in

In `adventskalender/index.html`, the LINKS block near the top of the script: `webinar`, `klarheit`, `warteliste`.

## Own subdomain (optional)

1. Netlify > Domain management > Add a domain alias, e.g. `kalender.mindspiration.co`, and add the DNS record Netlify shows.
2. In `netlify.toml`, remove the `#` from the five lines under "Later, own subdomain".

## Email marketing in Germany

Only email people with "Kontakt erlaubt". For newsletters or bulk emails, use an email tool with double opt-in (confirmation email). Don't upload the exported list to a newsletter tool without that confirmation step. Her Datenschutz page should mention that signups are stored with Netlify.
