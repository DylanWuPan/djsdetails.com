"use client";

import { useEffect, useState } from "react";

const links = [
  ["Results", "work"],
  ["Services", "services"],
  ["About", "about"],
  ["FAQ", "faq"],
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      setPastHero(window.scrollY > window.innerHeight * 0.7);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    [...links.map(([, id]) => id), "book"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className={`nav ${scrolled ? "scrolled" : ""} ${open ? "open" : ""}`}>
        <a href="#top" className="logo" onClick={close}>
          DJ<span className="accent">&apos;</span>s Details
        </a>
        <nav aria-label="Main">
          <ul className="nav-links">
            {links.map(([label, id]) => (
              <li key={id}>
                <a href={`#${id}`} className={active === id ? "active" : ""} onClick={close}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#book" className="btn btn-accent btn-sm nav-cta" onClick={close}>
          Book a detail
        </a>
        <button className="nav-toggle" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span />
          <span />
        </button>
      </header>

      {/* Mobile: keep the booking button within thumb reach once past the hero. */}
      <a href="#book" className={`book-bar ${pastHero && active !== "book" && !open ? "show" : ""}`}>
        Book a detail <span>→</span>
      </a>
    </>
  );
}
