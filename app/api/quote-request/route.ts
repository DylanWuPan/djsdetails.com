import { NextResponse } from "next/server";
import { Resend } from "resend";
import { bookingEmail } from "@/lib/booking-email";
import { computeSlots } from "@/lib/booking";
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

  let calendarLink: string | null = null;
  if (slot !== null) {
    const { windows, busy } = await getAvailability();
    if (!computeSlots(windows, busy, service.minutes).includes(slot)) {
      return fail("Sorry, that time was just taken. Please pick another.", 409);
    }
    if (calendarConfigured) {
      try {
        calendarLink = await createBooking({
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
        console.error(error); // the email then offers an "Add to Calendar" link instead
      }
    }
  }

  const { subject, html, text } = bookingEmail({ name, email, phone, address, message, service, extras, slot, calendarLink });

  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: FROM,
      to: NOTIFY_TO,
      bcc: NOTIFY_BCC,
      replyTo: email,
      subject,
      html,
      text,
    });
    if (error) throw error;
  } catch (error) {
    console.error(error);
    return fail("Something went wrong sending your request. Please call or text instead.", 500);
  }

  return NextResponse.json({ success: true });
}
