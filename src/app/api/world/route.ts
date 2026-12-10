import { NextResponse } from "next/server";
import { EarthquakeEvent, IncidentEvent, WorldCityMetric } from "@/types/atlas";

const WORLD_CITIES_META: {
  id: string;
  city: string;
  country: string;
  coords: [number, number];
  gdpTrillionUsd: number;
  growthPct: number;
  cleanSharePct: number;
  tradeRole: string;
}[] = [
  {
    id: "w-del",
    city: "New Delhi",
    country: "India",
    coords: [77.21, 28.61],
    gdpTrillionUsd: 4.19,
    growthPct: 7.2,
    cleanSharePct: 45,
    tradeRole: "South Asia Growth Anchor & Digital DPI Hub",
  },
  {
    id: "w-bom",
    city: "Mumbai",
    country: "India",
    coords: [72.88, 19.07],
    gdpTrillionUsd: 4.19,
    growthPct: 7.2,
    cleanSharePct: 45,
    tradeRole: "IMEC Western Gateway & Subsea Cable Hub",
  },
  {
    id: "w-dxb",
    city: "Dubai",
    country: "UAE",
    coords: [55.27, 25.2],
    gdpTrillionUsd: 0.54,
    growthPct: 4.1,
    cleanSharePct: 24,
    tradeRole: "IMEC Middle East Transit & CEPA Partner",
  },
  {
    id: "w-sin",
    city: "Singapore",
    country: "Singapore",
    coords: [103.82, 1.35],
    gdpTrillionUsd: 0.53,
    growthPct: 2.8,
    cleanSharePct: 14,
    tradeRole: "Malacca Transshipment & Top FDI Source",
  },
  {
    id: "w-tyo",
    city: "Tokyo",
    country: "Japan",
    coords: [139.69, 35.69],
    gdpTrillionUsd: 4.07,
    growthPct: 1.1,
    cleanSharePct: 27,
    tradeRole: "DMIC / High-Speed Rail Technology Partner",
  },
  {
    id: "w-fra",
    city: "Frankfurt",
    country: "Germany",
    coords: [8.68, 50.11],
    gdpTrillionUsd: 4.66,
    growthPct: 0.8,
    cleanSharePct: 58,
    tradeRole: "EU Precision Engineering & Green Hydrogen",
  },
  {
    id: "w-lon",
    city: "London",
    country: "United Kingdom",
    coords: [-0.13, 51.51],
    gdpTrillionUsd: 3.59,
    growthPct: 1.4,
    cleanSharePct: 51,
    tradeRole: "Global Green Finance & Services Corridor",
  },
  {
    id: "w-nyc",
    city: "New York",
    country: "United States",
    coords: [-74.01, 40.71],
    gdpTrillionUsd: 29.18,
    growthPct: 2.6,
    cleanSharePct: 24,
    tradeRole: "#1 Export Destination for India Tech & Pharma",
  },
  {
    id: "w-sao",
    city: "São Paulo",
    country: "Brazil",
    coords: [-46.63, -23.55],
    gdpTrillionUsd: 2.19,
    growthPct: 3.0,
    cleanSharePct: 89,
    tradeRole: "Bio-Ethanol & Global South Agro Partner",
  },
  {
    id: "w-nbo",
    city: "Nairobi",
    country: "Kenya",
    coords: [36.82, -1.29],
    gdpTrillionUsd: 0.12,
    growthPct: 5.0,
    cleanSharePct: 87,
    tradeRole: "Indian Ocean East Africa Geothermal Hub",
  },
  {
    id: "w-syd",
    city: "Sydney",
    country: "Australia",
    coords: [151.21, -33.87],
    gdpTrillionUsd: 1.79,
    growthPct: 1.9,
    cleanSharePct: 39,
    tradeRole: "Critical Minerals (Lithium) & Quad Partner",
  },
  {
    id: "w-cai",
    city: "Cairo",
    country: "Egypt",
    coords: [31.24, 30.04],
    gdpTrillionUsd: 0.38,
    growthPct: 3.5,
    cleanSharePct: 18,
    tradeRole: "Suez Maritime Artery & IEX Cable Transit",
  },
];

