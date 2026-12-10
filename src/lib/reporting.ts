import { INDIA_PORTS, INDIA_STATES_DATA } from "@/data/india-economics";
import { INDIA_MACRO_ECONOMICS } from "@/data/intel-transport-data";
import {
  EarthquakeEvent,
  GdeltEvent,
  IncidentEvent,
  IndustryAlertTrigger,
  LiveAlertPin,
  PredictionReport,
  WeatherStation,
} from "@/types/atlas";

export interface PortReadinessItem {
  id: string;
  name: string;
  state: string;
  throughputMmt: number;
  windKmh: number;
  rainMm: number;
  status: "Clear" | "Advisory" | "Constrained";
  riskScore: number;
}

export interface ShockSimulationResult {
  adjustedSolarMwh24h: number;
  solarDeratingLossPct: number;
  adjustedFloodRiskScore: number;
  adjustedPortRiskScore: number;
  extraLogisticsDelayHrs: number;
  recommendedPosture: string;
}

/** Simulates multi-variable monsoon, heatwave & port delay stress on production & supply chain. */
export function simulateShockScenario(params: {
  baseReport: PredictionReport | null;
  monsoonSurgePct: number;
  heatwaveDeltaC: number;
  portDelayPct: number;
}): ShockSimulationResult {
  const baseMwh = params.baseReport?.projectedRenewableMwh24h ?? 75000;
  const baseFlood = params.baseReport?.monsoonFloodRiskScore ?? 28;
  const basePort = params.baseReport?.portLogisticsRiskScore ?? 22;

  // Silicon PV cell temperature coefficient (~ -0.42% power loss per °C above 25°C STC)
  const thermalDeratingPct = Number((params.heatwaveDeltaC * 0.42 + params.monsoonSurgePct * 0.18).toFixed(1));
  const adjustedSolarMwh24h = Math.max(
    1000,
    Math.round(baseMwh * (1 - thermalDeratingPct / 100))
  );

  const adjustedFloodRiskScore = Math.min(
    100,
    Math.round(baseFlood + params.monsoonSurgePct * 0.65)
  );
  const adjustedPortRiskScore = Math.min(
    100,
    Math.round(basePort + params.portDelayPct * 0.85 + params.monsoonSurgePct * 0.25)
  );
  const extraLogisticsDelayHrs = Number(
    ((params.portDelayPct * 0.35 + params.monsoonSurgePct * 0.18)).toFixed(1)
  );

  let recommendedPosture = "Normal operations across freight rail, coastal ports, and solar dispatch.";
  if (adjustedFloodRiskScore >= 70 || adjustedPortRiskScore >= 70) {
    recommendedPosture =
      "High Alert: Shift time-sensitive cargo from highway/coastal feeder to WDFC/EDFC rail and stage battery storage.";
  } else if (adjustedFloodRiskScore >= 50 || adjustedPortRiskScore >= 50 || params.heatwaveDeltaC >= 3) {
    recommendedPosture =
      "Watch Posture: Offset afternoon PV thermal derating with wind/hydro dispatch and stagger port crane windows.";
  }

  return {
    adjustedSolarMwh24h,
    solarDeratingLossPct: thermalDeratingPct,
    adjustedFloodRiskScore,
    adjustedPortRiskScore,
    extraLogisticsDelayHrs,
    recommendedPosture,
  };
}

