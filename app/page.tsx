import Image from "next/image";
import BeforeAfterSlider from "./components/BeforeAfterSlider";
import Interactions from "./components/Interactions";
import Nav from "./components/Nav";
import QuoteForm from "./components/QuoteForm";
import { addOns, beforeAfter, faqs, messyFee, services, site } from "@/lib/site";

const prices = services.map((s) => s.price);
const fromPrice = Math.min(...prices);

const business = `${site.url}/#business`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AutoWash",
      "@id": business,
      name: site.name,
      url: site.url,
      description: "Mobile interior and exterior car detailing in Needham and the Greater Boston area, done by hand in your driveway.",
      image: [`${site.url}/images/hero.jpg`, ...beforeAfter.map((p) => `${site.url}${p.after}`)],
      logo: `${site.url}/favicon.png`,
      telephone: site.phone,
      email: site.email,
      priceRange: `$${fromPrice}-$${Math.max(...prices)}`,
      currenciesAccepted: "USD",
      address: { "@type": "PostalAddress", addressLocality: "Needham", addressRegion: "MA", addressCountry: "US" },
      areaServed: site.serviceArea.map((name) => ({ "@type": name === "Greater Boston" ? "Place" : "City", name })),
      founder: {
        "@type": "Person",
        name: site.owner,
        alternateName: "DJ",
        homeLocation: { "@type": "Place", name: "Needham, MA" },
        affiliation: { "@type": "CollegeOrUniversity", name: "Union College" },
      },
      sameAs: [site.instagram.url],
      makesOffer: [
        ...services.map((s) => ({
          "@type": "Offer",
          price: s.price,
          priceCurrency: "USD",
          itemOffered: { "@type": "Service", name: s.name, description: s.desc, serviceType: "Mobile car detailing" },
        })),
        ...addOns.map((a) => ({
          "@type": "Offer",
          price: a.price,
          priceCurrency: "USD",
          itemOffered: { "@type": "Service", name: a.name, serviceType: "Car detailing add-on" },
        })),
      ],
      potentialAction: {
        "@type": "ReserveAction",
        target: `${site.url}/#book`,
        name: "Book a detail",
      },
    },
    { "@type": "WebSite", "@id": `${site.url}/#website`, name: site.name, url: site.url, inLanguage: "en-US", publisher: { "@id": business } },
    {
      "@type": "FAQPage",
      "@id": `${site.url}/#faq`,
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
    },
  ],
};

const steps = [
  ["Pick a time", "Choose a service and an open slot below. DJ will text to confirm."],
  ["Have power & water ready", "Just an outlet and a hose spigot near where the car is parked."],
  ["Enjoy a spotless car", "DJ handles everything right in your driveway. No drop-off needed."],
];

