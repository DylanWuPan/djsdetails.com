"use client";

import Script from "next/script";
import { useEffect, useMemo, useState } from "react";
import { computeSlots, formatDateTime, formatTime, groupByDay, type Availability } from "@/lib/booking";
import { addOns, messyFee, services, type ServiceId } from "@/lib/site";

const RECAPTCHA_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

declare global {
  interface Window {
    grecaptcha?: { ready: (cb: () => void) => void; execute: (key: string, opts: { action: string }) => Promise<string> };
  }
}

const getRecaptchaToken = () =>
  new Promise<string>((resolve) => {
    if (!RECAPTCHA_KEY || !window.grecaptcha) return resolve("");
    window.grecaptcha.ready(() => window.grecaptcha!.execute(RECAPTCHA_KEY, { action: "quote" }).then(resolve, () => resolve("")));
  });

const dayLabel = (key: string) => {
  const d = new Date(`${key}T12:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(d);
  return { weekday: f({ weekday: "short" }), day: f({ day: "numeric" }) };
};

const fullDayLabel = (key: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(`${key}T12:00:00Z`));

const emptyContact = { name: "", phone: "", email: "", address: "", message: "", website: "" };

export default function QuoteForm() {
  const [contact, setContact] = useState(emptyContact);
  const [service, setService] = useState<ServiceId>("full");
  const [extras, setExtras] = useState<string[]>([]);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [hasPowerAndWater, setHasPowerAndWater] = useState(false);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [bookedSlot, setBookedSlot] = useState<number | null>(null);

  const loadAvailability = () =>
    fetch("/api/availability")
      .then((r) => r.json())
      .then(setAvailability)
      .catch(() => setAvailability({ configured: false, windows: [], busy: [], booked: {} }));

  useEffect(() => {
    loadAvailability();
    // "Book this" links elsewhere on the page point to #book-<service>.
    const onHash = () => {
      const match = location.hash.match(/^#book-(\w+)$/);
      if (match && services.some((s) => s.id === match[1])) {
        setService(match[1] as ServiceId);
        history.replaceState(null, "", "#book");
        document.getElementById("book")?.scrollIntoView({ behavior: "smooth" });
      }
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const selected = services.find((s) => s.id === service)!;
  const days = useMemo(
    () => (availability?.configured ? groupByDay(computeSlots(availability, selected)) : new Map<string, number[]>()),
    [availability, selected],
  );
  const activeDay = day && days.has(day) ? day : (days.keys().next().value ?? null);
  const daySlots = activeDay ? days.get(activeDay)! : [];
  const selectedSlot = slot !== null && daySlots.includes(slot) ? slot : null;
  const scheduling = availability?.configured && days.size > 0;

  const update = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setContact((c) => ({ ...c, [e.target.name]: e.target.value }));

  const toggleExtra = (id: string) => setExtras((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x, id]));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (scheduling && selectedSlot === null) {
      setError("Please pick a date and time for your detail.");
      document.getElementById("time-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/quote-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contact,
          service,
          addOns: extras,
          slot: scheduling ? selectedSlot : null,
          hasPowerAndWater,
          recaptchaToken: await getRecaptchaToken(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 409) {
          setSlot(null);
          loadAvailability();
        }
        throw new Error(data.error || "Something went wrong. Please try again.");
      }
      setBookedSlot(scheduling ? selectedSlot : null);
      setStatus("done");
      document.getElementById("book")?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div className="success" role="status">
        <svg className="success-check" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-15" /></svg>
        <h3 className="success-title">{bookedSlot !== null ? "You’re on the list!" : "Request sent!"}</h3>
        {bookedSlot !== null && <p className="success-time">{formatDateTime(bookedSlot)}</p>}
        <p className="muted">
          Thanks! DJ will text you within a day to confirm{bookedSlot !== null ? "" : " a time that works"}.
        </p>
      </div>
    );
  }

  return (
    <form className="quote-form" onSubmit={handleSubmit}>
      {RECAPTCHA_KEY && <Script src={`https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_KEY}`} strategy="lazyOnload" />}

      <div className="form-col">
        <fieldset>
          <legend>Service</legend>
          <div className="service-options">
            {services.map((s) => (
              <label key={s.id} className={`option ${service === s.id ? "selected" : ""}`}>
                <input type="radio" name="service" value={s.id} checked={service === s.id} onChange={() => setService(s.id)} />
                <span>{s.name.replace(" Detail", "")}</span>
                <b>${s.price}</b>
              </label>
            ))}
          </div>
          <div className="addon-options">
            {addOns.map((a) => (
              <label key={a.id} className={`chip ${extras.includes(a.id) ? "selected" : ""}`} title={a.name}>
                <input type="checkbox" checked={extras.includes(a.id)} onChange={() => toggleExtra(a.id)} />
                + {a.short} <span className="muted">${a.price}</span>
              </label>
            ))}
          </div>
          {service !== "exterior" && (
            <p className="form-hint messy-note">
              {messyFee.note} are +${messyFee.price}.
            </p>
          )}
        </fieldset>

        <fieldset id="time-picker">
          <legend>
            Date &amp; time
            {scheduling && activeDay && <span className="muted"> · {fullDayLabel(activeDay)}</span>}
          </legend>
          {!availability ? (
            <div className="slot-skeleton" aria-label="Loading available times">
              {Array.from({ length: 8 }, (_, i) => <span key={i} />)}
            </div>
          ) : scheduling ? (
            <>
              <div className="day-strip" role="listbox" aria-label="Available days">
                {[...days.keys()].map((key) => {
                  const l = dayLabel(key);
                  return (
                    <button
                      type="button"
                      key={key}
                      role="option"
                      aria-selected={key === activeDay}
                      aria-label={fullDayLabel(key)}
                      className={`day-chip ${key === activeDay ? "selected" : ""}`}
                      onClick={() => { setDay(key); setSlot(null); }}
                    >
                      <span>{l.weekday}</span>
                      <b>{l.day}</b>
                    </button>
                  );
                })}
              </div>
              <div className="time-grid" key={activeDay} role="listbox" aria-label="Available times">
                {daySlots.map((t, i) => (
                  <button
                    type="button"
                    key={t}
                    role="option"
                    aria-selected={t === selectedSlot}
                    className={`time-chip ${t === selectedSlot ? "selected" : ""}`}
                    style={{ "--i": i } as React.CSSProperties}
                    onClick={() => { setSlot(t); setError(""); }}
                  >
                    {formatTime(t)}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="form-hint">
              {availability.configured
                ? "No open times right now. Send a request anyway and DJ will find a time that works."
                : "Tell DJ which days and times work for you in the notes and he'll get you scheduled."}
            </p>
          )}
        </fieldset>
      </div>

      <fieldset className="form-col">
        <legend>Your info</legend>
        <div className="form-grid">
          <Field label="Name" name="name" value={contact.name} onChange={update} required autoComplete="name" />
          <Field label="Phone" name="phone" type="tel" value={contact.phone} onChange={update} autoComplete="tel" />
          <Field label="Email" name="email" type="email" value={contact.email} onChange={update} required autoComplete="email" full />
          <Field label="Address for the detail" name="address" value={contact.address} onChange={update} required autoComplete="street-address" full />
          <div className="field full">
            <textarea id="message" name="message" placeholder=" " value={contact.message} onChange={update} rows={2} />
            <label htmlFor="message">Car &amp; anything else (optional)</label>
          </div>
          {/* Honeypot: hidden from people, tempting to bots. */}
          <input className="hp" name="website" tabIndex={-1} autoComplete="off" value={contact.website} onChange={update} aria-hidden="true" />
        </div>

        <label className={`requirement ${hasPowerAndWater ? "checked" : ""}`}>
          <input type="checkbox" required checked={hasPowerAndWater} onChange={(e) => setHasPowerAndWater(e.target.checked)} />
          <span className="requirement-box" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10" /></svg>
          </span>
          <span>I&apos;ll have a <strong>power outlet</strong> and <strong>water hose</strong> available</span>
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}

        <button className="btn btn-accent btn-block" type="submit" disabled={status === "sending"}>
          {status === "sending" ? <span className="spinner" aria-label="Sending" /> : scheduling ? "Request appointment" : "Send request"}
        </button>

        <p className="form-hint">
          DJ will text to confirm.
          {RECAPTCHA_KEY && (
            <>
              {" "}Protected by reCAPTCHA (Google <a href="https://policies.google.com/privacy">Privacy</a> &amp;{" "}
              <a href="https://policies.google.com/terms">Terms</a>).
            </>
          )}
        </p>
      </fieldset>
    </form>
  );
}

function Field({ label, full, ...props }: { label: string; full?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`field ${full ? "full" : ""}`}>
      <input id={props.name} placeholder=" " {...props} />
      <label htmlFor={props.name}>
        {label}
        {props.required && " *"}
      </label>
    </div>
  );
}
