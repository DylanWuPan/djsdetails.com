# DJ's Details

Website for DJ's Details, a mobile auto detailing business in Needham, MA. Next.js (App Router), plain CSS, deployed on Vercel.

```bash
npm install
cp .env.example .env.local   # fill in keys
npm run dev                  # http://localhost:3000
```

## Layout

| Path | What |
| --- | --- |
| `lib/site.ts` | **All business content**: contact info, services & prices, add-ons, portfolio photos, FAQs |
| `lib/booking.ts` | Slot math shared by browser and server (time zone, lead time, booking horizon) |
| `lib/google-calendar.ts` | Reads availability from / writes bookings to Google Calendar |
| `app/page.tsx` | The single page |
| `app/globals.css` | All styles |
| `app/components/` | Client components: nav, before/after slider, booking form, scroll effects |
| `app/api/availability` | `GET` open windows + busy blocks |
| `app/api/quote-request` | `POST` validates, checks reCAPTCHA, re-checks the slot, adds the calendar event, emails DJ |

## Before & after photos

The slider only looks smooth when both shots line up. Take the "after" from the same spot, height, and zoom
as the "before" (on iPhone, keep 1x and use the grid). Both images in a pair must be the same pixel size;
add them to `beforeAfter` in `lib/site.ts` with their width and height.

## Scheduling with Google Calendar

DJ controls availability from his own Google Calendar, on his phone or computer:

- **Create an event titled `Available`** for each block of time he can work (recurring events work too).
  The site offers start times every 30 minutes inside these blocks, as long as the whole appointment fits
  (Full 3h, Interior 1.5h, Exterior 1.5h; change `minutes` in `lib/site.ts`). DJ takes at most one full detail or two interiors/exteriors a day (`units` in `lib/site.ts`, `DAILY_CAPACITY` in `lib/booking.ts`); a day that's full disappears from the form. Site bookings are tagged automatically; a booking DJ adds by hand counts if its title names the service, e.g. "Interior Detail – Sam".
- **Any other event** in that calendar blocks time (events marked "Free" are ignored).
- **Bookings appear as `Requested: <service> – <name>` events**, so a slot can't be booked twice.
  DJ confirms with the client, then edits or deletes the event as needed.

Clients can't book less than 12 hours ahead or more than 30 days out (`lib/booking.ts`).

### One-time setup

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable the **Google Calendar API**.
2. **IAM & Admin → Service Accounts → Create**. Open it → **Keys → Add key → JSON**.
3. In Google Calendar, open settings for the calendar DJ wants to use → **Share with specific people** →
   add the service account's email with **Make changes to events**.
4. Set env vars (in Vercel → Settings → Environment Variables):
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`: `client_email` from the JSON key
   - `GOOGLE_PRIVATE_KEY`: `private_key` from the JSON key (with the `\n`s)
   - `GOOGLE_CALENDAR_ID`: from the calendar's settings → *Integrate calendar* (his Gmail address for the main calendar)

Without these, `npm run dev` shows fake 9–5 availability so the UI can be worked on, and production
falls back to a plain request form where clients write their preferred time.

## reCAPTCHA

Uses invisible reCAPTCHA v3. Create a v3 key at <https://www.google.com/recaptcha/admin> with domains
`djsdetails.com` and `localhost`, then set `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` and `RECAPTCHA_SECRET_KEY`.
Submissions scoring below 0.5 are rejected. If the keys are missing the check is skipped (a honeypot field still filters simple bots).

## Email

Requests are sent through [Resend](https://resend.com) from `quote-request@djsdetails.com` (`RESEND_API_KEY`).
Recipients are set at the top of `app/api/quote-request/route.ts`.
