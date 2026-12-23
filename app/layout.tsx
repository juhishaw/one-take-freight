import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { site } from "@/site.config";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });

const { name, tagline, description, url } = site.brand;
const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const title = `${name}: ${tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(production ? `https://${production}` : url),
  title,
  description,
  applicationName: name,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: name, type: "website", locale: "en" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: site.colours.ink, colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  const theme = {
    "--accent": site.colours.accent,
    "--on-accent": site.colours.onAccent,
    "--ink": site.colours.ink,
    "--paper": site.colours.paper,
    "--crossfade": `${site.scroll.crossfadeMs}ms`,
  } as CSSProperties;
  return (
    <html lang="en" className={archivo.variable} style={theme} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
