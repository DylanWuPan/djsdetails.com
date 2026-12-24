import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "DJ's Details: mobile car detailing in Needham & Greater Boston";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The preview card shown when the site is shared (texts, Instagram, Facebook, Google).
export default async function Image() {
  const photo = await readFile(join(process.cwd(), "public/images/hero.jpg"), "base64");

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#11100e", color: "#f5f1e9" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 520, padding: "0 56px" }}>
          <div style={{ fontSize: 34, fontWeight: 700 }}>DJ&apos;s Details</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 64, fontWeight: 700, lineHeight: 1.05, marginTop: 28, letterSpacing: -2 }}>
            <span>Spotless cars,</span>
            <span>right in your</span>
            <span style={{ color: "#f2b84b" }}>driveway.</span>
          </div>
          <div style={{ fontSize: 26, color: "#a6a094", marginTop: 32 }}>Mobile detailing · Needham &amp; Greater Boston</div>
        </div>
        <img src={`data:image/jpeg;base64,${photo}`} width={680} height={630} style={{ objectFit: "cover" }} alt="" />
      </div>
    ),
    size,
  );
}
