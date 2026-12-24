import { createSign } from "node:crypto";
import { BOOKING_HORIZON_DAYS, TIME_ZONE, dayKey, zonedTime, type Availability, type Interval } from "./booking";
import { services, type Service } from "./site";

// Talks to Google Calendar with a service account (see README). Events titled "Available" mark
// bookable windows; every other busy event blocks time. Bookings are written back as events and
// count toward the daily limit. Events DJ adds by hand count too if their title names a service.

const SERVICE_ACCOUNT = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const PRIVATE_KEY = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
const CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID;
const AVAILABLE_TITLE = "available";

export const calendarConfigured = Boolean(SERVICE_ACCOUNT && PRIVATE_KEY && CALENDAR_ID);

let cachedToken: { value: string; expires: number } | undefined;

async function accessToken(): Promise<string> {
  if (cachedToken && cachedToken.expires > Date.now() + 60_000) return cachedToken.value;

  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: SERVICE_ACCOUNT,
    scope: "https://www.googleapis.com/auth/calendar.events",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(PRIVATE_KEY!, "base64url");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });
  if (!res.ok) throw new Error(`Google auth failed: ${res.status} ${await res.text()}`);
  const { access_token, expires_in } = await res.json();
  cachedToken = { value: access_token, expires: Date.now() + expires_in * 1000 };
  return access_token;
}

async function calendarApi(path: string, init?: RequestInit) {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(CALENDAR_ID!)}${path}`,
    { ...init, cache: "no-store", headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" } },
  );
  if (!res.ok) throw new Error(`Google Calendar ${path} failed: ${res.status} ${await res.text()}`);
  return res.json();
}

interface CalendarEvent {
  summary?: string;
  transparency?: "opaque" | "transparent";
  extendedProperties?: { private?: { service?: string } };
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
}

const toMs = (t: CalendarEvent["start"]) => {
  if (t.dateTime) return Date.parse(t.dateTime);
  const [y, m, d] = t.date!.split("-").map(Number);
  return zonedTime(y, m, d); // all-day events: midnight in the business time zone
};

export async function getAvailability(from = Date.now(), days = BOOKING_HORIZON_DAYS): Promise<Availability> {
  if (!calendarConfigured) return devAvailability();

  const params = new URLSearchParams({
    timeMin: new Date(from).toISOString(),
    timeMax: new Date(from + days * 86_400_000).toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "2500",
    fields: "items(summary,transparency,start,end,extendedProperties)",
  });
  const { items = [] } = (await calendarApi(`/events?${params}`)) as { items?: CalendarEvent[] };

  const windows: Interval[] = [];
  const busy: Interval[] = [];
  const booked: Record<string, number> = {};
  for (const e of items) {
    const interval = { start: toMs(e.start), end: toMs(e.end) };
    const isWindow = e.summary?.trim().toLowerCase() === AVAILABLE_TITLE && e.start.dateTime;
    if (isWindow) {
      windows.push(interval);
      continue;
    }
    if (e.transparency !== "transparent") busy.push(interval);
    const service = bookedService(e);
    if (service) booked[dayKey(interval.start)] = (booked[dayKey(interval.start)] ?? 0) + service.units;
  }
  return { configured: true, windows, busy, booked };
}

/** The service a booking event is for: tagged by the site, or named in a title like "Full Detail – Sam". */
function bookedService(e: CalendarEvent): Service | undefined {
  const tagged = services.find((s) => s.id === e.extendedProperties?.private?.service);
  if (tagged) return tagged;
  const title = e.summary?.toLowerCase() ?? "";
  return services.find((s) => title.includes(s.name.toLowerCase()) || title.includes(`${s.id} detail`));
}

/** Creates the event and returns its Google Calendar link. */
export async function createBooking(event: {
  summary: string;
  description: string;
  location: string;
  start: number;
  end: number;
  service: Service["id"];
}): Promise<string> {
  const created = await calendarApi("/events", {
    method: "POST",
    body: JSON.stringify({
      summary: event.summary,
      description: event.description,
      location: event.location,
      start: { dateTime: new Date(event.start).toISOString(), timeZone: TIME_ZONE },
      end: { dateTime: new Date(event.end).toISOString(), timeZone: TIME_ZONE },
      extendedProperties: { private: { service: event.service } },
    }),
  });
  return created.htmlLink;
}

/** Without Google credentials: fake 9–5 availability in development, no scheduling in production. */
function devAvailability(): Availability {
  if (process.env.NODE_ENV === "production") return { configured: false, windows: [], busy: [], booked: {} };
  const windows: Interval[] = [];
  for (let i = 1; i <= 14; i++) {
    const d = new Date(Date.now() + i * 86_400_000);
    const [y, m, day] = [d.getFullYear(), d.getMonth() + 1, d.getDate()];
    windows.push({ start: zonedTime(y, m, day, 9), end: zonedTime(y, m, day, 17) });
  }
  return { configured: true, windows, busy: [], booked: {} };
}
