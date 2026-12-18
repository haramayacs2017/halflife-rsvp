import type { Metadata, Viewport } from "next";
import { Instrument_Serif } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const serif = Instrument_Serif({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
  weight: "400",
  style: ["normal", "italic"],
});

const SITE = "https://halflife-rsvp.naolmid-tg.workers.dev";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Half Life Event · Haramaya University",
  description:
    "Joint Half Life Event for Haramaya University CSc & ISy students. RSVP in @haramayaaccessbot.",
  openGraph: {
    title: "Half Life Event · Haramaya University",
    description:
      "Joint Half Life Event for Haramaya University CSc & ISy students. RSVP in @haramayaaccessbot.",
    type: "website",
    url: SITE,
    images: [{ url: `${SITE}/logo.png`, width: 511, height: 510, alt: "Half Life" }],
  },
  twitter: {
    card: "summary",
    title: "Half Life Event · Haramaya University",
    description: "Joint Half Life Event for Haramaya University CSc & ISy students.",
    images: [`${SITE}/logo.png`],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#060605",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={serif.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Google+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      </head>
      <body>{children}</body>
    </html>
  );
}
