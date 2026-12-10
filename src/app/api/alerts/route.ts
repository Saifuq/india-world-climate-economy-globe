import { NextResponse } from "next/server";
import { LiveAlertPin } from "@/types/atlas";

let cache: { ts: number; alerts: LiveAlertPin[]; source: string } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function extractTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim() : "";
}

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      alerts: cache.alerts,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  const alerts: LiveAlertPin[] = [];

  const [gdacsRes, usgsGlobalRes, eonetRes] = await Promise.allSettled([
    fetch("https://www.gdacs.org/xml/rss_7d.xml", {
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    }),
    fetch(
      `https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=${
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
      }&minmagnitude=4.5&limit=25`,
      { signal: AbortSignal.timeout(7000), cache: "no-store" }
    ),
    fetch("https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=20", {
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    }),
  ]);

  if (gdacsRes.status === "fulfilled" && gdacsRes.value.ok) {
    try {
      const xml = await gdacsRes.value.text();
      const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
      for (let i = 0; i < Math.min(items.length, 20); i++) {
        const blk = items[i];
        const title = extractTag(blk, "title");
        const link = extractTag(blk, "link");
        const point = extractTag(blk, "georss:point");
        const parts = point.split(/\s+/).map(Number);
        if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
          alerts.push({
            id: `gdacs-${i}`,
            title: title || "GDACS Global Hazard Alert",
            source: "GDACS",
            severity: title.toLowerCase().includes("red") ? "Critical" : "High",
            coords: [parts[1], parts[0]],
            detail: extractTag(blk, "gdacs:severity") || "Global Disaster Alert Coordination",
            url: link,
          });
        }
      }
    } catch {
      // Ignore GDACS XML parse failure
    }
  }

  if (usgsGlobalRes.status === "fulfilled" && usgsGlobalRes.value.ok) {
    try {
      const json = (await usgsGlobalRes.value.json()) as {
        features?: {
          id: string;
          properties: { mag?: number; place?: string; title?: string; url?: string };
          geometry: { coordinates?: [number, number, number] };
        }[];
      };
      for (const f of (json.features ?? []).slice(0, 18)) {
        const [lon, lat, depth] = f.geometry.coordinates ?? [];
        if (typeof lon !== "number" || typeof lat !== "number") continue;
        const mag = f.properties.mag ?? 4.5;
        alerts.push({
          id: `al-eq-${f.id}`,
          title: f.properties.title ?? `M${mag} Earthquake`,
          source: "USGS",
          severity: mag >= 5.5 ? "Critical" : "High",
          coords: [lon, lat],
          detail: `Depth ${depth ?? 10} km · ${f.properties.place ?? "Tectonic Zone"}`,
          url: f.properties.url,
        });
      }
    } catch {
      // Ignore USGS parse failure
    }
  }

  if (eonetRes.status === "fulfilled" && eonetRes.value.ok) {
    try {
      const json = (await eonetRes.value.json()) as {
        events?: {
          id: string;
          title: string;
          link?: string;
          categories?: { title: string }[];
          geometry?: { coordinates: number[] }[];
        }[];
      };
      for (const ev of (json.events ?? []).slice(0, 14)) {
        const g = ev.geometry?.[ev.geometry.length - 1];
        if (!g || !Array.isArray(g.coordinates) || g.coordinates.length < 2) continue;
        const [lon, lat] = g.coordinates;
        if (typeof lon !== "number" || typeof lat !== "number") continue;
        alerts.push({
          id: `al-eo-${ev.id}`,
          title: ev.title,
          source: "EONET",
          severity: "Moderate",
          coords: [lon, lat],
          detail: ev.categories?.[0]?.title ?? "Earth Observatory Event",
          url: ev.link,
        });
      }
    } catch {
      // Ignore EONET parse failure
    }
  }

  const finalAlerts = alerts.slice(0, 47);
  cache = {
    ts: Date.now(),
    alerts: finalAlerts,
    source: finalAlerts.length > 0 ? "multi-feed-live" : "fallback",
  };

  return NextResponse.json({
    alerts: finalAlerts,
    source: cache.source,
    updatedAt: new Date(cache.ts).toISOString(),
  });
}
