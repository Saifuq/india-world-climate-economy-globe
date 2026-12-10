"use client";

import { useMemo, useState } from "react";
import {
  INDIA_ENERGY_ASSETS,
  INDIA_PORTS,
  INDIA_RESOURCES,
  INDIA_STATES_DATA,
} from "@/data/india-economics";
import {
  EarthquakeEvent,
  LayerId,
  StateMetric,
  WeatherStation,
  WorldCityMetric,
} from "@/types/atlas";

interface AnalyticsChartsProps {
  weatherStations: WeatherStation[];
  worldCities: WorldCityMetric[];
  earthquakes: EarthquakeEvent[];
  onInspectState: (state: StateMetric) => void;
  onJumpToGlobeLocation: (coords: [number, number], zoom: number, preset?: LayerId[]) => void;
}

export function AnalyticsCharts({
  weatherStations,
  worldCities,
  earthquakes,
  onInspectState,
  onJumpToGlobeLocation,
}: AnalyticsChartsProps) {
  const [selectedWxId, setSelectedWxId] = useState("wx-bom");

  const activeWx = useMemo(
    () =>
      weatherStations.find((w) => w.id === selectedWxId) ??
      weatherStations[0],
    [weatherStations, selectedWxId]
  );

  const topStates = useMemo(
    () => [...INDIA_STATES_DATA].sort((a, b) => b.gsdpLakhCr - a.gsdpLakhCr).slice(0, 8),
    []
  );
  const maxGsdp = topStates[0]?.gsdpLakhCr ?? 45;

  // Compute Energy & Port mixes for clean SVG Donut visuals
  const energyMix = useMemo(() => {
    const sums = {
      Solar: 0,
      Wind: 0,
      Hydrogen: 0,
      HydroNuclear: 0,
    };
    for (const a of INDIA_ENERGY_ASSETS) {
      if (a.type === "Solar Park") sums.Solar += a.capacityMw;
      else if (a.type === "Wind Cluster") sums.Wind += a.capacityMw;
      else if (a.type === "Green Hydrogen") sums.Hydrogen += a.capacityMw;
      else sums.HydroNuclear += a.capacityMw;
    }
    const total = Math.max(
      1,
      sums.Solar + sums.Wind + sums.Hydrogen + sums.HydroNuclear
    );
    return [
      { label: "Solar Parks", mw: sums.Solar, pct: (sums.Solar / total) * 100, color: "#d97706" },
      { label: "Hydro & Nuclear", mw: sums.HydroNuclear, pct: (sums.HydroNuclear / total) * 100, color: "#1d4ed8" },
      { label: "Wind Clusters", mw: sums.Wind, pct: (sums.Wind / total) * 100, color: "#0f766e" },
      { label: "Green Hydrogen", mw: sums.Hydrogen, pct: (sums.Hydrogen / total) * 100, color: "#059669" },
    ];
  }, []);

  const portCoastMix = useMemo(() => {
    let west = 0;
    let east = 0;
    let islands = 0;
    for (const p of INDIA_PORTS) {
      if (p.coast === "West Coast") west += p.throughputMmt;
      else if (p.coast === "East Coast") east += p.throughputMmt;
      else islands += p.throughputMmt;
    }
    const total = Math.max(1, west + east + islands);
    return {
      west: Math.round(west),
      east: Math.round(east),
      islands: Math.round(islands),
      westPct: (west / total) * 100,
      eastPct: (east / total) * 100,
      islandsPct: (islands / total) * 100,
    };
  }, []);

  const quakeBuckets = useMemo(() => {
    const b = [
      { label: "M 2.5–3.4", count: 0, color: "#0284c7" },
      { label: "M 3.5–4.4", count: 0, color: "#d97706" },
      { label: "M 4.5–5.4", count: 0, color: "#ea580c" },
      { label: "M 5.5+", count: 0, color: "#dc2626" },
    ];
    for (const q of earthquakes) {
      if (q.magnitude < 3.5) b[0].count++;
      else if (q.magnitude < 4.5) b[1].count++;
      else if (q.magnitude < 5.5) b[2].count++;
      else b[3].count++;
    }
    const maxC = Math.max(1, ...b.map((x) => x.count));
    return b.map((x) => ({ ...x, pct: (x.count / maxC) * 100 }));
  }, [earthquakes]);

  // SVG path builder for 24h wind curve
  const windChartData = useMemo(() => {
    const winds = activeWx?.hourlyWind?.slice(0, 24) ?? Array(24).fill(12);
    const rains = activeWx?.hourlyRain?.slice(0, 24) ?? Array(24).fill(0);
    const maxW = Math.max(25, ...winds);
    const maxR = Math.max(4, ...rains);
    const w = 440;
    const h = 135;

    const points = winds.map((val, idx) => {
      const x = (idx / Math.max(1, winds.length - 1)) * (w - 24) + 12;
      const y = h - 22 - (val / maxW) * (h - 38);
      return { x, y, val };
    });

    const linePath = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(" ");
    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${h - 22} L ${points[0].x.toFixed(1)} ${h - 22} Z`
        : "";

    const bars = rains.map((val, idx) => {
      const x = (idx / Math.max(1, rains.length - 1)) * (w - 24) + 8;
      const barH = (val / maxR) * (h - 42);
      return { x, y: h - 22 - barH, barH, val };
    });

    return { w, h, linePath, areaPath, bars, maxW, maxR };
  }, [activeWx]);

  return (
    <div className="space-y-6">
      {/* Row 1: Two Wide Interactive Data Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Chart 1: 24-Hour Wind & Rainfall Forecast */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                24-Hour Wind Speed &amp; Rainfall Forecast
              </h3>
              <p className="text-xs text-slate-500">
                Live Open-Meteo hourly telemetry · Line = Wind (km/h), Bars = Rain (mm)
              </p>
            </div>
            <select
              value={activeWx?.id ?? selectedWxId}
              onChange={(e) => setSelectedWxId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800"
            >
              {weatherStations.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.temperatureC}°C)
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 overflow-hidden">
            <svg
              viewBox={`0 0 ${windChartData.w} ${windChartData.h}`}
              className="h-44 w-full"
              role="img"
              aria-label="24-hour wind speed and rainfall forecast chart"
            >
              <defs>
                <linearGradient id="windFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0f766e" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#0f766e" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              {/* Baseline & mid guide */}
              <line x1="12" y1={windChartData.h - 22} x2={windChartData.w - 12} y2={windChartData.h - 22} stroke="#cbd5e1" strokeWidth="1" />
              <line x1="12" y1="36" x2={windChartData.w - 12} y2="36" stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />

              {/* Rain Bars */}
              {windChartData.bars.map((b, idx) => (
                <rect
                  key={`rb-${idx}`}
                  x={b.x}
                  y={b.y}
                  width="8"
                  height={Math.max(0, b.barH)}
                  rx="2"
                  fill="#0284c7"
                  fillOpacity="0.65"
                />
              ))}

              {/* Wind Area & Line */}
              {windChartData.areaPath && <path d={windChartData.areaPath} fill="url(#windFill)" />}
              {windChartData.linePath && (
                <path
                  d={windChartData.linePath}
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* X-axis markers */}
              {[0, 6, 12, 18, 23].map((hr) => {
                const x = (hr / 23) * (windChartData.w - 24) + 12;
                return (
                  <text
                    key={`xt-${hr}`}
                    x={x}
                    y={windChartData.h - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                  >
                    +{hr}h
                  </text>
                );
              })}
            </svg>
          </div>

          {activeWx && (
            <div className="mt-2 grid grid-cols-4 gap-2 border-t border-slate-100 pt-3 text-xs">
              <div>
                <span className="block text-[11px] text-slate-500">Current Temp</span>
                <span className="font-bold text-slate-900">{activeWx.temperatureC}°C</span>
              </div>
              <div>
                <span className="block text-[11px] text-slate-500">Wind / Gusts</span>
                <span className="font-bold text-teal-800">
                  {activeWx.windSpeedKmh} / {activeWx.windGustsKmh} km/h
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-slate-500">Solar Flux</span>
                <span className="font-bold text-amber-700">{activeWx.solarRadiationWm2} W/m²</span>
              </div>
              <div>
                <span className="block text-[11px] text-slate-500">Air Quality</span>
                <span className="font-bold text-slate-900">US AQI {activeWx.usAqi}</span>
              </div>
            </div>
          )}
        </div>

        {/* Chart 2: Top Indian States GSDP vs Renewable Energy */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Top Indian State Economies &amp; Clean Energy Scale
              </h3>
              <p className="text-xs text-slate-500">
                Click any state row to inspect it directly on the 3D Globe
              </p>
            </div>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
              MOSPI / MNRE Data
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {topStates.map((st) => {
              const widthPct = (st.gsdpLakhCr / maxGsdp) * 100;
              const rePct = Math.min(100, (st.renewableGw / 32) * 100);
              return (
                <button
                  key={st.code}
                  onClick={() => onInspectState(st)}
                  className="group block w-full rounded-lg p-1.5 text-left transition hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 group-hover:text-blue-900">
                      {st.name}
                    </span>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="font-semibold text-amber-800">
                        ₹{st.gsdpLakhCr}L Cr ({st.growthPct}%)
                      </span>
                      <span className="font-semibold text-emerald-700">
                        {st.renewableGw} GW RE
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 flex gap-1.5">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-amber-600 transition-all group-hover:bg-amber-700"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${rePct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Three Visual Breakdown Cards (Energy Mix, Maritime Cargo, Seismic Activity) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Card A: Clean Energy SVG Donut & Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">
            Tracked Clean Energy Capacity Mix
          </h3>
          <p className="text-xs text-slate-500">
            Major parks, wind clusters, hydrogen &amp; hydro hubs
          </p>

          <div className="mt-4 flex items-center gap-5">
            <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0">
              {(() => {
                let offset = 0;
                const r = 42;
                const c = 2 * Math.PI * r;
                return energyMix.map((seg) => {
                  const dash = (seg.pct / 100) * c;
                  const el = (
                    <circle
                      key={seg.label}
                      cx="60"
                      cy="60"
                      r={r}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={`${dash} ${c - dash}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 60 60)"
                    />
                  );
                  offset += dash;
                  return el;
                });
              })()}
              <text x="60" y="57" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">
                {(INDIA_ENERGY_ASSETS.reduce((s, a) => s + a.capacityMw, 0) / 1000).toFixed(1)}
              </text>
              <text x="60" y="71" textAnchor="middle" fontSize="9" fill="#64748b">
                GW Total
              </text>
            </svg>

            <div className="flex-1 space-y-2 text-xs">
              {energyMix.map((seg) => (
                <div key={seg.label} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    {seg.label}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {(seg.mw / 1000).toFixed(1)} GW
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card B: Maritime Coastline & Resource Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">
            Maritime Port Share &amp; Resource Zones
          </h3>
          <p className="text-xs text-slate-500">
            14 ports ({portCoastMix.west + portCoastMix.east + portCoastMix.islands} MMT) &amp; {INDIA_RESOURCES.length} resource hubs
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>West Coast Ports</span>
                <span className="font-bold text-sky-800">{portCoastMix.west} MMT</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-sky-700"
                  style={{ width: `${portCoastMix.westPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>East Coast Ports</span>
                <span className="font-bold text-teal-800">{portCoastMix.east} MMT</span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-700"
                  style={{ width: `${portCoastMix.eastPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="text-[11px] text-slate-500">Mineral &amp; Energy Belts</div>
                <div className="mt-0.5 font-bold text-amber-900">
                  {INDIA_RESOURCES.filter((r) => r.resourceCategory !== "Agriculture & Forestry").length} Zones
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                <div className="text-[11px] text-slate-500">Agro-Resource Belts</div>
                <div className="mt-0.5 font-bold text-emerald-800">
                  {INDIA_RESOURCES.filter((r) => r.resourceCategory === "Agriculture & Forestry").length} Belts
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card C: Live Seismic Magnitude Distribution */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900">
            Subcontinent Seismic Activity (30d)
          </h3>
          <p className="text-xs text-slate-500">
            Live USGS GeoJSON events across Himalayas, Kutch &amp; Andaman
          </p>

          <div className="mt-4 space-y-2.5">
            {quakeBuckets.map((qb) => (
              <div key={qb.label}>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{qb.label}</span>
                  <span className="font-bold text-slate-900">{qb.count} events</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.max(qb.count > 0 ? 8 : 0, qb.pct)}%`,
                      backgroundColor: qb.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: World Map API Benchmarks */}
      {worldCities.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                World Map Benchmarks &amp; Global Partner Corridors
              </h3>
              <p className="text-xs text-slate-500">
                Live global Open-Meteo telemetry &amp; trade connections · Click any global city to rotate the 3D Globe
              </p>
            </div>
            <button
              onClick={() => onJumpToGlobeLocation([55.0, 20.0], 1.7)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
            >
              Zoom Out to Full World Globe
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            {worldCities.map((wc) => (
              <button
                key={wc.id}
                onClick={() => onJumpToGlobeLocation(wc.coords, 4.2)}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-left transition hover:border-blue-800/40 hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{wc.city}</span>
                  <span className="text-[11px] font-semibold text-sky-800">
                    {wc.temperatureC}°C
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">{wc.country}</div>
                <div className="mt-2 flex items-center justify-between border-t border-slate-200/80 pt-1.5 text-[10px] text-slate-600">
                  <span>GDP ${wc.gdpTrillionUsd}T</span>
                  <span>{wc.cleanSharePct}% Clean</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
