import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Caveat, Figtree } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });
const hand = Caveat({ subsets: ["latin"], weight: "600", variable: "--font-hand" });

export const viewport: Viewport = { themeColor: "#11100e" };

const title = "DJ's Details | Mobile Car Detailing in Needham, MA";
const description =
  "Mobile car detailing in Needham, Newton, Wellesley & Greater Boston. Interior and exterior details done by hand in your driveway, from $60. Book online.";

export const metadata: Metadata = {
  metadataBase: new URL("https://djsdetails.com"),
  title: { default: title, template: "%s | DJ's Details" },
  description,
  applicationName: "DJ's Details",
  authors: [{ name: "Dillan Akinc" }],
  creator: "Dillan Akinc",
  publisher: "DJ's Details",
  category: "Auto detailing",
  alternates: { canonical: "/" },
  // og:image comes from app/opengraph-image.tsx
  openGraph: { type: "website", locale: "en_US", url: "/", siteName: "DJ's Details", title, description },
  twitter: { card: "summary_large_image", title, description },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: { apple: "/favicon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  );
}
