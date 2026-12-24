import { TIME_ZONE } from "./booking";
import { site, type Service } from "./site";

// The notification DJ gets for each request. Email clients need tables and inline styles.

export interface BookingEmail {
  name: string;
  email: string;
  phone: string;
  address: string;
  message: string;
  service: Service;
  extras: { name: string; price: number }[];
  slot: number | null;
  calendarLink: string | null; // the created event, or null if it wasn't added
}

const C = { bg: "#11100e", card: "#1b1a17", line: "#2e2b25", text: "#f5f1e9", muted: "#a6a094", accent: "#f2b84b", ink: "#1c1508" };
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const fmt = (t: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, ...o }).format(t);

/** "(781) 690-2612" -> "+17816902612" so tel:/sms: links work. */
const dialable = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `+1${d}` : d.length === 11 && d.startsWith("1") ? `+${d}` : d;
};

const gcalStamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");

export function bookingEmail(b: BookingEmail) {
  const first = b.name.split(/\s+/)[0];
  const end = b.slot !== null ? b.slot + b.service.minutes * 60_000 : null;
  const when =
    b.slot !== null
      ? {
          weekday: fmt(b.slot, { weekday: "long" }),
          date: fmt(b.slot, { month: "long", day: "numeric" }),
          time: `${fmt(b.slot, { hour: "numeric", minute: "2-digit" })} – ${fmt(end!, { hour: "numeric", minute: "2-digit" })}`,
          short: fmt(b.slot, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }),
        }
      : null;
  const total = b.service.price + b.extras.reduce((sum, a) => sum + a.price, 0);
  const serviceLine = [b.service.name, ...b.extras.map((a) => a.name.toLowerCase())].join(" + ");

  const confirmText = when
    ? `Hi ${first}, it's DJ from DJ's Details! You're confirmed for a ${serviceLine} on ${when.short} at ${b.address}. Total is $${total}. Please have a power outlet and water hose ready. See you then!`
    : `Hi ${first}, it's DJ from DJ's Details! Thanks for reaching out about a ${b.service.name.toLowerCase()}. What day and time work best for you?`;

  const phone = b.phone ? dialable(b.phone) : "";
  const links = {
    sms: phone && `sms:${phone}?&body=${encodeURIComponent(confirmText)}`,
    call: phone && `tel:${phone}`,
    mail: `mailto:${b.email}?subject=${encodeURIComponent(when ? `You're booked with DJ's Details – ${when.short}` : "Your DJ's Details request")}&body=${encodeURIComponent(confirmText)}`,
    map: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`,
    calendar:
      b.calendarLink ??
      (b.slot !== null
        ? `https://calendar.google.com/calendar/render?${new URLSearchParams({
            action: "TEMPLATE",
            text: `${b.service.name} – ${b.name}`,
            dates: `${gcalStamp(b.slot)}/${gcalStamp(end!)}`,
            location: b.address,
            details: `${serviceLine} ($${total})\n${b.phone || ""}\n${b.email}\n\n${b.message}`,
          })}`
        : ""),
  };

  const subject = when
    ? `🗓️ ${b.name} · ${b.service.name} · ${fmt(b.slot!, { weekday: "short", month: "short", day: "numeric" })} at ${fmt(b.slot!, { hour: "numeric", minute: "2-digit" })}`
    : `💬 New quote request from ${b.name} · ${b.service.name}`;

  return { subject, html: html(b, when, total, links), text: text(b, when, total, links, confirmText) };
}

type When = { weekday: string; date: string; time: string; short: string } | null;
type Links = { sms: string; call: string; mail: string; map: string; calendar: string };

function button(href: string, label: string, primary = false) {
  const style = primary
    ? `background:${C.accent};color:${C.ink};border:1px solid ${C.accent};`
    : `background:transparent;color:${C.text};border:1px solid ${C.line};`;
  return `<a href="${esc(href)}" style="${style}display:block;padding:13px 10px;border-radius:999px;font-weight:700;font-size:15px;text-align:center;text-decoration:none;">${label}</a>`;
}

function html(b: BookingEmail, when: When, total: number, l: Links) {
  const row = (left: string, right: string, strong = false) => `
    <tr>
      <td style="padding:6px 0;font-size:15px;color:${strong ? C.text : C.muted};${strong ? "font-weight:700;" : ""}">${left}</td>
      <td style="padding:6px 0;font-size:15px;text-align:right;color:${strong ? C.accent : C.text};${strong ? "font-weight:700;font-size:18px;" : ""}">${right}</td>
    </tr>`;
  const detail = (label: string, value: string) => `
    <tr>
      <td style="padding:10px 0;border-top:1px solid ${C.line};font-size:13px;color:${C.muted};width:90px;vertical-align:top;">${label}</td>
      <td style="padding:10px 0;border-top:1px solid ${C.line};font-size:15px;color:${C.text};">${value}</td>
    </tr>`;
  const link = (href: string, label: string) => `<a href="${esc(href)}" style="color:${C.text};text-decoration:underline;text-decoration-color:${C.accent};">${esc(label)}</a>`;

  const secondary = [
    l.sms && b.phone ? [l.mail, "✉️ Email to confirm"] : null,
    l.call ? [l.call, "📞 Call"] : null,
    l.calendar ? [l.calendar, b.calendarLink ? "🗓️ Open in Calendar" : "🗓️ Add to Calendar"] : null,
    [l.map, "📍 Directions"],
  ].filter(Boolean) as [string, string][];
  const pairs = Array.from({ length: Math.ceil(secondary.length / 2) }, (_, i) => secondary.slice(i * 2, i * 2 + 2));

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head>
<body style="margin:0;padding:0;background:${C.bg};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};font-family:${FONT};">
<tr><td align="center" style="padding:28px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

  <tr><td style="padding:0 6px 16px;font-size:18px;font-weight:800;color:${C.text};">
    DJ<span style="color:${C.accent};">'</span>s Details
    <span style="float:right;font-size:12px;font-weight:700;color:${C.ink};background:${C.accent};padding:5px 12px;border-radius:999px;">${when ? "New booking" : "New request"}</span>
  </td></tr>

  <tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:20px;padding:28px;">

    ${
      when
        ? `<p style="margin:0;font-size:14px;color:${C.muted};">${when.weekday}</p>
    <p style="margin:2px 0 0;font-size:34px;line-height:1.1;font-weight:800;color:${C.text};letter-spacing:-0.5px;">${when.date}</p>
    <p style="margin:6px 0 0;font-size:20px;font-weight:700;color:${C.accent};">${when.time}</p>`
        : `<p style="margin:0;font-size:26px;line-height:1.2;font-weight:800;color:${C.text};">No time picked yet</p>
    <p style="margin:6px 0 0;font-size:15px;color:${C.muted};">Reach out to find a time that works.</p>`
    }

    ${
      b.calendarLink === null && b.slot !== null
        ? `<p style="margin:18px 0 0;padding:12px 14px;border-radius:12px;background:#3a1f1a;color:#f6b4a8;font-size:14px;">Couldn't add this to Google Calendar automatically. Tap “Add to Calendar” below so the slot stays blocked.</p>`
        : ""
    }

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;border-top:1px solid ${C.line};padding-top:10px;">
      ${row(`${esc(b.service.name)} <span style="color:${C.muted};">· ${b.service.minutes / 60} hr${b.service.minutes === 60 ? "" : "s"}</span>`, `$${b.service.price}`)}
      ${b.extras.map((a) => row(`+ ${esc(a.name)}`, `$${a.price}`)).join("")}
      ${row("Total", `$${total}`, true)}
    </table>

    <p style="margin:26px 0 4px;font-size:22px;font-weight:800;color:${C.text};">${esc(b.name)}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${detail("Address", link(l.map, b.address))}
      ${detail("Phone", b.phone ? link(l.call, b.phone) : `<span style="color:${C.muted};">Not provided</span>`)}
      ${detail("Email", link(`mailto:${b.email}`, b.email))}
      ${detail("Setup", `<span style="color:${C.accent};">✓</span> Power outlet &amp; water hose confirmed`)}
    </table>

    ${
      b.message
        ? `<p style="margin:16px 0 0;padding:12px 16px;border-left:3px solid ${C.accent};background:${C.bg};border-radius:0 12px 12px 0;font-size:15px;line-height:1.55;color:${C.text};white-space:pre-wrap;">${esc(b.message)}</p>`
        : ""
    }

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:26px;">
      <tr><td colspan="2" style="padding-bottom:10px;">${b.phone ? button(l.sms, "💬 Text to confirm", true) : button(l.mail, "✉️ Email to confirm", true)}</td></tr>
      ${pairs
        .map(
          (p) => `<tr>
        <td width="50%" style="padding:0 5px 10px 0;">${button(p[0][0], p[0][1])}</td>
        <td width="50%" style="padding:0 0 10px 5px;">${p[1] ? button(p[1][0], p[1][1]) : ""}</td>
      </tr>`,
        )
        .join("")}
    </table>
    <p style="margin:6px 0 0;font-size:13px;line-height:1.5;color:${C.muted};">The confirm buttons open a ready-to-send message with the date, time, address and total filled in. ${
      b.calendarLink ? "After confirming, rename the calendar event from “Requested” to “Confirmed”." : ""
    }</p>

  </td></tr>

  <tr><td style="padding:16px 6px 0;font-size:12px;color:${C.muted};text-align:center;">Sent from the booking form on ${site.url.replace("https://", "")} · Reply to this email to reach ${esc(first(b.name))} directly.</td></tr>

</table>
</td></tr>
</table>
</body></html>`;
}

const first = (name: string) => name.split(/\s+/)[0];

function text(b: BookingEmail, when: When, total: number, l: Links, confirm: string) {
  return [
    when ? `NEW BOOKING: ${when.weekday}, ${when.date}, ${when.time}` : "NEW REQUEST: no time picked yet",
    "",
    `${b.service.name}: $${b.service.price}`,
    ...b.extras.map((a) => `+ ${a.name}: $${a.price}`),
    `Total: $${total}`,
    "",
    b.name,
    b.address,
    b.phone || "No phone",
    b.email,
    "Power outlet & water hose confirmed",
    b.message ? `\nNotes: ${b.message}` : null,
    "",
    l.calendar ? `Calendar: ${l.calendar}` : null,
    `Directions: ${l.map}`,
    "",
    `Suggested confirmation:\n${confirm}`,
  ]
    .filter((x) => x !== null)
    .join("\n");
}
