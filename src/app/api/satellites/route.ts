import { NextResponse } from "next/server";
import { FALLBACK_INDIA_SATELLITES } from "@/lib/satellite-math";
import { OmmSatelliteRecord } from "@/types/atlas";

let cache: { ts: number; satellites: OmmSatelliteRecord[]; source: string } | null = null;
const CACHE_TTL_MS = 2 * 60 * 60 * 1000; // Respect CelesTrak 2-hour cache policy

const TARGET_NORAD_META: Record<number, { agency: string; role: string }> = {
  41752: { agency: "ISRO", role: "Geostationary Weather & Cyclone Imager (74°E)" }, // INSAT-3DR
  59008: { agency: "ISRO", role: "Next-Gen Monsoon, Atmospheric Sounder & Disaster Relay" }, // INSAT-3DS
  39215: { agency: "ISRO", role: "Geostationary Meteorological Sounder (82°E)" }, // INSAT-3D
  54361: { agency: "ISRO", role: "Ocean Color, Sea-Surface Wind Scatterometer & Chlorophyll" }, // EOS-06
  44804: { agency: "ISRO", role: "Sub-Meter Urban Infrastructure, Corridor & Smart City Mapping" }, // CARTOSAT-3
  41877: { agency: "ISRO", role: "Crop Acreage, Forest Cover & Water Basin Remote Sensing" }, // RESOURCESAT-2A
  44233: { agency: "ISRO", role: "All-Weather X-Band SAR Flood & Coastal Monitoring" }, // RISAT-2B
  43286: { agency: "ISRO", role: "NavIC Regional Positioning & Freight/Maritime Timing (55°E)" }, // IRNSS-1I
  25544: { agency: "NASA/ROS", role: "Low-Earth Orbit Microgravity & Earth Horizon Observation" }, // ISS
};

const MATCH_PREFIXES = [
  "INSAT-3D",
  "EOS-06",
  "OCEANSAT",
  "CARTOSAT-3",
  "RESOURCESAT-2A",
  "RISAT-2B",
  "ISS (ZARYA)",
];

async function fetchCelesTrakGroup(group: string): Promise<OmmSatelliteRecord[]> {
  const res = await fetch(
    `https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=json`,
    {
      signal: AbortSignal.timeout(7000),
      headers: { "User-Agent": "Saif-India-Atlas/1.0" },
      cache: "no-store",
    }
  );
  if (!res.ok) throw new Error(`CelesTrak ${group} HTTP ${res.status}`);
  const data = (await res.json()) as OmmSatelliteRecord[];
  return Array.isArray(data) ? data : [];
}

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      satellites: cache.satellites,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  try {
    const settled = await Promise.allSettled([
      fetchCelesTrakGroup("weather"),
      fetchCelesTrakGroup("resource"),
      fetchCelesTrakGroup("stations"),
    ]);

    const combinedRaw: OmmSatelliteRecord[] = [];
    for (const res of settled) {
      if (res.status === "fulfilled") {
        combinedRaw.push(...res.value);
      }
    }

    if (combinedRaw.length === 0) {
      throw new Error("All CelesTrak groups returned empty");
    }

    const dedup = new Map<number, OmmSatelliteRecord>();
    for (const sat of combinedRaw) {
      const noradId = Number(sat.NORAD_CAT_ID);
      const isTargetId = Boolean(TARGET_NORAD_META[noradId]);
      const isTargetName = MATCH_PREFIXES.some((p) =>
        sat.OBJECT_NAME.toUpperCase().includes(p)
      );
      if (!isTargetId && !isTargetName) continue;

      const meta = TARGET_NORAD_META[noradId];
      dedup.set(noradId, {
        ...sat,
        agency: meta?.agency ?? (sat.OBJECT_NAME.includes("ISS") ? "NASA/ROS" : "ISRO"),
        missionRole: meta?.role ?? "Earth Observation & Telemetry",
      });
    }

    // Backfill NavIC or any satellite not in weather/resource groups
    for (const fb of FALLBACK_INDIA_SATELLITES) {
      const id = Number(fb.NORAD_CAT_ID);
      if (!dedup.has(id)) {
        dedup.set(id, fb);
      }
    }

    const enriched = Array.from(dedup.values()).slice(0, 12);
    cache = { ts: Date.now(), satellites: enriched, source: "celestrak-live" };

    return NextResponse.json({
      satellites: enriched,
      source: "celestrak-live",
      updatedAt: new Date(cache.ts).toISOString(),
    });
  } catch {
    cache = {
      ts: Date.now(),
      satellites: FALLBACK_INDIA_SATELLITES,
      source: "fallback-ephemeris",
    };
    return NextResponse.json({
      satellites: FALLBACK_INDIA_SATELLITES,
      source: "fallback-ephemeris",
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }
}
