import type { Metadata, Viewport } from "next";
import {
  Wix_Madefor_Display,
  Instrument_Sans,
  Spline_Sans_Mono,
} from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const wixMadefor = Wix_Madefor_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-wix-madefor",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
});

const splineMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-spline-mono",
});

export const metadata: Metadata = {
  title: "Fitness Center — Agentic Strength & Cardio",
  description:
    "Self-hosted strength & cardio tracker with deterministic safety guardrails, Apple Watch webhook sync, and Gemini MCP coaching.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#005C55",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${wixMadefor.variable} ${instrumentSans.variable} ${splineMono.variable}`}
    >
      <body className="min-h-screen bg-surface text-on-surface">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
