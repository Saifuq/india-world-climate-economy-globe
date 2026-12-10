"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Anchor,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Cable,
  Camera,
  CloudRain,
  Compass,
  Droplets,
  Flame,
  Gauge,
  Gem,
  Globe2,
  Landmark,
  LineChart,
  Orbit,
  Radio,
  ShieldAlert,
  Sun,
  TrainFront,
  TrendingUp,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { INDIA_PORTS, INDIA_STATES_DATA } from "@/data/india-economics";
import {
  INDIA_MACRO_ECONOMICS,
  INDIA_TRANSPORT_NODES,
} from "@/data/intel-transport-data";
import {
  evaluateEarlyWarningAlerts,
  evaluateSupplyChainReadiness,
} from "@/lib/reporting";
import {
  EarthquakeEvent,
  GdeltEvent,
  IncidentEvent,
  LayerId,
  LiveAlertPin,
  PredictionReport,
  PropagatedSatellite,
  SelectedEntity,
  WeatherStation,
} from "@/types/atlas";

interface IntelDrawerProps {
  open: boolean;
  onClose: () => void;
  activeTab: "DETAILS" | "COMPARE" | "PREDICTION";
  onChangeTab: (tab: "DETAILS" | "COMPARE" | "PREDICTION") => void;
  selectedEntity: SelectedEntity | null;
  activeLayers: LayerId[];
  weatherStations: WeatherStation[];
  earthquakes: EarthquakeEvent[];
  incidents: IncidentEvent[];
  satellites: PropagatedSatellite[];
  liveAlerts?: LiveAlertPin[];
  gdeltEvents?: GdeltEvent[];
  onFlyTo: (coords: [number, number], zoom: number) => void;
  onSelectEntity: (entity: SelectedEntity) => void;
  onOpenSatGallery: (feedId?: string) => void;
  onOpenBenefits: () => void;
}

const SCENARIO_PROMPTS = [
  "Monsoon & coastal port shipping outlook",
  "Solar parks & renewable production next 24h",
  "Dedicated freight corridors & industrial growth",
  "Himalayan seismic & river basin flood watch",
];

