# Mindspiration: Check-in + Adventskalender

One Netlify site, one lead list.

## Links

- Check-in quiz: `/` (or `/check-in`)
- Adventskalender: `/adventskalender/`
- Vision board webinar workbook: `/workbook/`
- QR code for the workbook (share screen or save for slides): `/workbook/qr.html`
- Short path for women who wrote on paper (show at the end): `/workbook/?papier`, QR code: `/workbook/qr.html?papier`
- Lead list for all: `/admin`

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

- "systeme.io verbinden" in `/admin` creates a secret address. Paste it in systeme.io under Settings > Webhooks, event "Kontakt-Tag hinzugefügt" only.
- systeme.io does not say which page a signup came from; only the tag a page assigns is reliable. A lead is created when a contact gets a tag containing the signup word (default "Anmeldung"), e.g. "Anmeldung Webinar (2026)". The tag name is shown as her origin.
- If the tag also contains the webinar word (default "webinar") it counts as a webinar signup. Other tags and other events are ignored.
- Every signup page in systeme.io therefore needs its own tag containing the signup word.
- The panel shows the last five messages from systeme.io (tag and result, no names or emails).

## "Gekommen über" (how she found you)

- In a lead's panel Yassi picks how the woman came: Instagram, E-Mail, DM, Empfehlung or her own word ("Sonstiges"). systeme.io does not report this.
- It is saved per woman (per email, store `kanal`), shown as a bubble "über …" in the list, offered as a filter in the dropdown and included in the CSV export.

## Bubbles by hand

- In a lead's panel, the three webinar bubbles ("Webinar angemeldet", "Webinar teilgenommen", "Workbook ausgefüllt") can be switched on or off by hand. Her choice wins over the automatic value; tapping back to the automatic value removes the override.
- "Eigene Bubbles": free labels such as "Kundin" (max 8 per woman). They show in the list and can be filtered in the dropdown.
- Both are saved per woman (per email, store `marken`).

## Calendly bookings from women not yet in the list

- When the list is loaded, every active Calendly booking whose email is not in the list creates one entry (source `calendly`). A marker in store `termin-lead` keeps a deleted entry from coming back.

## Deleting entries

- "Ausblenden" hides an entry and can be undone. "Endgültig löschen" (second tap confirms) removes that one entry for good, meant for test entries.

## Links to fill in

In `adventskalender/index.html`, the LINKS block near the top of the script: `webinar`, `klarheit`, `warteliste`.

## Own subdomain (optional)

1. Netlify > Domain management > Add a domain alias, e.g. `kalender.mindspiration.co`, and add the DNS record Netlify shows.
2. In `netlify.toml`, remove the `#` from the five lines under "Later, own subdomain".

## Email marketing in Germany

Only email people with "Kontakt erlaubt". For newsletters or bulk emails, use an email tool with double opt-in (confirmation email). Don't upload the exported list to a newsletter tool without that confirmation step. Her Datenschutz page should mention that signups are stored with Netlify.
