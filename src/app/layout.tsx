import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title:
    "India & World Climate, Economy, Resources & Prediction Globe — Saifuddin Farooqui",
  description:
    "Interactive 3D world and India globe platform built by Saifuddin Farooqui (Electronics Engineer): live weather, INSAT-3D/3DR satellite imagery, critical minerals, state GDP, maritime & HSR corridors, CCTV live server, YouTube India Live TV, and 24-hour regional production forecasting.",
  keywords: [
    "India Climate Economy Atlas",
    "World Map API Globe",
    "Indian Satellite Imagery INSAT-3D",
    "India Natural Resources Lithium Minerals",
    "India Weather Prediction Model",
    "India Supply Chain Early Warning Alerts",
    "Saifuddin Farooqui Electronics Engineer",
  ],
  openGraph: {
    title: "India & World Climate, Economy, Resources & Prediction Globe",
    description:
      "Built by Mohammed Saifuddin Farooqui — live 3D India & world geospatial platform unifying weather, satellites, macroeconomics, supply chain risk, and reporting.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@saifuddin_100",
    title: "India & World Climate, Economy & Prediction Globe — Saifuddin Farooqui",
    description:
      "Live 3D globe covering India's states, weather stations, INSAT imagery, freight corridors, CCTV & India Live TV.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${newsreader.variable}`}>
      <body className="bg-white text-slate-900 antialiased selection:bg-amber-200/70 selection:text-slate-900">
        {children}
      </body>
    </html>
  );
}
