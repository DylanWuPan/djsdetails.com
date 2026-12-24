"use client";

import { useEffect } from "react";

/** Fades [data-reveal] elements in as they scroll into view. */
export default function Interactions() {
  useEffect(() => {
    document.documentElement.classList.add("reveal-ready");

    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            observer.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -10% 0px" },
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return null;
}
