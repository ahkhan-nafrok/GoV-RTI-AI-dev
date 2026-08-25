import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RTI Guidance — Central Government",
  description: "An AI-powered citizen guidance layer for the Central Government RTI process.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
