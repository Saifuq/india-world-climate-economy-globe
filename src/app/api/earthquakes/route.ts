import { NextResponse } from "next/server";
import { EarthquakeEvent } from "@/types/atlas";

interface UsgsFeature {
  id: string;
  properties: {
    mag?: number;
    place?: string;
    time?: number;
    url?: string;
    title?: string;
  };
  geometry: {
    coordinates?: [number, number, number];
  };
}

let cache: { ts: number; events: EarthquakeEvent[]; source: string } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function inferSeismicZone(lat: number, lon: number): string {
  if ((lat >= 28 && lon >= 74 && lon <= 97) || (lat >= 24 && lon >= 90)) {
    return "BIS Zone IV/V (Himalayan / NE Thrust)";
  }
  if (lat >= 22 && lat <= 25 && lon >= 68 && lon <= 72) {
    return "BIS Zone V (Kutch Rift)";
  }
  if (lon >= 91 && lat <= 15) {
    return "BIS Zone V (Andaman Subduction Arc)";
  }
  return "BIS Zone II/III (Peninsular Shield / Margin)";
}

const FALLBACK_QUAKES: EarthquakeEvent[] = [
  {
    id: "fallback-eq-1",
    title: "M 4.4 - 38 km NNE of Joshimath, Uttarakhand",
    place: "38 km NNE of Joshimath, Uttarakhand",
    magnitude: 4.4,
    depthKm: 12.0,
    timeIso: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    coords: [79.68, 30.82],
    url: "https://earthquake.usgs.gov/",
    seismicZoneHint: "BIS Zone V (Himalayan Thrust)",
  },
  {
    id: "fallback-eq-2",
    title: "M 4.8 - Andaman Sea (115 km ESE of Port Blair)",
    place: "Andaman Sea, India Region",
    magnitude: 4.8,
    depthKm: 32.5,
    timeIso: new Date(Date.now() - 1000 * 60 * 540).toISOString(),
    coords: [93.6, 11.2],
    url: "https://earthquake.usgs.gov/",
    seismicZoneHint: "BIS Zone V (Andaman Subduction Arc)",
  },
  {
    id: "fallback-eq-3",
    title: "M 3.9 - 24 km E of Bhuj, Gujarat",
    place: "Kutch Region, Gujarat",
    magnitude: 3.9,
    depthKm: 10.0,
    timeIso: new Date(Date.now() - 1000 * 60 * 1120).toISOString(),
    coords: [69.92, 23.25],
    url: "https://earthquake.usgs.gov/",
    seismicZoneHint: "BIS Zone V (Kutch Rift)",
  },
];

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      events: cache.events,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  const startTime = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const url =
    `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson` +
    `&starttime=${startTime}&minlatitude=4&maxlatitude=39&minlongitude=65&maxlongitude=99&minmagnitude=2.5&limit=80`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) throw new Error(`USGS HTTP ${res.status}`);
    const data = (await res.json()) as { features?: UsgsFeature[] };

    const events: EarthquakeEvent[] = (data.features ?? [])
      .filter((f) => f.geometry?.coordinates && f.geometry.coordinates.length >= 2)
      .map((f) => {
        const [lon, lat, depth] = f.geometry.coordinates!;
        return {
          id: f.id,
          title: f.properties.title ?? `M ${f.properties.mag ?? 3.0} Earthquake`,
          place: f.properties.place ?? "Indian Subcontinent",
          magnitude: Number((f.properties.mag ?? 3.0).toFixed(1)),
          depthKm: Number((depth ?? 10).toFixed(1)),
          timeIso: new Date(f.properties.time ?? Date.now()).toISOString(),
          coords: [lon, lat],
          url: f.properties.url ?? "https://earthquake.usgs.gov/",
          seismicZoneHint: inferSeismicZone(lat, lon),
        };
      });

    cache = { ts: Date.now(), events, source: "usgs-live" };
    return NextResponse.json({
      events,
      source: "usgs-live",
      updatedAt: new Date(cache.ts).toISOString(),
    });
  } catch {
    return NextResponse.json({
      events: FALLBACK_QUAKES,
      source: "fallback",
      updatedAt: new Date().toISOString(),
    });
  }
}
