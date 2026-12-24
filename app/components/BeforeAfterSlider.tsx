"use client";

import Image from "next/image";
import { useState } from "react";

interface Props {
  label: string;
  before: string;
  after: string;
  width: number;
  height: number;
  sizes: string;
}

export default function BeforeAfterSlider({ label, before, after, width, height, sizes }: Props) {
  const [pos, setPos] = useState(50);

  return (
    <figure className="ba">
      <div className="ba-frame" style={{ "--pos": `${pos}%`, aspectRatio: `${width} / ${height}` } as React.CSSProperties}>
        <Image src={after} alt={`After: ${label}`} fill sizes={sizes} />
        <div className="ba-before">
          <Image src={before} alt={`Before: ${label}`} fill sizes={sizes} />
        </div>
        <span className="ba-tag" data-side="before">Before</span>
        <span className="ba-tag" data-side="after">After</span>
        <div className="ba-handle" aria-hidden="true">
          <span>
            <svg viewBox="0 0 24 24"><path d="M10 7l-5 5 5 5M14 7l5 5-5 5" /></svg>
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label={`Compare before and after: ${label}`}
        />
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
