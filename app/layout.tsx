import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Half-Life RSVP · Haramaya CS & IS",
  description: "Guest manifest and RSVP dashboard for the Half-Life night.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
