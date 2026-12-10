import { NextResponse } from "next/server";
import { WEATHER_STATION_ANCHORS } from "@/data/india-economics";
import { WeatherStation } from "@/types/atlas";

interface CachedClimate {
  ts: number;
  stations: WeatherStation[];
  source: "open-meteo-live" | "fallback";
}

let cache: CachedClimate | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000;

interface OpenMeteoBatchItem {
  current?: {
    temperature_2m?: number;
    apparent_temperature?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    wind_gusts_10m?: number;
    rain?: number;
    cloud_cover?: number;
    shortwave_radiation?: number;
  };
  hourly?: {
    time?: string[];
    precipitation_probability?: number[];
    rain?: number[];
    wind_speed_10m?: number[];
  };
}

interface AirQualityBatchItem {
  current?: {
    pm2_5?: number;
    us_aqi?: number;
  };
}

function buildFallbackStations(): WeatherStation[] {
  return WEATHER_STATION_ANCHORS.map((anchor, idx) => {
    const isCoast = anchor.role === "Port" || anchor.role === "Ocean";
    const isMountain = anchor.role === "Mountain";
    const baseTemp = isMountain ? 6 + (idx % 6) : isCoast ? 28 + (idx % 4) : 25 + (idx % 8);
    const windSpeed = isCoast ? 18 + (idx % 12) : 9 + (idx % 10);
    return {
      id: anchor.id,
      name: anchor.name,
      state: anchor.state,
      role: anchor.role,
      coords: anchor.coords,
      temperatureC: baseTemp,
      apparentTempC: baseTemp + 1.5,
      windSpeedKmh: windSpeed,
      windDirectionDeg: isCoast ? 245 : 290,
      windGustsKmh: windSpeed + 8,
      rainMm: anchor.state === "Assam" || anchor.role === "Ocean" ? 1.4 : 0,
      precipProbPct: anchor.role === "Ocean" ? 45 : 15,
      cloudCoverPct: anchor.role === "Energy" ? 12 : 35,
      solarRadiationWm2: isMountain ? 680 : 590,
      pm25: anchor.id === "wx-del" ? 135 : 32,
      usAqi: anchor.id === "wx-del" ? 192 : 84,
      hourlyRain: Array(8).fill(0),
      hourlyWind: Array(8).fill(windSpeed),
      hourlyTimes: [],
    };
  });
}

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      stations: cache.stations,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  const lats = WEATHER_STATION_ANCHORS.map((s) => s.coords[1]).join(",");
  const lons = WEATHER_STATION_ANCHORS.map((s) => s.coords[0]).join(",");

  const wxUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
    `&current=temperature_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,rain,cloud_cover,shortwave_radiation` +
    `&hourly=rain,precipitation_probability,wind_speed_10m&forecast_days=2&timezone=Asia%2FKolkata`;

  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}` +
    `&current=pm2_5,us_aqi&timezone=Asia%2FKolkata`;

  try {
    const [wxRes, aqRes] = await Promise.all([
      fetch(wxUrl, { signal: AbortSignal.timeout(9000), cache: "no-store" }),
      fetch(aqUrl, { signal: AbortSignal.timeout(9000), cache: "no-store" }).catch(() => null),
    ]);

    if (!wxRes.ok) {
      throw new Error(`Open-Meteo HTTP ${wxRes.status}`);
    }

    const wxJson = (await wxRes.json()) as OpenMeteoBatchItem[] | OpenMeteoBatchItem;
    const wxArray: OpenMeteoBatchItem[] = Array.isArray(wxJson) ? wxJson : [wxJson];

    let aqArray: AirQualityBatchItem[] = [];
    if (aqRes && aqRes.ok) {
      const aqJson = (await aqRes.json()) as AirQualityBatchItem[] | AirQualityBatchItem;
      aqArray = Array.isArray(aqJson) ? aqJson : [aqJson];
    }

    // Current IST hour index alignment (first 24 hours from hourly array)
    const nowHour = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    ).getHours();

    const stations: WeatherStation[] = WEATHER_STATION_ANCHORS.map((anchor, i) => {
      const w = wxArray[i]?.current ?? {};
      const h = wxArray[i]?.hourly ?? {};
      const aq = aqArray[i]?.current ?? {};

      const startIdx = Math.min(Math.max(nowHour, 0), 23);
      const sliceRain = (h.rain ?? []).slice(startIdx, startIdx + 25);
      const sliceWind = (h.wind_speed_10m ?? []).slice(startIdx, startIdx + 25);
      const sliceTimes = (h.time ?? []).slice(startIdx, startIdx + 25);
      const probAtNow = (h.precipitation_probability ?? [])[startIdx] ?? 0;

      return {
        id: anchor.id,
        name: anchor.name,
        state: anchor.state,
        role: anchor.role,
        coords: anchor.coords,
        temperatureC: Number((w.temperature_2m ?? 26).toFixed(1)),
        apparentTempC: Number((w.apparent_temperature ?? w.temperature_2m ?? 27).toFixed(1)),
        windSpeedKmh: Number((w.wind_speed_10m ?? 10).toFixed(1)),
        windDirectionDeg: Math.round(w.wind_direction_10m ?? 240),
        windGustsKmh: Number((w.wind_gusts_10m ?? 15).toFixed(1)),
        rainMm: Number((w.rain ?? 0).toFixed(2)),
        precipProbPct: Math.round(probAtNow),
        cloudCoverPct: Math.round(w.cloud_cover ?? 20),
        solarRadiationWm2: Math.round(w.shortwave_radiation ?? 0),
        pm25: Number((aq.pm2_5 ?? 28).toFixed(1)),
        usAqi: Math.round(aq.us_aqi ?? 75),
        hourlyRain: sliceRain,
        hourlyWind: sliceWind,
        hourlyTimes: sliceTimes,
      };
    });

    cache = { ts: Date.now(), stations, source: "open-meteo-live" };

    return NextResponse.json({
      stations,
      source: "open-meteo-live",
      updatedAt: new Date(cache.ts).toISOString(),
    });
  } catch {
    const fallback = buildFallbackStations();
    cache = { ts: Date.now(), stations: fallback, source: "fallback" };
    return NextResponse.json({
      stations: fallback,
      source: "fallback",
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }
}
