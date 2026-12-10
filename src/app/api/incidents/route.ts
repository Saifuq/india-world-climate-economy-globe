import { NextResponse } from "next/server";
import { IncidentEvent } from "@/types/atlas";

interface EonetEvent {
  id: string;
  title: string;
  link?: string;
  categories?: { id: string; title: string }[];
  geometry?: { date: string; coordinates: number[] }[];
}

let cache: { ts: number; events: IncidentEvent[]; source: string } | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000;

const INDIA_RESILIENCE_BASELINE: IncidentEvent[] = [
  {
    id: "in-res-1",
    title: "Bay of Bengal Low-Pressure & Coastal Cyclone Watch Zone",
    category: "Severe Storms",
    dateIso: new Date().toISOString(),
    coords: [86.8, 16.5],
    sourceUrl: "https://mausam.imd.gov.in/",
    severity: "Watch",
    region: "Odisha – Andhra Coast",
    isLive: false,
  },
  {
    id: "in-res-2",
    title: "Upper Ganga & Alaknanda Himalayan Glacial Melt Monitoring",
    category: "Landslides & GLOF",
    dateIso: new Date().toISOString(),
    coords: [79.56, 30.55],
    sourceUrl: "https://ndma.gov.in/",
    severity: "Advisory",
    region: "Uttarakhand Himalayas",
    isLive: false,
  },
  {
    id: "in-res-3",
    title: "NCR & Indo-Gangetic Plain Seasonal PM2.5 Airshed Zone",
    category: "Air Quality",
    dateIso: new Date().toISOString(),
    coords: [77.24, 28.63],
    sourceUrl: "https://cpcb.nic.in/",
    severity: "Watch",
    region: "Delhi NCR – Western UP",
    isLive: false,
  },
  {
    id: "in-res-4",
    title: "Brahmaputra Valley Monsoon Embankment & Siltation Sector",
    category: "Floods",
    dateIso: new Date().toISOString(),
    coords: [92.8, 26.6],
    sourceUrl: "https://ffs.india-water.gov.in/",
    severity: "Advisory",
    region: "Upper Assam Basin",
    isLive: false,
  },
];

function inIndiaExtendedBox(lon: number, lat: number): boolean {
  return lon >= 60 && lon <= 104 && lat >= 2 && lat <= 39;
}

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      events: cache.events,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  try {
    const res = await fetch(
      "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=120",
      { signal: AbortSignal.timeout(8000), cache: "no-store" }
    );
    if (!res.ok) throw new Error(`EONET HTTP ${res.status}`);
    const data = (await res.json()) as { events?: EonetEvent[] };

    const regionalLive: IncidentEvent[] = [];
    for (const ev of data.events ?? []) {
      const geom = ev.geometry?.[ev.geometry.length - 1];
      if (!geom || !Array.isArray(geom.coordinates) || geom.coordinates.length < 2) continue;
      const [lon, lat] = geom.coordinates;
      if (typeof lon !== "number" || typeof lat !== "number") continue;
      if (!inIndiaExtendedBox(lon, lat)) continue;

      const cat = ev.categories?.[0]?.title ?? "Environmental Event";
      regionalLive.push({
        id: ev.id,
        title: ev.title,
        category: cat,
        dateIso: geom.date ?? new Date().toISOString(),
        coords: [lon, lat],
        sourceUrl: ev.link ?? "https://eonet.gsfc.nasa.gov/",
        severity: cat.toLowerCase().includes("storm") || cat.toLowerCase().includes("flood")
          ? "Alert"
          : "Watch",
        region: "South Asia / Indian Ocean",
        isLive: true,
      });
    }

    const combined = [...regionalLive, ...INDIA_RESILIENCE_BASELINE];
    cache = { ts: Date.now(), events: combined, source: regionalLive.length > 0 ? "nasa-eonet-live" : "eonet-plus-ndma" };

    return NextResponse.json({
      events: combined,
      source: cache.source,
      liveCount: regionalLive.length,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  } catch {
    return NextResponse.json({
      events: INDIA_RESILIENCE_BASELINE,
      source: "fallback",
      liveCount: 0,
      updatedAt: new Date().toISOString(),
    });
  }
}
