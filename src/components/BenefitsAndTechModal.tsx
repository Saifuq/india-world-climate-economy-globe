"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Anchor,
  ArrowUpRight,
  Cpu,
  Download,
  Droplets,
  Factory,
  FileJson,
  LineChart,
  Printer,
  Satellite,
  ShieldAlert,
  SlidersHorizontal,
  Sprout,
  Sun,
  TrendingUp,
  X,
} from "lucide-react";
import {
  INDIA_ENERGY_ASSETS,
  INDIA_PORTS,
  INDIA_RIVER_BASINS,
  INDIA_STATES_DATA,
} from "@/data/india-economics";
import {
  INDIA_MACRO_ECONOMICS,
  NUCLEAR_FACILITIES,
} from "@/data/intel-transport-data";
import {
  buildOperationsCsv,
  evaluateEarlyWarningAlerts,
  evaluateSupplyChainReadiness,
  simulateShockScenario,
} from "@/lib/reporting";
import {
  EarthquakeEvent,
  GdeltEvent,
  IncidentEvent,
  LayerId,
  LiveAlertPin,
  PredictionReport,
  WeatherStation,
} from "@/types/atlas";

interface BenefitsAndTechModalProps {
  open: boolean;
  onClose: () => void;
  activeLayers: LayerId[];
  weatherStations: WeatherStation[];
  earthquakes: EarthquakeEvent[];
  incidents: IncidentEvent[];
  liveAlerts?: LiveAlertPin[];
  gdeltEvents?: GdeltEvent[];
}

type IndustryPlaybook = "SUPPLY_CHAIN" | "ENERGY_PREDICTION" | "ALERTS_THREATS" | "INDIA_GROWTH";