function findNearestStation(
  coords: [number, number],
  stations: WeatherStation[]
): WeatherStation | undefined {
  let best: WeatherStation | undefined;
  let bestDist = Infinity;
  for (const st of stations) {
    const dx = st.coords[0] - coords[0];
    const dy = st.coords[1] - coords[1];
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best;
}

/** Evaluates coastal weather risk across India's 14 tracked commercial ports. */
export function evaluateSupplyChainReadiness(
  weatherStations: WeatherStation[]
): PortReadinessItem[] {
  return INDIA_PORTS.map((port) => {
    const wx = findNearestStation(port.coords, weatherStations);
    const windKmh = wx ? Number(wx.windSpeedKmh.toFixed(1)) : 12;
    const rainMm = wx ? Number(wx.rainMm.toFixed(1)) : 0;
    const riskScore = Math.min(100, Math.round(windKmh * 1.9 + rainMm * 8));
    const status: PortReadinessItem["status"] =
      riskScore >= 58 ? "Constrained" : riskScore >= 36 ? "Advisory" : "Clear";

    return {
      id: port.id,
      name: port.name,
      state: port.state,
      throughputMmt: port.throughputMmt,
      windKmh,
      rainMm,
      status,
      riskScore,
    };
  }).sort((a, b) => b.riskScore - a.riskScore);
}

/** Synthesizes real-time alert escalation triggers across weather, seismic, threats & supply chain. */
export function evaluateEarlyWarningAlerts(params: {
  weatherStations: WeatherStation[];
  earthquakes: EarthquakeEvent[];
  incidents: IncidentEvent[];
  liveAlerts: LiveAlertPin[];
  gdeltEvents: GdeltEvent[];
}): IndustryAlertTrigger[] {
  const alerts: IndustryAlertTrigger[] = [];

  for (const st of params.weatherStations) {
    if (st.windSpeedKmh >= 24) {
      alerts.push({
        id: `alt-wind-${st.id}`,
        domain: "SUPPLY_CHAIN",
        severity: st.windSpeedKmh >= 34 ? "Critical" : "High",
        title: `Sustained Surface Wind Corridor`,
        location: `${st.name}, ${st.state}`,
        metricValue: `${st.windSpeedKmh.toFixed(1)} km/h`,
        actionHint: "Check crane lifts & highway crosswind windows",
      });
    }
    if (st.temperatureC >= 37) {
      alerts.push({
        id: `alt-heat-${st.id}`,
        domain: "CLIMATE_GRID",
        severity: st.temperatureC >= 41 ? "Critical" : "High",
        title: `Peak Demand & PV Thermal Derating`,
        location: `${st.name}, ${st.state}`,
        metricValue: `${st.temperatureC.toFixed(1)}°C`,
        actionHint: "Monitor transformer load & solar cell derating",
      });
    }
    if (st.rainMm >= 2) {
      alerts.push({
        id: `alt-rain-${st.id}`,
        domain: "SUPPLY_CHAIN",
        severity: st.rainMm >= 8 ? "Critical" : "Watch",
        title: `Active Rainfall Runoff Advisory`,
        location: `${st.name}, ${st.state}`,
        metricValue: `${st.rainMm.toFixed(1)} mm`,
        actionHint: "Stage drainage checks & agro-rail dispatch",
      });
    }
  }

  for (const eq of params.earthquakes.filter((q) => q.magnitude >= 4.5).slice(0, 4)) {
    alerts.push({
      id: `alt-eq-${eq.id}`,
      domain: "SEISMIC",
      severity: eq.magnitude >= 5.5 ? "Critical" : "High",
      title: `Seismic Event Inspection Zone`,
      location: eq.place,
      metricValue: `M${eq.magnitude.toFixed(1)} · ${eq.depthKm} km`,
      actionHint: "Inspect rail bridges, pipelines & grid substations",
    });
  }

  for (const pin of params.liveAlerts.slice(0, 4)) {
    alerts.push({
      id: `alt-pin-${pin.id}`,
      domain: "THREAT_INTEL",
      severity: pin.severity === "Moderate" ? "Watch" : pin.severity,
      title: pin.title,
      location: `${pin.source} Alert Feed`,
      metricValue: pin.severity,
      actionHint: pin.detail.slice(0, 64),
    });
  }

  for (const gd of params.gdeltEvents.filter((g) => g.goldstein <= -4).slice(0, 3)) {
    alerts.push({
      id: `alt-gd-${gd.id}`,
      domain: "THREAT_INTEL",
      severity: gd.goldstein <= -7 ? "Critical" : "High",
      title: `GDELT Geopolitical Friction Signal`,
      location: gd.place,
      metricValue: `Goldstein ${gd.goldstein.toFixed(1)}`,
      actionHint: "Review trade corridor & commodity hedge exposure",
    });
  }

  const order: Record<IndustryAlertTrigger["severity"], number> = {
    Critical: 0,
    High: 1,
    Watch: 2,
  };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Generates a clean CSV operations dataset ready for Excel, Power BI, or compliance archiving. */
export function buildOperationsCsv(params: {
  generatedIso: string;
  weatherStations: WeatherStation[];
  alerts: IndustryAlertTrigger[];
  report: PredictionReport | null;
}): string {
  const lines: string[] = [];
  lines.push("SECTION,ENTITY,REGION,METRIC_1,METRIC_2,METRIC_3,NOTES");

  lines.push(
    [
      "MACRO_KPI",
      "India National Economy",
      "All India",
      `GDP $${INDIA_MACRO_ECONOMICS.gdpUsdTrillion}T`,
      `Growth ${INDIA_MACRO_ECONOMICS.realGrowthPct}%`,
      `Exports $${INDIA_MACRO_ECONOMICS.exportsAnnualBnUsd}B`,
      `Generated ${params.generatedIso}`,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  if (params.report) {
    lines.push(
      [
        "PREDICTION_MODEL",
        params.report.headline,
        `${params.report.horizonHours}h Horizon`,
        `Solar ${params.report.solarCapacityFactorPct}%`,
        `FloodRisk ${params.report.monsoonFloodRiskScore}/100`,
        `PortRisk ${params.report.portLogisticsRiskScore}/100`,
        params.report.recommendedAction,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  for (const al of params.alerts) {
    lines.push(
      [
        "EARLY_WARNING",
        al.title,
        al.location,
        al.severity,
        al.metricValue,
        al.domain,
        al.actionHint,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  for (const st of params.weatherStations) {
    lines.push(
      [
        "WEATHER_STATION",
        st.name,
        st.state,
        `Temp ${st.temperatureC}C`,
        `Wind ${st.windSpeedKmh}km/h`,
        `Solar ${st.solarRadiationWm2}W/m2`,
        `Rain ${st.rainMm}mm | PM2.5 ${st.pm25}`,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  for (const state of INDIA_STATES_DATA) {
    lines.push(
      [
        "STATE_ECONOMY",
        state.name,
        state.code,
        `GSDP_INR_L_Cr ${state.gsdpLakhCr}`,
        `Growth ${state.growthPct}%`,
        `Renewable ${state.renewableGw}GW`,
        `SDG ${state.sdgScore}/100 | ${state.climateRisk}`,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  return lines.join("\n");
}
