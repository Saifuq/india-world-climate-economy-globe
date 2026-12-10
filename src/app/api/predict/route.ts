import { NextRequest, NextResponse } from "next/server";
import {
  INDIA_ENERGY_ASSETS,
  INDIA_PORTS,
  INDIA_RIVER_BASINS,
  INDIA_STATES_DATA,
} from "@/data/india-economics";
import {
  EarthquakeEvent,
  IncidentEvent,
  LayerId,
  PredictionReport,
  WeatherStation,
} from "@/types/atlas";

interface PredictRequestBody {
  question?: string;
  activeLayers?: LayerId[];
  selectedStateCode?: string;
  horizonHours?: number;
  weatherStations?: WeatherStation[];
  earthquakes?: EarthquakeEvent[];
  incidents?: IncidentEvent[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildQuantitativePrediction(body: PredictRequestBody): PredictionReport {
  const wx = body.weatherStations ?? [];
  const quakes = body.earthquakes ?? [];
  const incidents = body.incidents ?? [];
  const horizonHours = clamp(Number(body.horizonHours ?? 24), 6, 24);

  const state = body.selectedStateCode
    ? INDIA_STATES_DATA.find((s) => s.code === body.selectedStateCode)
    : undefined;

  // 1. Solar & Wind Production Forecast (Next 24h)
  const energyStations = wx.filter((w) => w.role === "Energy");
  const solarSource = energyStations.length > 0 ? energyStations : wx;
  const avgSolarWm2 =
    solarSource.length > 0
      ? solarSource.reduce((acc, w) => acc + w.solarRadiationWm2, 0) / solarSource.length
      : 540;
  const avgCloudPct =
    solarSource.length > 0
      ? solarSource.reduce((acc, w) => acc + w.cloudCoverPct, 0) / solarSource.length
      : 22;

  const avgWind24h =
    wx.length > 0
      ? wx.reduce((acc, w) => {
          const slice = w.hourlyWind.slice(0, horizonHours);
          const mean =
            slice.length > 0
              ? slice.reduce((a, b) => a + b, 0) / slice.length
              : w.windSpeedKmh;
          return acc + mean;
        }, 0) / wx.length
      : 13;

  // Empirical daytime-equivalent capacity factor estimate from irradiance + cloud attenuation
  const solarCapacityFactorPct = Number(
    clamp((avgSolarWm2 / 950) * (1 - avgCloudPct / 220) * 100, 12, 86).toFixed(1)
  );
  const totalSolarWindMw = INDIA_ENERGY_ASSETS.filter(
    (a) => a.type === "Solar Park" || a.type === "Wind Cluster"
  ).reduce((s, a) => s + a.capacityMw, 0);

  // Scale 24h estimated MWh assuming ~7.5 effective peak solar/wind equivalent hours weighted by live index
  const projectedRenewableMwh24h = Math.round(
    totalSolarWindMw * (solarCapacityFactorPct / 100) * 6.8 +
      (avgWind24h / 25) * 45000
  );

  // 2. Monsoon & Basin Runoff Risk Score (0-100)
  const totalRain24hMax = wx.reduce((maxR, w) => {
    const sum = w.hourlyRain.slice(0, horizonHours).reduce((a, b) => a + b, 0);
    return Math.max(maxR, sum);
  }, 0);
  const rainyStations = wx.filter((w) => w.rainMm > 0.2 || w.precipProbPct >= 50).length;
  const monsoonFloodRiskScore = Math.round(
    clamp(totalRain24hMax * 1.45 + rainyStations * 2.2 + incidents.length * 3.5, 8, 95)
  );

  // 3. Port & Maritime Logistics Risk Score (0-100)
  const portStations = wx.filter((w) => w.role === "Port" || w.role === "Ocean");
  const maxPortGust = portStations.reduce(
    (mx, w) => Math.max(mx, w.windGustsKmh),
    18
  );
  const portLogisticsRiskScore = Math.round(
    clamp((maxPortGust - 12) * 1.9 + totalRain24hMax * 0.65, 5, 92)
  );

  // 4. Heat Stress & Airshed Productivity Index (0-100)
  const peakTemp = wx.reduce((mx, w) => Math.max(mx, w.apparentTempC), 28);
  const worstAqi = wx.reduce((mx, w) => Math.max(mx, w.usAqi), 80);
  const heatStressIndexScore = Math.round(
    clamp((peakTemp - 24) * 2.1 + (worstAqi - 50) * 0.14, 10, 96)
  );

  const hottest = [...wx].sort((a, b) => b.temperatureC - a.temperatureC)[0];
  const windiest = [...wx].sort((a, b) => b.windSpeedKmh - a.windSpeedKmh)[0];
  const rainiest = [...wx].sort((a, b) => {
    const ar = a.hourlyRain.slice(0, horizonHours).reduce((x, y) => x + y, 0);
    const br = b.hourlyRain.slice(0, horizonHours).reduce((x, y) => x + y, 0);
    return br - ar;
  })[0];
  const maxQuake = [...quakes].sort((a, b) => b.magnitude - a.magnitude)[0];

  const totalPortCargo = Math.round(
    INDIA_PORTS.reduce((s, p) => s + p.throughputMmt, 0)
  );
  const totalIrrigationLakhHa = Math.round(
    INDIA_RIVER_BASINS.reduce((s, b) => s + b.irrigationLakhHa, 0)
  );

  const climateSummary = [
    hottest ? `Peak surface heat: ${hottest.name} at ${hottest.temperatureC}°C` : null,
    windiest ? `Strongest surface wind: ${windiest.name} at ${windiest.windSpeedKmh} km/h` : null,
    rainiest
      ? `24h max rainfall accumulation near ${rainiest.name} (${rainiest.hourlyRain
          .slice(0, horizonHours)
          .reduce((a, b) => a + b, 0)
          .toFixed(1)} mm)`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const stateGrowthOutlook = state
    ? `${state.name} is growing at ${state.growthPct}% YoY (₹${state.gsdpLakhCr}L Cr GSDP) with ${state.renewableGw} GW clean power and ${state.climateRisk.toLowerCase()} climate exposure (${state.primaryHazard}).`
    : `National tracked capacity spans ${totalPortCargo} MMT maritime freight, ${totalIrrigationLakhHa} Lakh Ha basin irrigation, and ${(totalSolarWindMw / 1000).toFixed(1)} GW in major solar/wind hubs.`;

  const productionImpact = `Predicted ${horizonHours}h utility renewable output across tracked parks is ~${projectedRenewableMwh24h.toLocaleString("en-IN")} MWh (${solarCapacityFactorPct}% solar index). Maritime port operations carry a ${portLogisticsRiskScore}/100 weather disruption risk (max coastal gust ${maxPortGust} km/h).`;

  const quakeLine = maxQuake
    ? `Latest USGS tremor is M${maxQuake.magnitude} near ${maxQuake.place}.`
    : "No major M4.5+ seismic disruptions recorded.";

  const questionPrefix = body.question?.trim()
    ? `Focused on "${body.question.trim()}": `
    : "";

  const recommendedAction = `${questionPrefix}${
    monsoonFloodRiskScore >= 55
      ? "Monitor river reservoir release gates and shift coastal shipping schedules where gusts exceed 35 km/h."
      : "Favorable synoptic window for highway/DFC freight movement, daytime solar dispatch, and port turnaround."
  } ${quakeLine}`;

  return {
    headline: state
      ? `${state.name} — ${horizonHours}h Production & Climate Forecast`
      : `India ${horizonHours}h Production, Climate & Logistics Forecast`,
    horizonHours,
    solarCapacityFactorPct,
    projectedRenewableMwh24h,
    monsoonFloodRiskScore,
    portLogisticsRiskScore,
    heatStressIndexScore,
    stateGrowthOutlook,
    climateSummary,
    productionImpact,
    recommendedAction,
    mode: "quantitative-model",
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PredictRequestBody;
    const report = buildQuantitativePrediction(body);
    const geminiKey = process.env.GEMINI_API_KEY?.trim();

    if (!geminiKey) {
      return NextResponse.json(report);
    }

    const prompt = `Write 3 short, plain-English sentences summarizing this India regional production & weather forecast for Saif's Atlas (no buzzwords, clear human tone):
Question: ${body.question || "General India forecast"}
Headline: ${report.headline}
Solar Index: ${report.solarCapacityFactorPct}%, Projected 24h RE: ${report.projectedRenewableMwh24h} MWh
Monsoon Risk: ${report.monsoonFloodRiskScore}/100, Port Risk: ${report.portLogisticsRiskScore}/100
Climate: ${report.climateSummary}
Economy: ${report.stateGrowthOutlook}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json(report);
    }

    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return NextResponse.json(report);
    }

    return NextResponse.json({
      ...report,
      aiNarrative: text,
      mode: "quantitative-plus-ai",
    });
  } catch {
    return NextResponse.json(buildQuantitativePrediction({}));
  }
}