export function BenefitsAndTechModal({
  open,
  onClose,
  activeLayers,
  weatherStations,
  earthquakes,
  incidents,
  liveAlerts = [],
  gdeltEvents = [],
}: BenefitsAndTechModalProps) {
  const [selectedStateCode, setSelectedStateCode] = useState<string>("");
  const [horizonHours, setHorizonHours] = useState<number>(24);
  const [playbook, setPlaybook] = useState<IndustryPlaybook>("SUPPLY_CHAIN");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<PredictionReport | null>(null);

  const [monsoonSurgePct, setMonsoonSurgePct] = useState<number>(15);
  const [heatwaveDeltaC, setHeatwaveDeltaC] = useState<number>(2);
  const [portDelayPct, setPortDelayPct] = useState<number>(10);

  const shockResult = useMemo(
    () =>
      simulateShockScenario({
        baseReport: report,
        monsoonSurgePct,
        heatwaveDeltaC,
        portDelayPct,
      }),
    [report, monsoonSurgePct, heatwaveDeltaC, portDelayPct]
  );

  const runPrediction = async (stateCode: string, horizon: number) => {
    setLoading(true);
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedStateCode: stateCode || undefined,
          horizonHours: horizon,
          activeLayers,
          weatherStations,
          earthquakes,
          incidents,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as PredictionReport;
        setReport(json);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      runPrediction(selectedStateCode, horizonHours);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedStateCode, horizonHours]);

  const portReadiness = useMemo(
    () => evaluateSupplyChainReadiness(weatherStations),
    [weatherStations]
  );

  const earlyWarnings = useMemo(
    () =>
      evaluateEarlyWarningAlerts({
        weatherStations,
        earthquakes,
        incidents,
        liveAlerts,
        gdeltEvents,
      }),
    [weatherStations, earthquakes, incidents, liveAlerts, gdeltEvents]
  );

  const topGrowthStates = useMemo(
    () => [...INDIA_STATES_DATA].sort((a, b) => b.growthPct - a.growthPct).slice(0, 6),
    []
  );

  const topSolarHubs = useMemo(
    () => [...weatherStations].sort((a, b) => b.solarRadiationWm2 - a.solarRadiationWm2).slice(0, 6),
    [weatherStations]
  );

  if (!open) return null;

  const totalCargoMmt = Math.round(
    INDIA_PORTS.reduce((s, p) => s + p.throughputMmt, 0)
  );
  const totalIrrigationLakhHa = Math.round(
    INDIA_RIVER_BASINS.reduce((s, b) => s + b.irrigationLakhHa, 0)
  );
  const totalTrackedEnergyGw = (
    INDIA_ENERGY_ASSETS.reduce((s, e) => s + e.capacityMw, 0) / 1000
  ).toFixed(1);

  const triggerDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const csv = buildOperationsCsv({
      generatedIso: new Date().toISOString(),
      weatherStations,
      alerts: earlyWarnings,
      report,
    });
    triggerDownload(`saif-india-operations-report-${stamp}.csv`, csv, "text/csv;charset=utf-8;");
  };

  const handleExportJson = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const payload = {
      platform: "India & World Climate, Economy, Resources & Prediction Globe",
      author: "Mohammed Saifuddin Farooqui",
      generatedAt: new Date().toISOString(),
      playbook,
      macroEconomics: INDIA_MACRO_ECONOMICS,
      prediction: report,
      earlyWarningCount: earlyWarnings.length,
      earlyWarnings,
      portReadiness,
      nuclearFacilitiesCount: NUCLEAR_FACILITIES.length,
    };
    triggerDownload(
      `saif-india-briefing-${stamp}.json`,
      JSON.stringify(payload, null, 2),
      "application/json"
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white text-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Enterprise Executive Reporting Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-900">
              <span>Saifuddin Farooqui · Electronics &amp; BI Systems</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                {earlyWarnings.length} Active Alert Triggers
              </span>
            </div>
            <h1 className="font-editorial mt-1 text-2xl font-semibold text-slate-950">
              Industry Operations, Executive Reporting &amp; Prediction Studio
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
              Operational workflows and exportable reports for Supply Chain Logistics, Grid Forecasting,
              Early-Warning Alerts, Threat Watch, and India&apos;s Regional Growth.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-emerald-700 hover:bg-emerald-50"
            >
              <Download className="h-3.5 w-3.5 text-emerald-700" />
              Export CSV
            </button>
            <button
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-blue-700 hover:bg-blue-50"
            >
              <FileJson className="h-3.5 w-3.5 text-blue-800" />
              JSON Brief
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-950"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close reporting studio"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* 1. Industry Playbook Switcher */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                1. Industry Application Playbooks &amp; Live Operational Telemetry
              </h2>
              <span className="font-mono-tech text-[11px] text-slate-500">
                Snapshot synced with {weatherStations.length || 32} stations &amp; 36 States/UTs
              </span>
            </div>

            <div className="no-print mt-2.5 grid grid-cols-2 gap-2 md:grid-cols-4">
              {(
                [
                  {
                    id: "SUPPLY_CHAIN",
                    label: "Supply Chain & Ports",
                    sub: `${totalCargoMmt} MMT coastal capacity`,
                    icon: Anchor,
                  },
                  {
                    id: "ENERGY_PREDICTION",
                    label: "Grid & Energy Prediction",
                    sub: `${totalTrackedEnergyGw} GW tracked parks`,
                    icon: Sun,
                  },
                  {
                    id: "ALERTS_THREATS",
                    label: "Alerts & Threat Desk",
                    sub: `${earlyWarnings.length} active triggers`,
                    icon: ShieldAlert,
                  },
                  {
                    id: "INDIA_GROWTH",
                    label: "India Growth & Reporting",
                    sub: `$${INDIA_MACRO_ECONOMICS.gdpUsdTrillion}T · ${INDIA_MACRO_ECONOMICS.realGrowthPct}% YoY`,
                    icon: TrendingUp,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = playbook === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setPlaybook(tab.id)}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-blue-800 bg-blue-50/70 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? "text-blue-900" : "text-slate-500"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-900">
                        {tab.label}
                      </div>
                      <div className="truncate text-[11px] text-slate-600">{tab.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Playbook Panel */}
            <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              {playbook === "SUPPLY_CHAIN" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Maritime Port Weather Readiness &amp; Multimodal Corridor Dispatch
                      </h3>
                      <p className="text-xs text-slate-600">
                        Matches live Open-Meteo coastal winds and rainfall against India&apos;s 14 deepwater ports so dispatch teams can reroute containers before gusts stall crane operations.
                      </p>
                    </div>
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800">
                      DFC Rail vs Road: ~57% Lower Freight Cost
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {portReadiness.slice(0, 6).map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900">
                            {p.name}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {p.state} · {p.throughputMmt} MMT
                          </div>
                          <div className="mt-0.5 font-mono-tech text-[10px] text-slate-700">
                            Wind {p.windKmh} km/h · Rain {p.rainMm} mm
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            p.status === "Constrained"
                              ? "bg-rose-100 text-rose-800"
                              : p.status === "Advisory"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {p.status} ({p.riskScore})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {playbook === "ENERGY_PREDICTION" && (
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Clean Grid Generation &amp; Agro-Basin Forecasting
                    </h3>
                    <p className="text-xs text-slate-600">
                      Combines surface solar irradiance (W/m²) across 32 Indian telemetry hubs with 8 major river basins covering {totalIrrigationLakhHa} Lakh Ha of irrigated farmland.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {topSolarHubs.map((st) => (
                      <div
                        key={st.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {st.name}, {st.state}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Temp {st.temperatureC}°C · Wind {st.windSpeedKmh} km/h
                          </div>
                        </div>
                        <span className="font-mono-tech rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-900">
                          {Math.round(st.solarRadiationWm2)} W/m²
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {playbook === "ALERTS_THREATS" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Automated Early-Warning Alert Triage &amp; Threat Register
                      </h3>
                      <p className="text-xs text-slate-600">
                        Continuously evaluates live surface wind, heatwaves, earthquakes, GDACS bulletins, {NUCLEAR_FACILITIES.length} nuclear sites, and {gdeltEvents.length || 600} GDELT geopolitical signals.
                      </p>
                    </div>
                    <span className="font-mono-tech text-xs font-bold text-rose-700">
                      {earlyWarnings.length} Triggers Active
                    </span>
                  </div>
                  <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {earlyWarnings.length === 0 ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                        No threshold breaches detected across live station wind, heatwave, rainfall, or M4.5+ seismic telemetry right now.
                      </div>
                    ) : (
                      earlyWarnings.slice(0, 10).map((al) => (
                        <div
                          key={al.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span
                              className={`mr-2 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                al.severity === "Critical"
                                  ? "bg-rose-100 text-rose-800"
                                  : al.severity === "High"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-sky-100 text-sky-800"
                              }`}
                            >
                              {al.severity}
                            </span>
                            <span className="font-bold text-slate-900">{al.title}</span>
                            <span className="ml-2 text-slate-500">· {al.location}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono-tech font-semibold text-slate-800">
                              {al.metricValue}
                            </span>
                            <span className="hidden text-[11px] text-slate-500 sm:inline">
                              {al.actionHint}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {playbook === "INDIA_GROWTH" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        National Macroeconomic Output &amp; Fastest-Growing State Benchmarks
                      </h3>
                      <p className="text-xs text-slate-600">
                        Pairs India&apos;s ${INDIA_MACRO_ECONOMICS.gdpUsdTrillion}T GDP trajectory ({INDIA_MACRO_ECONOMICS.realGrowthPct}% YoY) and {INDIA_MACRO_ECONOMICS.highwayPaceKmPerDay} km/day highway buildout with state-level GSDP, SDG, and mineral corridor rankings.
                      </p>
                    </div>
                    <a
                      href="https://saifuq.github.io/Saif-Finance-System/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-blue-900 shadow-sm transition hover:border-blue-400 hover:bg-blue-50"
                    >
                      <span>Saif-Finance-System (Macro Architecture)</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {topGrowthStates.map((st, idx) => (
                      <div
                        key={st.code}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5"
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            #{idx + 1} {st.name}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            GSDP ₹{st.gsdpLakhCr}L Cr · {st.renewableGw} GW RE
                          </div>
                        </div>
                        <span className="font-mono-tech rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">
                          {st.growthPct}% YoY
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 2. Live Prediction Model */}
          <section className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <LineChart className="h-4 w-4 text-blue-800" />
                  2. Live Regional Prediction Model
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  Computes short-term renewable yield, flood risk, port disruption, and heat stress
                  from live Open-Meteo hourly forecasts and regional state baselines.
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2">
                <select
                  value={selectedStateCode}
                  onChange={(e) => setSelectedStateCode(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value="">All India (National Scope)</option>
                  {INDIA_STATES_DATA.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name}
                    </option>
                  ))}
                </select>

                <select
                  value={horizonHours}
                  onChange={(e) => setHorizonHours(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value={6}>Next 6 Hours</option>
                  <option value={12}>Next 12 Hours</option>
                  <option value={24}>Next 24 Hours</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="mt-4 text-xs text-slate-600">Running prediction calculation...</div>
            ) : (
              report && (
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                    <MetricCard
                      label="Solar Capacity Index"
                      value={`${report.solarCapacityFactorPct}%`}
                      sub={`~${report.projectedRenewableMwh24h.toLocaleString("en-IN")} MWh est.`}
                      tone="text-emerald-800"
                    />
                    <MetricCard
                      label="Monsoon & Runoff Risk"
                      value={`${report.monsoonFloodRiskScore} / 100`}
                      sub={report.monsoonFloodRiskScore >= 55 ? "Elevated Basin Watch" : "Normal Catchment"}
                      tone={report.monsoonFloodRiskScore >= 55 ? "text-red-700" : "text-sky-800"}
                    />
                    <MetricCard
                      label="Port Logistics Risk"
                      value={`${report.portLogisticsRiskScore} / 100`}
                      sub={report.portLogisticsRiskScore >= 50 ? "Coastal Gust Advisory" : "Clear Operations"}
                      tone={report.portLogisticsRiskScore >= 50 ? "text-amber-800" : "text-slate-900"}
                    />
                    <MetricCard
                      label="Heat & Air Stress"
                      value={`${report.heatStressIndexScore} / 100`}
                      sub="Surface Heat + AQI Load"
                      tone={report.heatStressIndexScore >= 60 ? "text-rose-700" : "text-slate-900"}
                    />
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-700 space-y-1.5">
                    <p>
                      <strong className="text-slate-900">Production Outlook:</strong>{" "}
                      {report.productionImpact}
                    </p>
                    <p>
                      <strong className="text-slate-900">Regional Economy:</strong>{" "}
                      {report.stateGrowthOutlook}
                    </p>
                    <p>
                      <strong className="text-slate-900">Recommended Action:</strong>{" "}
                      {report.recommendedAction}
                    </p>
                  </div>
                </div>
              )
            )}

            {/* Rare Interactive Feature: "What-If" Corridor & PV Thermal Shock Simulator */}
            <div className="mt-4 rounded-xl border border-blue-200/80 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <SlidersHorizontal className="h-4 w-4 text-blue-800" />
                  Scenario Stress Simulator (PV Thermal Derating &amp; Corridor Shock)
                </div>
                <span className="font-mono-tech text-[10px] font-semibold text-slate-500">
                  Silicon PV temp coeff: -0.42% / °C
                </span>
              </div>

              <div className="no-print mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[11px]">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Monsoon Surge</span>
                    <span className="font-mono-tech text-sky-800">+{monsoonSurgePct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={monsoonSurgePct}
                    onChange={(e) => setMonsoonSurgePct(Number(e.target.value))}
                    className="mt-1.5 h-1.5 w-full accent-sky-700"
                  />
                </label>

                <label className="block rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[11px]">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Heatwave Delta</span>
                    <span className="font-mono-tech text-amber-800">+{heatwaveDeltaC}°C</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.5}
                    value={heatwaveDeltaC}
                    onChange={(e) => setHeatwaveDeltaC(Number(e.target.value))}
                    className="mt-1.5 h-1.5 w-full accent-amber-700"
                  />
                </label>

                <label className="block rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-[11px]">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Port / Chokepoint Delay</span>
                    <span className="font-mono-tech text-rose-800">+{portDelayPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={45}
                    step={5}
                    value={portDelayPct}
                    onChange={(e) => setPortDelayPct(Number(e.target.value))}
                    className="mt-1.5 h-1.5 w-full accent-rose-700"
                  />
                </label>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Shock Solar Output</div>
                  <div className="font-mono-tech font-bold text-slate-900">
                    {shockResult.adjustedSolarMwh24h.toLocaleString("en-IN")} MWh
                  </div>
                  <div className="text-[10px] text-amber-800">
                    -{shockResult.solarDeratingLossPct}% thermal/cloud loss
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Shock Flood Risk</div>
                  <div className="font-mono-tech font-bold text-sky-900">
                    {shockResult.adjustedFloodRiskScore} / 100
                  </div>
                  <div className="text-[10px] text-slate-500">Adjusted basin score</div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Shock Port Risk</div>
                  <div className="font-mono-tech font-bold text-rose-800">
                    {shockResult.adjustedPortRiskScore} / 100
                  </div>
                  <div className="text-[10px] text-slate-500">+{shockResult.extraLogisticsDelayHrs}h dwell est.</div>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-2">
                  <div className="text-[10px] font-bold text-blue-900">Dispatch Guidance</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-slate-700">
                    {shockResult.recommendedPosture}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Sector Impact & Technology Architecture */}
          <section>
            <h2 className="text-base font-bold text-slate-900">
              3. Architecture &amp; Live Data Feeds Powering Industrial Decisions
            </h2>
            <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-3">
              <TechCard
                icon={Sprout}
                title="Agriculture & Water Intelligence"
                text={`Monitors ${totalIrrigationLakhHa} Lakh Ha across 8 river basins with live 24h precipitation and thermal advisories.`}
              />
              <TechCard
                icon={Factory}
                title="Industrial Freight & Logistics"
                text={`Tracks ${totalCargoMmt} MMT port capacity, HSR/DFC rail corridors, and live London/Singapore/India urban camera telemetry.`}
              />
              <TechCard
                icon={Satellite}
                title="Sovereign Orbital & Threat Feeds"
                text="Streams INSAT-3D/3DR imagery, CelesTrak SGP4 orbits, GDACS alerts, USGS seismicity, and GDELT v2 geopolitical updates."
              />
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              <TechCard
                icon={Droplets}
                title="HiDPI Globe Cartography & Wind Streamlines"
                text="MapLibre GL JS WebGL2 3D Globe with zero-watermark OpenFreeMap & Esri layers, 36 Indian states/UTs, and devicePixelRatio canvas wind streamlines."
              />
              <TechCard
                icon={Activity}
                title="Decision-Ready BI & Executive Reporting"
                text="Automated alert threshold engine paired with instant CSV spreadsheets, JSON telemetry exports, and print-formatted PDF briefings."
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className={`font-mono-tech mt-1 text-lg font-bold ${tone}`}>{value}</div>
      <div className="mt-0.5 text-[10px] text-slate-500">{sub}</div>
    </div>
  );
}

function TechCard({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Cpu;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <Icon className="h-4 w-4 text-blue-800" />
        {title}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{text}</p>
    </div>
  );
}