const reveal = (delay = 0) => ({ "data-reveal": "", style: { "--d": `${delay}ms` } as React.CSSProperties });

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Interactions />
      <Nav />

      <main id="top">
        <section className="hero container">
          <div className="hero-text">
            <h1 className="hero-title">
              <span>Spotless cars,</span> <span>right in your</span> <span className="accent">driveway.</span>
            </h1>
            <div className="hero-actions">
              <a href="#book" className="btn btn-accent">Book a detail</a>
              <a href="#work" className="btn btn-ghost">See the results</a>
            </div>
            <ul className="hero-facts">
              <li>Needham &amp; Greater Boston</li>
              <li>Done by hand, by DJ</li>
              <li>Text <a href={`sms:${site.phone}`}>{site.displayPhone}</a></li>
            </ul>
          </div>
          <div className="hero-photo">
            <Image src="/images/hero.jpg" alt="A freshly detailed black Porsche in a Needham driveway" width={1560} height={1170} priority sizes="(max-width: 900px) 100vw, 58vw" />
            <div className="sticker" aria-hidden="true">
              <span>From</span>
              <strong>${fromPrice}</strong>
            </div>
          </div>
        </section>

        <section id="work" className="section container">
          <h2 className="section-title" {...reveal()}>See the <span className="accent">difference</span></h2>
          <div className="work">
            {beforeAfter.map((item, i) => (
              <div key={item.label} {...reveal(i * 100)}>
                <BeforeAfterSlider {...item} sizes={i === 0 ? "(max-width: 900px) 100vw, 46vw" : "(max-width: 900px) 50vw, 28vw"} />
              </div>
            ))}
          </div>
        </section>

        <section id="services" className="section container">
          <h2 className="section-title" {...reveal()}>Pick your <span className="accent">detail</span></h2>
          <div className="service-grid">
            {services.map((s, i) => (
              <article key={s.id} className={`service-card ${s.id === "full" ? "best" : ""}`} {...reveal(i * 100)}>
                <div className="service-photo">
                  <Image src={s.image} alt={`${s.name} by ${site.name}`} fill sizes="(max-width: 900px) 100vw, 33vw" />
                  {s.id === "full" && <span className="tag">Best value</span>}
                </div>
                <div className="service-body">
                  <div className="service-head">
                    <h3>{s.name}</h3>
                    <span className="service-price">${s.price}</span>
                  </div>
                  <p className="muted">{s.desc}</p>
                  <ul className="checks">
                    {s.includes.map((x) => <li key={x}>{x}</li>)}
                  </ul>
                  <a href={`#book-${s.id}`} className={`btn btn-block ${s.id === "full" ? "btn-accent" : "btn-ghost"}`}>
                    Book {s.name.toLowerCase()}
                  </a>
                </div>
              </article>
            ))}
          </div>
          <p className="addons" {...reveal()}>
            <span>Add-ons:</span>
            {addOns.map((a) => (
              <span key={a.id} className="addon">{a.name} <b>+${a.price}</b></span>
            ))}
          </p>
          <p className="messy-note" {...reveal()}>
            <b>Extra messy?</b> {messyFee.note} are +${messyFee.price}.
          </p>

          <ol className="steps" {...reveal()}>
            {steps.map(([title, text], i) => (
              <li key={title} className={i === 1 ? "important" : ""}>
                <span className="step-num">{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p className="muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="about" className="section container about">
          <div {...reveal()}>
            <div className="about-photo">
              <Image src="/images/profile-real.jpg" alt="DJ (Dillan Akinc), founder of DJ's Details" fill sizes="(max-width: 900px) 80vw, 40vw" />
            </div>
          </div>
          <div className="about-text" {...reveal(120)}>
            <h2 className="section-title">Hi, I&apos;m <span className="accent">DJ</span> 👋</h2>
            <p>
              I grew up in Needham and I&apos;m now a student-athlete at Union College, where I play D3 soccer. I started
              detailing cars for friends and family, and it turned into a real business once people saw the results.
            </p>
            <p>
              I learned working on cars with my dad: take your time, use the right products, and never cut corners. When you
              book, I&apos;m the one who shows up, and I treat your car like it&apos;s my own.
            </p>
            <p className="signature">Dillan &ldquo;DJ&rdquo; Akinc</p>
            <a href="#book" className="btn btn-accent">Book with DJ</a>
          </div>
        </section>

        <section id="faq" className="section container faq">
          <div className="faq-head" {...reveal()}>
            <h2 className="section-title">Good to <span className="accent">know</span></h2>
            <p className="muted">
              Something else on your mind? Text DJ at <a href={`sms:${site.phone}`}>{site.displayPhone}</a>.
            </p>
          </div>
          <div className="faq-list" {...reveal(80)}>
            {faqs.map((f) => (
              <details key={f.question} className="faq-item">
                <summary>
                  {f.question}
                  <span className="faq-icon" aria-hidden="true" />
                </summary>
                <p className="muted">{f.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="book" className="section container">
          <div className="book-head" {...reveal()}>
            <h2 className="section-title">Book your <span className="accent">detail</span></h2>
            <p className="muted">
              Rather text? <a href={`sms:${site.phone}`}>{site.displayPhone}</a>
            </p>
          </div>
          <div className="book-card" {...reveal(80)}>
            <QuoteForm />
          </div>
        </section>
      </main>

      <footer className="footer container">
        <div className="footer-row">
          <a href="#top" className="logo">DJ<span className="accent">&apos;</span>s Details</a>
          <a href={`tel:${site.phone}`}>{site.displayPhone}</a>
          <a href={`mailto:${site.email}`}>{site.email}</a>
          <a href={site.instagram.url} target="_blank" rel="noopener">Instagram {site.instagram.handle}</a>
        </div>
        <p className="footer-copy muted">
          Mobile car detailing in {site.serviceArea.slice(0, -1).join(", ")} &amp; {site.serviceArea.at(-1)}.
          <br />© {new Date().getFullYear()} {site.name}
        </p>
      </footer>
    </>
  );
}