let cache: {
  ts: number;
  cities: WorldCityMetric[];
  globalQuakes: EarthquakeEvent[];
  globalIncidents: IncidentEvent[];
  source: string;
} | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      cities: cache.cities,
      globalQuakes: cache.globalQuakes,
      globalIncidents: cache.globalIncidents,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  const lats = WORLD_CITIES_META.map((c) => c.coords[1]).join(",");
  const lons = WORLD_CITIES_META.map((c) => c.coords[0]).join(",");
  const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,wind_speed_10m,rain,cloud_cover`;

  const eqStart = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const eqUrl = `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${eqStart}&minmagnitude=4.5&limit=50`;
  const eonetUrl = "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=30";

  const [wxRes, eqRes, incRes] = await Promise.allSettled([
    fetch(wxUrl, { signal: AbortSignal.timeout(8000), cache: "no-store" }),
    fetch(eqUrl, { signal: AbortSignal.timeout(8000), cache: "no-store" }),
    fetch(eonetUrl, { signal: AbortSignal.timeout(8000), cache: "no-store" }),
  ]);

  let wxArr: { current?: { temperature_2m?: number; wind_speed_10m?: number; rain?: number } }[] = [];
  let wxLive = false;
  if (wxRes.status === "fulfilled" && wxRes.value.ok) {
    try {
      const json = await wxRes.value.json();
      wxArr = Array.isArray(json) ? json : [json];
      wxLive = true;
    } catch {
      // Fall back cleanly if Open-Meteo JSON body aborts
    }
  }

  const cities: WorldCityMetric[] = WORLD_CITIES_META.map((c, idx) => {
    const cur = wxArr[idx]?.current;
    return {
      ...c,
      temperatureC: Number((cur?.temperature_2m ?? 22).toFixed(1)),
      windSpeedKmh: Number((cur?.wind_speed_10m ?? 12).toFixed(1)),
      rainMm: Number((cur?.rain ?? 0).toFixed(1)),
    };
  });

  let globalQuakes: EarthquakeEvent[] = [];
  if (eqRes.status === "fulfilled" && eqRes.value.ok) {
    try {
      const json = (await eqRes.value.json()) as {
        features?: {
          id: string;
          properties: { mag?: number; place?: string; time?: number; url?: string; title?: string };
          geometry: { coordinates?: [number, number, number] };
        }[];
      };
      globalQuakes = (json.features ?? [])
        .filter((f) => f.geometry?.coordinates && f.geometry.coordinates.length >= 2)
        .map((f) => ({
          id: f.id,
          title: f.properties.title ?? "Global Seismic Event",
          place: f.properties.place ?? "Global",
          magnitude: Number((f.properties.mag ?? 4.5).toFixed(1)),
          depthKm: Number((f.geometry.coordinates?.[2] ?? 10).toFixed(1)),
          timeIso: new Date(f.properties.time ?? Date.now()).toISOString(),
          coords: [f.geometry.coordinates![0], f.geometry.coordinates![1]],
          url: f.properties.url ?? "https://earthquake.usgs.gov/",
          seismicZoneHint: "Global Tectonic Belt",
        }));
    } catch {
      // Ignore partial USGS payload errors
    }
  }

  const globalIncidents: IncidentEvent[] = [];
  if (incRes.status === "fulfilled" && incRes.value.ok) {
    try {
      const json = (await incRes.value.json()) as {
        events?: {
          id: string;
          title: string;
          link?: string;
          categories?: { title: string }[];
          geometry?: { date: string; coordinates: number[] }[];
        }[];
      };
      for (const ev of json.events ?? []) {
        const g = ev.geometry?.[ev.geometry.length - 1];
        if (!g || !Array.isArray(g.coordinates) || g.coordinates.length < 2) continue;
        const [lon, lat] = g.coordinates;
        if (typeof lon !== "number" || typeof lat !== "number") continue;
        globalIncidents.push({
          id: ev.id,
          title: ev.title,
          category: ev.categories?.[0]?.title ?? "Natural Event",
          dateIso: g.date ?? new Date().toISOString(),
          coords: [lon, lat],
          sourceUrl: ev.link ?? "https://eonet.gsfc.nasa.gov/",
          severity: "Watch",
          region: "Global",
          isLive: true,
        });
      }
    } catch {
      // Ignore partial EONET payload errors
    }
  }

  const source = wxLive ? "world-live" : "world-partial";
  cache = { ts: Date.now(), cities, globalQuakes, globalIncidents, source };

  return NextResponse.json({
    cities,
    globalQuakes,
    globalIncidents,
    source,
    updatedAt: new Date(cache.ts).toISOString(),
  });
}