export function IntelDrawer({
  open,
  onClose,
  activeTab,
  onChangeTab,
  selectedEntity,
  activeLayers,
  weatherStations,
  earthquakes,
  incidents,
  satellites,
  liveAlerts = [],
  gdeltEvents = [],
  onFlyTo,
  onSelectEntity,
  onOpenSatGallery,
  onOpenBenefits,
}: IntelDrawerProps) {
  const [compareA, setCompareA] = useState("GJ");
  const [compareB, setCompareB] = useState("TN");
  const [sortBy, setSortBy] = useState<
    "gsdpLakhCr" | "growthPct" | "renewableGw" | "sdgScore"
  >("gsdpLakhCr");

  const [routeOrigin, setRouteOrigin] = useState(INDIA_TRANSPORT_NODES[0].id);
  const [routeDest, setRouteDest] = useState(INDIA_TRANSPORT_NODES[1].id);
  const [cargoTonnes, setCargoTonnes] = useState(25);

  const [question, setQuestion] = useState("");
  const [horizonHours, setHorizonHours] = useState(24);
  const [loadingPred, setLoadingPred] = useState(false);
  const [report, setReport] = useState<PredictionReport | null>(null);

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

  const portReadiness = useMemo(
    () => evaluateSupplyChainReadiness(weatherStations),
    [weatherStations]
  );

  const freightComparison = useMemo(() => {
    const orig =
      INDIA_TRANSPORT_NODES.find((t) => t.id === routeOrigin) ??
      INDIA_TRANSPORT_NODES[0];
    const dest =
      INDIA_TRANSPORT_NODES.find((t) => t.id === routeDest) ??
      INDIA_TRANSPORT_NODES[1];
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(dest.coords[1] - orig.coords[1]);
    const dLon = toRad(dest.coords[0] - orig.coords[0]);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(orig.coords[1])) *
        Math.cos(toRad(dest.coords[1])) *
        Math.sin(dLon / 2) ** 2;
    const gcKm = Math.max(80, Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))));
    const roadKm = Math.round(gcKm * 1.18);
    const railKm = Math.round(gcKm * 1.14);
    return {
      orig,
      dest,
      roadKm,
      roadHours: Math.max(2, Math.round(roadKm / 55)),
      roadCostInr: Math.round(roadKm * cargoTonnes * 3.9),
      roadCo2Kg: Math.round(roadKm * cargoTonnes * 0.062),
      railKm,
      railHours: Math.max(2, Math.round(railKm / 75)),
      railCostInr: Math.round(railKm * cargoTonnes * 1.65),
      railCo2Kg: Math.round(railKm * cargoTonnes * 0.017),
    };
  }, [routeOrigin, routeDest, cargoTonnes]);

  const stateA = useMemo(
    () => INDIA_STATES_DATA.find((s) => s.code === compareA) ?? INDIA_STATES_DATA[0],
    [compareA]
  );
  const stateB = useMemo(
    () => INDIA_STATES_DATA.find((s) => s.code === compareB) ?? INDIA_STATES_DATA[1],
    [compareB]
  );

  const sortedStates = useMemo(
    () => [...INDIA_STATES_DATA].sort((a, b) => b[sortBy] - a[sortBy]).slice(0, 10),
    [sortBy]
  );

  const macroKpis = useMemo(() => {
    const totalPortMmt = INDIA_PORTS.reduce((s, p) => s + p.throughputMmt, 0);
    const totalReGw = INDIA_STATES_DATA.reduce((s, st) => s + st.renewableGw, 0);
    const avgSolar =
      weatherStations.length > 0
        ? weatherStations.reduce((s, w) => s + w.solarRadiationWm2, 0) /
          weatherStations.length
        : 0;
    const satsOverIndia = satellites.filter((s) => s.overIndia).length;
    return {
      totalPortMmt: Math.round(totalPortMmt),
      totalReGw: totalReGw.toFixed(1),
      avgSolar: Math.round(avgSolar),
      satsOverIndia,
    };
  }, [weatherStations, satellites]);

  const runPrediction = async (customQuestion?: string) => {
    const text = customQuestion ?? question;
    setLoadingPred(true);
    try {
      const selectedStateCode =
        selectedEntity?.kind === "state" ? selectedEntity.data.code : undefined;
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text,
          horizonHours,
          activeLayers,
          selectedStateCode,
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
      setLoadingPred(false);
    }
  };

  if (!open) return null;

  return (
    <aside className="hud-panel-strong fixed bottom-12 right-3 top-16 z-20 flex w-[388px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-xl">
      {/* Tabs Header */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-2.5 py-2">
        <div className="flex gap-1">
          {(
            [
              { id: "DETAILS", label: "Details" },
              { id: "COMPARE", label: "States & KPIs" },
              { id: "PREDICTION", label: "Prediction" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "border border-blue-800/35 bg-blue-100 text-blue-950"
                  : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
          aria-label="Close panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Drawer Content */}
      <div className="flex-1 overflow-y-auto bg-white p-3.5">
        {/* TAB 1: DETAILS */}
        {activeTab === "DETAILS" && (
          <div className="space-y-3">
            {!selectedEntity ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-center">
                <Globe2 className="mx-auto mb-2 h-8 w-8 text-blue-800" />
                <div className="text-sm font-bold text-slate-900">
                  Select a State, Port, Corridor, or Sensor
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  I built this atlas so you can click directly on any Indian state, port,
                  solar park, river basin, earthquake, satellite, or news pin to inspect live
                  weather and development figures.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {INDIA_STATES_DATA.slice(0, 4).map((st) => (
                    <button
                      key={st.id}
                      onClick={() => {
                        onFlyTo(st.coords, 6.2);
                        onSelectEntity({ kind: "state", data: st });
                      }}
                      className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                    >
                      {st.name}
                    </button>
                  ))}
                </div>
                <button
                  onClick={onOpenBenefits}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 hover:underline"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Read Benefits to India, Production &amp; Tech Overview
                </button>
              </div>
            ) : (
              <EntityDetailCard
                entity={selectedEntity}
                onOpenSatGallery={onOpenSatGallery}
                onRunPrediction={() => {
                  onChangeTab("PREDICTION");
                  runPrediction(
                    selectedEntity.kind === "state"
                      ? `24-hour climate & production forecast for ${selectedEntity.data.name}`
                      : undefined
                  );
                }}
              />
            )}
          </div>
        )}

        {/* TAB 2: COMPARE & NATIONAL KPIs */}
        {activeTab === "COMPARE" && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <Anchor className="h-3 w-3 text-sky-700" />
                  Port Throughput
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {macroKpis.totalPortMmt} <span className="text-xs font-normal text-sky-800">MMT</span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <Zap className="h-3 w-3 text-emerald-700" />
                  Clean Energy Base
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {macroKpis.totalReGw} <span className="text-xs font-normal text-emerald-800">GW</span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <Sun className="h-3 w-3 text-amber-700" />
                  Avg Live Solar
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {macroKpis.avgSolar} <span className="text-xs font-normal text-amber-800">W/m²</span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                  <Orbit className="h-3 w-3 text-purple-700" />
                  Satellites Over India
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {macroKpis.satsOverIndia}/{satellites.length}
                </div>
              </div>
            </div>

            {/* 2-State Comparison */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <BarChart3 className="h-3.5 w-3.5 text-blue-800" />
                Compare Two Indian States
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={compareA}
                  onChange={(e) => setCompareA(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                >
                  {INDIA_STATES_DATA.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  value={compareB}
                  onChange={(e) => setCompareB(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                >
                  {INDIA_STATES_DATA.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-2.5 space-y-1.5 text-[11px]">
                <CompareRow
                  label="GSDP (₹L Cr)"
                  valA={`₹${stateA.gsdpLakhCr}`}
                  valB={`₹${stateB.gsdpLakhCr}`}
                  aBetter={stateA.gsdpLakhCr >= stateB.gsdpLakhCr}
                />
                <CompareRow
                  label="Growth Rate"
                  valA={`${stateA.growthPct}%`}
                  valB={`${stateB.growthPct}%`}
                  aBetter={stateA.growthPct >= stateB.growthPct}
                />
                <CompareRow
                  label="Per Capita"
                  valA={`₹${(stateA.perCapitaInr / 1000).toFixed(0)}k`}
                  valB={`₹${(stateB.perCapitaInr / 1000).toFixed(0)}k`}
                  aBetter={stateA.perCapitaInr >= stateB.perCapitaInr}
                />
                <CompareRow
                  label="Clean Energy"
                  valA={`${stateA.renewableGw} GW`}
                  valB={`${stateB.renewableGw} GW`}
                  aBetter={stateA.renewableGw >= stateB.renewableGw}
                />
                <CompareRow
                  label="SDG Score"
                  valA={`${stateA.sdgScore}/100`}
                  valB={`${stateB.sdgScore}/100`}
                  aBetter={stateA.sdgScore >= stateB.sdgScore}
                />
                <CompareRow
                  label="Climate Risk"
                  valA={stateA.climateRisk}
                  valB={stateB.climateRisk}
                  aBetter={stateA.climateRisk === "Low" || stateA.climateRisk === "Moderate"}
                />
              </div>
            </div>

            {/* State Leaderboard */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Top 10 States Ranking
                </span>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as "gsdpLakhCr" | "growthPct" | "renewableGw" | "sdgScore"
                    )
                  }
                  className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-900"
                >
                  <option value="gsdpLakhCr">GSDP</option>
                  <option value="growthPct">Growth %</option>
                  <option value="renewableGw">Clean Energy GW</option>
                  <option value="sdgScore">SDG Score</option>
                </select>
              </div>
              <div className="space-y-1">
                {sortedStates.map((st, idx) => (
                  <button
                    key={st.code}
                    onClick={() => {
                      onFlyTo(st.coords, 6.2);
                      onSelectEntity({ kind: "state", data: st });
                      onChangeTab("DETAILS");
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition hover:bg-slate-100"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">#{idx + 1}</span>
                      <span className="text-xs font-semibold text-slate-800">{st.name}</span>
                    </div>
                    <span className="text-xs font-bold text-amber-800">
                      {sortBy === "gsdpLakhCr" && `₹${st.gsdpLakhCr}L Cr`}
                      {sortBy === "growthPct" && `${st.growthPct}%`}
                      {sortBy === "renewableGw" && `${st.renewableGw} GW`}
                      {sortBy === "sdgScore" && `${st.sdgScore}/100`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* India Macro Economics & Sectoral Mix */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Landmark className="h-3.5 w-3.5 text-blue-800" />
                  India Macro Economics
                </span>
                <span className="text-[11px] font-bold text-emerald-700">
                  ${INDIA_MACRO_ECONOMICS.gdpUsdTrillion}T · {INDIA_MACRO_ECONOMICS.realGrowthPct}% YoY
                </span>
              </div>
              <div className="space-y-2">
                {INDIA_MACRO_ECONOMICS.sectoralShare.map((sec) => (
                  <div key={sec.label}>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-700">{sec.label}</span>
                      <span className="font-bold text-slate-900">{sec.pct}%</span>
                    </div>
                    <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${sec.pct}%`, backgroundColor: sec.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5 border-t border-slate-200 pt-2 text-center text-[10px]">
                <div className="rounded bg-white p-1.5 border border-slate-200">
                  <div className="text-slate-500">Exports</div>
                  <div className="font-bold text-slate-900">${INDIA_MACRO_ECONOMICS.exportsAnnualBnUsd}B</div>
                </div>
                <div className="rounded bg-white p-1.5 border border-slate-200">
                  <div className="text-slate-500">Rail Freight</div>
                  <div className="font-bold text-slate-900">{INDIA_MACRO_ECONOMICS.freightRailAnnualMt} MT</div>
                </div>
                <div className="rounded bg-white p-1.5 border border-slate-200">
                  <div className="text-slate-500">Highways/day</div>
                  <div className="font-bold text-slate-900">{INDIA_MACRO_ECONOMICS.highwayPaceKmPerDay} km</div>
                </div>
              </div>
              <a
                href="https://saifuq.github.io/Saif-Finance-System/"
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 flex items-center justify-between rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-blue-900 transition hover:border-blue-400 hover:bg-blue-50"
              >
                <span>Macro Implementation: Saif-Finance-System</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>

            {/* Interactive Transport & Freight Cost Simulator */}
            <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-teal-950">
                  <TrainFront className="h-3.5 w-3.5 text-teal-700" />
                  Transport &amp; Freight Simulator
                </span>
                <select
                  value={cargoTonnes}
                  onChange={(e) => setCargoTonnes(Number(e.target.value))}
                  className="rounded border border-teal-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-teal-950"
                >
                  <option value={10}>10 Tonnes</option>
                  <option value={25}>25 Tonnes</option>
                  <option value={50}>50 Tonnes</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={routeOrigin}
                  onChange={(e) => setRouteOrigin(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-900"
                >
                  {INDIA_TRANSPORT_NODES.map((n) => (
                    <option key={n.id} value={n.id}>
                      From: {n.city}
                    </option>
                  ))}
                </select>
                <select
                  value={routeDest}
                  onChange={(e) => setRouteDest(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-900"
                >
                  {INDIA_TRANSPORT_NODES.map((n) => (
                    <option key={n.id} value={n.id}>
                      To: {n.city}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg border border-slate-200 bg-white p-2">
                  <div className="text-[10px] font-bold text-amber-800">Expressway Truck</div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    ₹{freightComparison.roadCostInr.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-slate-600">
                    {freightComparison.roadKm} km · ~{freightComparison.roadHours}h · {freightComparison.roadCo2Kg} kg CO₂
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2">
                  <div className="text-[10px] font-bold text-emerald-800">DFC Rail Freight</div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    ₹{freightComparison.railCostInr.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-emerald-900">
                    {freightComparison.railKm} km · ~{freightComparison.railHours}h · {freightComparison.railCo2Kg} kg CO₂
                  </div>
                </div>
              </div>
            </div>

            {/* Live Early-Warning & Port Readiness Dispatch */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-700" />
                  Early-Warning &amp; Port Status
                </span>
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                  {earlyWarnings.length} Triggers
                </span>
              </div>
              {portReadiness[0] && (
                <div className="mb-2 flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px]">
                  <span className="truncate font-semibold text-slate-800">
                    Watch Port: {portReadiness[0].name}
                  </span>
                  <span className="font-mono-tech font-bold text-slate-700">
                    {portReadiness[0].windKmh} km/h ({portReadiness[0].status})
                  </span>
                </div>
              )}
              {earlyWarnings.slice(0, 2).map((al) => (
                <div
                  key={al.id}
                  className="mb-1.5 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-[10px]"
                >
                  <span className="truncate font-semibold text-slate-800">
                    {al.title} · {al.location}
                  </span>
                  <span className="ml-2 shrink-0 font-mono-tech font-bold text-rose-700">
                    {al.metricValue}
                  </span>
                </div>
              ))}
              <button
                onClick={onOpenBenefits}
                className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-blue-950"
              >
                Open Industry Reporting &amp; CSV/PDF Studio
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: QUANTITATIVE PREDICTION MODEL */}
        {activeTab === "PREDICTION" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                  <LineChart className="h-3.5 w-3.5 text-amber-800" />
                  Production &amp; Weather Prediction Model
                </div>
                <select
                  value={horizonHours}
                  onChange={(e) => setHorizonHours(Number(e.target.value))}
                  className="rounded border border-amber-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-800"
                >
                  <option value={6}>6h Window</option>
                  <option value={12}>12h Window</option>
                  <option value={24}>24h Window</option>
                </select>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-700">
                Estimates short-term renewable energy generation, monsoon flood exposure,
                and port disruption scores using live Open-Meteo hourly forecast feeds.
              </p>

              <div className="mt-2.5 flex gap-1.5">
                <input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Optional focus (e.g. Gujarat solar or Odisha port)..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-800 focus:outline-none"
                />
                <button
                  onClick={() => runPrediction()}
                  disabled={loadingPred}
                  className="shrink-0 rounded-lg border border-amber-800/30 bg-amber-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-900 disabled:opacity-50"
                >
                  {loadingPred ? "Running..." : "Predict"}
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-1">
                {SCENARIO_PROMPTS.map((sp) => (
                  <button
                    key={sp}
                    onClick={() => {
                      setQuestion(sp);
                      runPrediction(sp);
                    }}
                    className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] text-slate-700 hover:border-amber-700 hover:text-amber-950"
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            {report && (
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {report.headline}
                  </span>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-900">
                    {report.horizonHours}h Model
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    <div className="text-[10px] text-slate-500">Solar Output Index</div>
                    <div className="text-sm font-bold text-emerald-800">
                      {report.solarCapacityFactorPct}% ({report.projectedRenewableMwh24h.toLocaleString("en-IN")} MWh)
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    <div className="text-[10px] text-slate-500">Monsoon / Flood Risk</div>
                    <div className="text-sm font-bold text-sky-900">
                      {report.monsoonFloodRiskScore} / 100
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    <div className="text-[10px] text-slate-500">Port Gust Risk</div>
                    <div className="text-sm font-bold text-amber-800">
                      {report.portLogisticsRiskScore} / 100
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-2">
                    <div className="text-[10px] text-slate-500">Heat &amp; Air Stress</div>
                    <div className="text-sm font-bold text-rose-800">
                      {report.heatStressIndexScore} / 100
                    </div>
                  </div>
                </div>

                {report.aiNarrative ? (
                  <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                    {report.aiNarrative}
                  </div>
                ) : (
                  <div className="space-y-2 text-xs leading-relaxed text-slate-700">
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="text-[10px] font-bold text-sky-900">
                        Weather &amp; Atmospheric Signal
                      </div>
                      <p className="mt-0.5">{report.climateSummary}</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="text-[10px] font-bold text-amber-900">
                        Production &amp; Logistics Impact
                      </div>
                      <p className="mt-0.5">{report.productionImpact}</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                      <div className="text-[10px] font-bold text-emerald-900">
                        Outlook &amp; Practical Guidance
                      </div>
                      <p className="mt-0.5">{report.recommendedAction}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={onOpenBenefits}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              <BookOpen className="h-3.5 w-3.5 text-blue-800" />
              Open Full Benefits, Production &amp; Tech Report
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

function CompareRow({
  label,
  valA,
  valB,
  aBetter,
}: {
  label: string;
  valA: string;
  valB: string;
  aBetter: boolean;
}) {
  return (
    <div className="grid grid-cols-3 items-center rounded bg-white px-2.5 py-1.5 border border-slate-200/80">
      <span className="text-slate-600">{label}</span>
      <span className={`text-right font-bold ${aBetter ? "text-emerald-800" : "text-slate-800"}`}>
        {valA}
      </span>
      <span className={`text-right font-bold ${!aBetter ? "text-emerald-800" : "text-slate-800"}`}>
        {valB}
      </span>
    </div>
  );
}

function WeatherMicroChip({ weather }: { weather?: WeatherStation }) {
  if (!weather) return null;
  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold text-sky-900">
        <span>Nearby Weather ({weather.name})</span>
        <span>Open-Meteo</span>
      </div>
      <div className="grid grid-cols-4 gap-1.5 text-[11px]">
        <div>
          <div className="text-[9px] text-slate-500">Temp</div>
          <div className="font-bold text-slate-900">{weather.temperatureC}°C</div>
        </div>
        <div>
          <div className="text-[9px] text-slate-500">Wind</div>
          <div className="font-bold text-teal-800">{weather.windSpeedKmh} km/h</div>
        </div>
        <div>
          <div className="text-[9px] text-slate-500">Solar</div>
          <div className="font-bold text-amber-800">{weather.solarRadiationWm2} W/m²</div>
        </div>
        <div>
          <div className="text-[9px] text-slate-500">US AQI</div>
          <div className={`font-bold ${weather.usAqi > 150 ? "text-red-700" : "text-emerald-800"}`}>
            {weather.usAqi}
          </div>
        </div>
      </div>
    </div>
  );
}

function EntityDetailCard({
  entity,
  onRunPrediction,
  onOpenSatGallery,
}: {
  entity: SelectedEntity;
  onRunPrediction: () => void;
  onOpenSatGallery: (feedId?: string) => void;
}) {
  if (entity.kind === "state") {
    const s = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <div className="flex items-center justify-between">
            <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
              {s.region} Region · {s.code}
            </span>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                s.climateRisk === "High"
                  ? "bg-red-100 text-red-900"
                  : s.climateRisk === "Elevated"
                    ? "bg-orange-100 text-orange-900"
                    : "bg-emerald-100 text-emerald-900"
              }`}
            >
              Climate Risk: {s.climateRisk}
            </span>
          </div>
          <h2 className="mt-1.5 text-base font-bold text-slate-900">{s.name}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">{s.summary}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Nominal GSDP" value={`₹${s.gsdpLakhCr}L Cr`} icon={Landmark} color="text-amber-800" />
          <StatTile label="Real Growth" value={`${s.growthPct}% YoY`} icon={TrendingUp} color="text-emerald-800" />
          <StatTile label="Per Capita" value={`₹${(s.perCapitaInr / 1000).toFixed(0)}K`} icon={Gauge} color="text-sky-800" />
          <StatTile label="Clean Energy" value={`${s.renewableGw} GW`} icon={Zap} color="text-emerald-700" />
          <StatTile label="Manufacturing" value={`${s.manufacturingSharePct}%`} icon={Activity} color="text-indigo-800" />
          <StatTile label="NITI SDG Score" value={`${s.sdgScore}/100`} icon={BarChart3} color="text-blue-800" />
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
          <div>
            <div className="flex justify-between text-[11px] text-slate-700">
              <span>NITI SDG Index</span>
              <span className="font-bold text-blue-900">{s.sdgScore}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${Math.min(100, s.sdgScore)}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-slate-700">
              <span>Urbanization Rate</span>
              <span className="font-bold text-amber-900">{s.urbanizationPct}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-amber-600"
                style={{ width: `${Math.min(100, s.urbanizationPct)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50/60 p-2.5">
          <div className="text-[10px] font-bold text-red-900">
            Primary Climate Hazard
          </div>
          <div className="mt-0.5 text-xs text-slate-800">{s.primaryHazard}</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="mb-1.5 text-[10px] font-bold text-slate-500">
            Flagship Regional Projects
          </div>
          <ul className="space-y-1 text-xs text-slate-800">
            {s.flagshipProjects.map((fp) => (
              <li key={fp} className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-700" />
                {fp}
              </li>
            ))}
          </ul>
        </div>

        <WeatherMicroChip weather={entity.weather} />

        <button
          onClick={onRunPrediction}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-900 py-2 text-xs font-bold text-white hover:bg-blue-950"
        >
          <LineChart className="h-3.5 w-3.5" />
          Run 24h Prediction for {s.name}
        </button>
      </div>
    );
  }

  if (entity.kind === "nuclear") {
    const n = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-yellow-300 bg-yellow-50/70 p-3">
          <div className="text-[10px] font-bold text-yellow-900">
            Nuclear Facility · {n.country}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{n.name}</h2>
          <p className="mt-1 text-xs text-slate-700">
            Reactor architecture: {n.type} · Status: {n.status}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Capacity" value={`${n.capacityMw} MW`} icon={Zap} color="text-yellow-800" />
          <StatTile label="Status" value={n.status} icon={ShieldAlert} color="text-slate-800" />
        </div>
      </div>
    );
  }

  if (entity.kind === "transport") {
    const t = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
          <div className="text-[10px] font-bold text-teal-900">
            {t.mode} · {t.state}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{t.name}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">{t.summary}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Network Span" value={`${t.networkKm} km`} icon={TrainFront} color="text-teal-800" />
          <StatTile label="Throughput / Flow" value={t.dailyRidership} icon={TrendingUp} color="text-blue-800" />
        </div>
      </div>
    );
  }

  if (entity.kind === "cctvCam") {
    const cam = entity.data;
    const proxiedImg = cam.imageUrl
      ? cam.imageUrl.startsWith("/api/")
        ? cam.imageUrl
        : `/api/cctv?image=${encodeURIComponent(cam.imageUrl)}`
      : undefined;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 p-3">
          <div className="text-[10px] font-bold text-cyan-900">
            {cam.source} · {cam.city}, {cam.country}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{cam.name}</h2>
          <p className="mt-1 text-xs text-slate-700">
            Corridor: {cam.corridor} · Feed Status: {cam.status}
          </p>
        </div>
        {proxiedImg ? (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
            <img
              src={proxiedImg}
              alt={cam.name}
              className="aspect-video w-full object-cover"
            />
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            Urban Smart-City &amp; Telemetry node active (part of the 61,684 monitored camera &amp; corridor network).
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Feed Source" value={cam.source} icon={Camera} color="text-cyan-800" />
          <StatTile label="Coordinates" value={`${cam.coords[1].toFixed(2)}°N, ${cam.coords[0].toFixed(2)}°E`} icon={Compass} color="text-slate-700" />
        </div>
      </div>
    );
  }

  if (entity.kind === "gdelt") {
    const g = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-slate-300 bg-slate-50 p-3">
          <div className="text-[10px] font-bold text-slate-600">
            GDELT Global Event · Country {g.countryCode} · {g.dateStr}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{g.place}</h2>
          <p className="mt-1 text-xs text-slate-700">
            Actors: {g.actor1 || "N/A"} ↔ {g.actor2 || "N/A"}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Goldstein Scale" value={g.goldstein.toFixed(1)} icon={Activity} color="text-blue-800" />
          <StatTile label="Media Tone" value={g.avgTone.toFixed(2)} icon={Radio} color="text-slate-800" />
        </div>
        {g.sourceUrl && (
          <a
            href={g.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-blue-900 hover:bg-slate-50"
          >
            Read GDELT Source Report <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    );
  }

  if (entity.kind === "alertPin") {
    const al = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
          <div className="text-[10px] font-bold text-rose-900">
            {al.source} Live Alert · {al.severity}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{al.title}</h2>
          <p className="mt-1 text-xs text-slate-700">{al.detail}</p>
        </div>
        {al.url && (
          <a
            href={al.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-50"
          >
            Open Agency Bulletin <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    );
  }

  if (entity.kind === "worldCity") {
    const wc = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3">
          <div className="text-[10px] font-bold text-blue-900">
            World Map Hub · {wc.country}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{wc.city}</h2>
          <p className="mt-1 text-xs text-slate-700">{wc.tradeRole}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="National GDP" value={`$${wc.gdpTrillionUsd}T`} icon={Landmark} color="text-blue-800" />
          <StatTile label="Growth Rate" value={`${wc.growthPct}% YoY`} icon={TrendingUp} color="text-emerald-800" />
          <StatTile label="Clean Power Share" value={`${wc.cleanSharePct}%`} icon={Zap} color="text-emerald-700" />
          <StatTile label="Live Weather" value={`${wc.temperatureC}°C · ${wc.windSpeedKmh} km/h`} icon={Sun} color="text-amber-800" />
        </div>
      </div>
    );
  }

  if (entity.kind === "resource") {
    const r = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <div className="text-[10px] font-bold text-amber-900">
            {r.resourceCategory} · {r.state}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{r.name}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">{r.summary}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Commodity" value={r.commodity} icon={Gem} color="text-amber-800" />
          <StatTile label="Resource Base" value={r.estimate} icon={Landmark} color="text-emerald-800" />
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800">
          <span className="block text-[10px] font-bold text-slate-500">
            Production &amp; Industrial Role
          </span>
          {r.industrialRole}
        </div>
        <WeatherMicroChip weather={entity.weather} />
      </div>
    );
  }

  if (entity.kind === "port") {
    const p = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
          <div className="text-[10px] font-bold text-sky-900">
            {p.coast} · {p.portType}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{p.name}</h2>
          <div className="text-xs text-slate-600">{p.state}</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Throughput" value={`${p.throughputMmt} MMT`} icon={Anchor} color="text-sky-800" />
          <StatTile label="Containers" value={`${p.teuMillion}M TEU`} icon={Compass} color="text-blue-800" />
          <StatTile label="Channel Draft" value={`${p.draftMeters} m`} icon={Droplets} color="text-indigo-800" />
          <StatTile label="Corridor Link" value={p.corridorLink} icon={Activity} color="text-amber-800" />
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-800">
          <span className="block text-[10px] font-bold text-slate-500">Sagarmala Project</span>
          {p.sagarmalaProject}
        </div>
        <WeatherMicroChip weather={entity.weather} />
      </div>
    );
  }

  if (entity.kind === "energy") {
    const e = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
          <div className="text-[10px] font-bold text-emerald-900">
            {e.type} · {e.status}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{e.name}</h2>
          <div className="text-xs text-slate-600">{e.state}</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Capacity" value={`${e.capacityMw} MW`} icon={Zap} color="text-emerald-800" />
          <StatTile label="Developer" value={e.developer} icon={Landmark} color="text-amber-800" />
        </div>
        <WeatherMicroChip weather={entity.weather} />
      </div>
    );
  }

  if (entity.kind === "corridor") {
    const c = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <div className="text-[10px] font-bold text-amber-900">
            {c.code} · {c.category}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{c.name}</h2>
          <p className="mt-1 text-xs text-slate-700">{c.description}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Length" value={`${c.lengthKm} km`} icon={Compass} color="text-amber-800" />
          <StatTile label="Status" value={c.status} icon={Activity} color="text-emerald-800" />
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <div className="mb-1 text-[10px] font-bold text-slate-500">Key Nodes</div>
          <div className="flex flex-wrap gap-1">
            {c.keyNodes.map((kn) => (
              <span key={kn} className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-800">
                {kn}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (entity.kind === "cable") {
    const cb = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-3">
          <div className="text-[10px] font-bold text-purple-900">Subsea Fiber Cable</div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{cb.name}</h2>
          <p className="mt-1 text-xs text-slate-700">{cb.description}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Capacity" value={`${cb.capacityTbps} Tbps`} icon={Cable} color="text-purple-800" />
          <StatTile label="Length" value={`${cb.lengthKm} km (${cb.year})`} icon={Globe2} color="text-sky-800" />
        </div>
      </div>
    );
  }

  if (entity.kind === "basin") {
    const b = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
          <div className="text-[10px] font-bold text-sky-900">
            {b.river} Basin · {b.monsoonDependency}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{b.damName}</h2>
          <div className="text-xs text-slate-600">{b.state}</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Hydro Power" value={`${b.hydroMw} MW`} icon={Zap} color="text-sky-800" />
          <StatTile label="Irrigation" value={`${b.irrigationLakhHa}L Ha`} icon={Droplets} color="text-emerald-800" />
        </div>
        <WeatherMicroChip weather={entity.weather} />
      </div>
    );
  }

  if (entity.kind === "satellite") {
    const sat = entity.data;
    const matchedFeedId = sat.name.includes("3DR")
      ? "insat3dr_ir1"
      : sat.name.includes("INSAT")
        ? "insat3d_ir1"
        : "viirs_india";

    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-purple-200 bg-purple-50/70 p-3">
          <div className="flex items-center justify-between text-[10px] font-bold text-purple-900">
            <span>{sat.agency} · NORAD #{sat.noradId}</span>
            <span>{sat.overIndia ? "Over India" : "Global Pass"}</span>
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{sat.name}</h2>
          <p className="mt-1 text-xs text-slate-700">{sat.missionRole}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Altitude" value={`${sat.altitudeKm} km`} icon={Orbit} color="text-purple-800" />
          <StatTile label="Speed" value={`${sat.velocityKmS} km/s`} icon={Activity} color="text-sky-800" />
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-bold text-slate-800">
            <span>Indian Satellite Frame</span>
            <button
              onClick={() => onOpenSatGallery(matchedFeedId)}
              className="text-blue-800 hover:underline"
            >
              Open Full View
            </button>
          </div>
          <img
            src={`/api/sat-imagery?channel=${matchedFeedId}`}
            alt={sat.name}
            onClick={() => onOpenSatGallery(matchedFeedId)}
            className="h-44 w-full cursor-pointer bg-slate-900 object-cover transition hover:opacity-90"
          />
        </div>
      </div>
    );
  }

  if (entity.kind === "earthquake") {
    const q = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
          <div className="text-[10px] font-bold text-red-900">{q.seismicZoneHint}</div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{q.title}</h2>
          <div className="mt-1 text-xs text-slate-600">
            {new Date(q.timeIso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Magnitude" value={`M ${q.magnitude}`} icon={Flame} color="text-red-800" />
          <StatTile label="Depth" value={`${q.depthKm} km`} icon={Activity} color="text-amber-800" />
        </div>
        <a
          href={q.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 hover:underline"
        >
          View USGS Event Page <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  if (entity.kind === "incident") {
    const inc = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3">
          <div className="text-[10px] font-bold text-orange-900">
            {inc.category} · {inc.severity}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{inc.title}</h2>
          <div className="mt-1 text-xs text-slate-600">{inc.region}</div>
        </div>
        <a
          href={inc.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 hover:underline"
        >
          Open Official Advisory <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  if (entity.kind === "observation") {
    const o = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
          <div className="text-[10px] font-bold text-sky-900">
            {o.code} · {o.sensorType}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{o.name}</h2>
          <div className="mt-1 text-xs text-slate-700">
            {o.city}, {o.state} · Elevation {o.elevationM}m · {o.corridor}
          </div>
        </div>
        <WeatherMicroChip weather={entity.weather} />
      </div>
    );
  }

  if (entity.kind === "weather") {
    const w = entity.data;
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3">
          <div className="text-[10px] font-bold text-teal-900">
            {w.role} Station · {w.state}
          </div>
          <h2 className="mt-1 text-base font-bold text-slate-900">{w.name}</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Temperature" value={`${w.temperatureC}°C`} icon={Sun} color="text-amber-800" />
          <StatTile label="Wind Speed" value={`${w.windSpeedKmh} km/h`} icon={Wind} color="text-teal-800" />
          <StatTile label="Rainfall" value={`${w.rainMm} mm/h`} icon={CloudRain} color="text-sky-800" />
          <StatTile label="PM2.5 / AQI" value={`${w.pm25} / ${w.usAqi}`} icon={Activity} color="text-rose-800" />
        </div>
      </div>
    );
  }

  const nw = entity.data;
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
        <div className="text-[10px] font-bold text-amber-900">
          {nw.category} · {nw.locationName}
        </div>
        <h2 className="mt-1 text-sm font-bold text-slate-900">{nw.title}</h2>
        <p className="mt-1.5 text-xs text-slate-700">{nw.summary}</p>
        <div className="mt-2 text-[10px] text-slate-500">
          Source: {nw.source}
        </div>
      </div>
      {nw.link !== "#" && (
        <a
          href={nw.link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 hover:underline"
        >
          Read Full Article <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

function StatTile({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  icon: typeof Activity;
  color: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2">
      <div className="flex items-center gap-1 text-[10px] text-slate-500">
        <Icon className={`h-3 w-3 ${color}`} />
        {label}
      </div>
      <div className="mt-0.5 truncate text-xs font-bold text-slate-900">{value}</div>
    </div>
  );
}
