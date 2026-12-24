import { NextResponse } from "next/server";
import { Resend } from "resend";
import { computeSlots, formatDateTime } from "@/lib/booking";
import { calendarConfigured, createBooking, getAvailability } from "@/lib/google-calendar";
import { addOns, services, site } from "@/lib/site";

const NOTIFY_TO = site.email;
const NOTIFY_BCC = "dylanpan56@gmail.com";
const FROM = "DJ's Details <quote-request@djsdetails.com>";

export interface QuoteRequest {
  name: string;
  email: string;
  phone: string;
  address: string;
  service: string;
  addOns: string[];
  slot: number | null;
  message: string;
  hasPowerAndWater: boolean;
  recaptchaToken: string;
  website: string; // honeypot: real people never fill this in
}

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function verifyRecaptcha(token: string) {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    console.warn("RECAPTCHA_SECRET_KEY not set; skipping bot check.");
    return true;
  }
  const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
  });
  const data = await res.json();
  return data.success && data.action === "quote" && data.score >= 0.5;
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Partial<QuoteRequest>;

  if (str(body.website)) return NextResponse.json({ success: true }); // bot: pretend it worked

  const name = str(body.name, 100);
  const email = str(body.email, 200);
  const phone = str(body.phone, 40);
  const address = str(body.address, 300);
  const message = str(body.message, 3000);
  const service = services.find((s) => s.id === body.service);
  const extras = addOns.filter((a) => Array.isArray(body.addOns) && body.addOns.includes(a.id));
  const slot = typeof body.slot === "number" ? body.slot : null;

  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !address || !service) {
    return fail("Please fill in your name, a valid email, your address, and a service.");
  }
  if (body.hasPowerAndWater !== true) {
    return fail("Please confirm a power outlet and water hose will be available.");
  }
  if (!(await verifyRecaptcha(str(body.recaptchaToken, 4000)))) {
    return fail("We couldn't verify you're human. Please refresh and try again.", 403);
  }

  let calendarNote = "";
  if (slot !== null) {
    const { windows, busy } = await getAvailability();
    if (!computeSlots(windows, busy, service.minutes).includes(slot)) {
      return fail("Sorry, that time was just taken. Please pick another.", 409);
    }
    if (calendarConfigured) {
      try {
        await createBooking({
          summary: `Requested: ${service.name} – ${name}`,
          location: address,
          start: slot,
          end: slot + service.minutes * 60_000,
          description: [
            `Service: ${service.name}${extras.length ? ` + ${extras.map((a) => a.name).join(", ")}` : ""}`,
            `Phone: ${phone || "-"}`,
            `Email: ${email}`,
            message && `\n${message}`,
          ].join("\n"),
        });
      } catch (error) {
        console.error(error);
        calendarNote = "⚠️ This booking could not be added to Google Calendar. Please add it manually.";
      }
    }
  }

  const rows: [string, string][] = [
    ["Requested time", slot !== null ? formatDateTime(slot) : "No time selected – reach out to schedule"],
    ["Service", `${service.name} ($${service.price})`],
    ["Add-ons", extras.map((a) => `${a.name} ($${a.price})`).join(", ") || "None"],
    ["Address", address],
    ["Email", email],
    ["Phone", phone || "Not provided"],
    ["Power & water", "Confirmed available"],
    ["Message", message || "None"],
  ];

  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: FROM,
      to: NOTIFY_TO,
      bcc: NOTIFY_BCC,
      replyTo: email,
      subject: `New ${slot !== null ? "booking" : "quote"} request from ${name}`,
      html: emailHtml(name, rows, email, phone, calendarNote),
    });
    if (error) throw error;
  } catch (error) {
    console.error(error);
    return fail("Something went wrong sending your request. Please call or text instead.", 500);
  }

  return NextResponse.json({ success: true });
}

function emailHtml(name: string, rows: [string, string][], email: string, phone: string, note: string) {
  const e = escapeHtml;
  const cell = "background:#09090b;border:1px solid #27272a;border-radius:12px;padding:14px 18px;margin-bottom:10px;";
  const label = "margin:0 0 4px;color:#a1a1aa;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;";
  const btn = "display:inline-block;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:800;font-size:13px;letter-spacing:1px;text-transform:uppercase;margin-right:8px;";
  return `
<div style="background:#09090b;padding:32px 16px;font-family:Arial,sans-serif;color:#fff;">
  <div style="max-width:620px;margin:0 auto;background:#18181b;border:1px solid #27272a;border-radius:20px;overflow:hidden;">
    <div style="padding:28px 32px;background:linear-gradient(90deg,#c9a84c,#e8c96a);color:#000;">
      <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;opacity:.75;">New customer request</p>
      <h1 style="margin:8px 0 0;font-size:30px;font-weight:900;">${e(name)}</h1>
    </div>
    <div style="padding:28px 32px;">
      ${note ? `<p style="${cell}color:#fca5a5;">${e(note)}</p>` : ""}
      ${rows.map(([k, v]) => `<div style="${cell}"><p style="${label}">${e(k)}</p><p style="margin:0;font-size:15px;line-height:1.6;white-space:pre-wrap;">${e(v)}</p></div>`).join("")}
      <div style="margin-top:20px;">
        <a href="mailto:${e(email)}" style="${btn}background:#c9a84c;color:#000;">Reply by email</a>
        ${phone ? `<a href="sms:${e(phone)}" style="${btn}background:#27272a;color:#fff;">Text customer</a>` : ""}
      </div>
    </div>
  </div>
</div>`;
}
