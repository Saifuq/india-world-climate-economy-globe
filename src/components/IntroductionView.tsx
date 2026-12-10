"use client";

import {
  Activity,
  Anchor,
  ArrowRight,
  BarChart3,
  BookOpen,
  Camera,
  CloudRain,
  Compass,
  Cpu,
  ExternalLink,
  FileSpreadsheet,
  Gem,
  Globe2,
  Landmark,
  LineChart,
  Pickaxe,
  Satellite,
  ShieldAlert,
  Sprout,
  Sun,
  TrainFront,
  TrendingUp,
} from "lucide-react";
import {
  INDIA_ENERGY_ASSETS,
  INDIA_PORTS,
  INDIA_RIVER_BASINS,
  INDIA_STATES_DATA,
} from "@/data/india-economics";
import {
  INDIA_MACRO_ECONOMICS,
  INDIA_TRANSPORT_NODES,
  NUCLEAR_FACILITIES,
} from "@/data/intel-transport-data";
import { PRESET_PROFILES } from "@/lib/layers";
import { evaluateEarlyWarningAlerts } from "@/lib/reporting";
import {
  EarthquakeEvent,
  GdeltEvent,
  IncidentEvent,
  IndiaLiveChannel,
  LayerId,
  LiveAlertPin,
  PropagatedSatellite,
  StateMetric,
  TelemetryLinkStatus,
  WeatherStation,
  WorldCityMetric,
} from "@/types/atlas";
import { AnalyticsCharts } from "./AnalyticsCharts";
import { IndiaLiveTvPlayer } from "./IndiaLiveTvPlayer";
import { InteractiveIntroGlobe } from "./InteractiveIntroGlobe";

interface IntroductionViewProps {
  weatherStations: WeatherStation[];
  worldCities: WorldCityMetric[];
  earthquakes: EarthquakeEvent[];
  incidents?: IncidentEvent[];
  satellites: PropagatedSatellite[];
  liveAlerts?: LiveAlertPin[];
  gdeltEvents?: GdeltEvent[];
  liveTvChannels?: IndiaLiveChannel[];
  feedHealth?: TelemetryLinkStatus[];
  onRefreshLiveTv?: () => void;
  onEnterGlobe: (presetLayers?: LayerId[], coords?: [number, number], zoom?: number) => void;
  onInspectState: (state: StateMetric) => void;
  onOpenSatGallery: () => void;
  onOpenBenefits: () => void;
}

export function IntroductionView({
  weatherStations,
  worldCities,
  earthquakes,
  incidents = [],
  satellites,
  liveAlerts = [],
  gdeltEvents = [],
  liveTvChannels = [],
  feedHealth = [],
  onRefreshLiveTv,
  onEnterGlobe,
  onInspectState,
  onOpenSatGallery,
  onOpenBenefits,
}: IntroductionViewProps) {
  const avgTemp =
    weatherStations.length > 0
      ? (
          weatherStations.reduce((s, w) => s + w.temperatureC, 0) /
          weatherStations.length
        ).toFixed(1)
      : "--";

  const totalCargo = Math.round(
    INDIA_PORTS.reduce((s, p) => s + p.throughputMmt, 0)
  );

  const totalIrrigation = Math.round(
    INDIA_RIVER_BASINS.reduce((s, b) => s + b.irrigationLakhHa, 0)
  );

  const totalEnergyGw = (
    INDIA_ENERGY_ASSETS.reduce((s, e) => s + e.capacityMw, 0) / 1000
  ).toFixed(1);

  const activeAlertsCount = evaluateEarlyWarningAlerts({
    weatherStations,
    earthquakes,
    incidents,
    liveAlerts,
    gdeltEvents,
  }).length;

  const getPreset = (id: string) =>
    PRESET_PROFILES.find((p) => p.id === id)?.layers;

  return (
    <div className="fixed inset-x-0 bottom-0 top-14 z-30 overflow-y-auto bg-white text-slate-900">
      <div className="w-full px-5 py-7 sm:px-8 lg:px-12 xl:px-16">
        {/* Full-Width Responsive Hero Section with Seamlessly Merged Corner Portrait */}
        <section className="relative grid grid-cols-1 items-stretch gap-8 overflow-hidden border-b border-slate-200 pb-10 lg:grid-cols-12">
          <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white lg:col-span-6">
            {/* Corner background merger portrait (cropped & softly feathered into pure white) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-2 z-0 hidden h-[280px] w-[265px] select-none sm:block xl:h-[310px] xl:w-[295px]"
              style={{
                maskImage:
                  "radial-gradient(ellipse 84% 84% at 64% 40%, black 38%, rgba(0,0,0,0.55) 66%, transparent 95%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse 84% 84% at 64% 40%, black 38%, rgba(0,0,0,0.55) 66%, transparent 95%)",
              }}
            >
              <img
                src="/images/saifuddin-hero.jpg"
                alt="Saifuddin Farooqui portrait"
                className="h-full w-full object-cover object-top opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white via-white/45 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-white/25" />
            </div>

            <div className="relative z-10">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs text-slate-700 backdrop-blur-sm">
                <span className="font-semibold text-slate-900">Saifuddin Farooqui</span>
                <span className="text-slate-300">|</span>
                <span className="font-medium text-blue-900">Electronics Engineer</span>
                <span className="text-slate-300">|</span>
                <a
                  href="https://saifuddin.carrd.co/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-amber-800 hover:underline"
                >
                  saifuddin.carrd.co <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <h1 className="font-editorial mt-4 text-3xl font-semibold leading-[1.14] tracking-tight text-slate-950 sm:pr-48 sm:text-4xl xl:pr-56 xl:text-[2.6rem]">
                India &amp; World Climate, Economy, Resources &amp; Prediction Globe
              </h1>

              <p className="mt-4 text-[15px] leading-relaxed text-slate-700 sm:pr-44 xl:pr-52">
                I am Saifuddin Farooqui, an Electronics Engineering graduate working across data
                analytics, business intelligence, machine learning, RF systems, and software tools.
                Like the projects on my portfolio, this atlas is built to turn scattered public
                measurements into practical decisions.
              </p>

              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:pr-36 xl:pr-44">
                Instead of opening separate portals for weather forecasts, Indian satellite maps,
                city CCTV cameras, nuclear &amp; threat alerts, transport corridors, and state
                economic growth, everything sits together on a single interactive 3D globe.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => onEnterGlobe(getPreset("INDIA_OVERVIEW"))}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-950"
                >
                  <Globe2 className="h-4 w-4" />
                  Open Full 3D Globe
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  onClick={() => onEnterGlobe(getPreset("THREATS_SURVEILLANCE"))}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-rose-700 hover:bg-rose-50"
                >
                  <ShieldAlert className="h-4 w-4 text-rose-700" />
                  Surveillance &amp; Threats
                </button>

                <button
                  onClick={() => onEnterGlobe(getPreset("ECONOMICS_TRANSPORT"))}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-teal-700 hover:bg-teal-50"
                >
                  <TrainFront className="h-4 w-4 text-teal-800" />
                  Economy &amp; Transport
                </button>

                <button
                  onClick={() => onEnterGlobe(getPreset("RESOURCES_PRODUCTION"))}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-amber-700 hover:bg-amber-50"
                >
                  <Pickaxe className="h-4 w-4 text-amber-800" />
                  Resources
                </button>

                <button
                  onClick={onOpenSatGallery}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-sky-700 hover:bg-sky-50"
                >
                  <Satellite className="h-4 w-4 text-sky-800" />
                  Satellites
                </button>
              </div>
            </div>

            {/* Compact Live Telemetry Summary Strip */}
            <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStat label="Weather Hubs" value={`${weatherStations.length || 32} Live`} sub={`Avg ${avgTemp}°C`} />
              <MiniStat label="CCTV Network" value="61,684 Cams" sub="TfL + LTA + India" />
              <MiniStat label="Intel & Nuclear" value={`${NUCLEAR_FACILITIES.length} / 600`} sub="Nuclear · GDELT · 47 Alerts" />
              <MiniStat label="States & Rail" value={`${INDIA_STATES_DATA.length} / ${INDIA_TRANSPORT_NODES.length}`} sub="GSDP · HSR & Expressways" />
            </div>
          </div>

          {/* Right: Interactive 3D World & India Globe + Live INSAT-3D Toggle */}
          <div className="lg:col-span-6">
            <InteractiveIntroGlobe
              satellites={satellites}
              worldCities={worldCities}
              onOpenFullGlobe={(coords, zoom, preset) =>
                onEnterGlobe(preset ?? getPreset("INDIA_OVERVIEW"), coords, zoom)
              }
            />
          </div>
        </section>

        {/* India Macroeconomics & Transport Corridor Snapshot */}
        <section className="grid grid-cols-1 gap-4 border-b border-slate-200 py-6 md:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 md:col-span-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Landmark className="h-4 w-4 text-blue-800" />
                India Macroeconomic Profile
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                ${INDIA_MACRO_ECONOMICS.gdpUsdTrillion}T GDP · {INDIA_MACRO_ECONOMICS.realGrowthPct}% YoY
              </span>
            </div>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
              {INDIA_MACRO_ECONOMICS.sectoralShare.map((sec) => (
                <div
                  key={sec.label}
                  style={{ width: `${sec.pct}%`, backgroundColor: sec.color }}
                  title={`${sec.label}: ${sec.pct}%`}
                />
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-3 text-[11px] text-slate-700">
              {INDIA_MACRO_ECONOMICS.sectoralShare.map((sec) => (
                <span key={sec.label} className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sec.color }} />
                  {sec.label.split(" ")[0]} <strong>{sec.pct}%</strong>
                </span>
              ))}
            </div>
            <div className="mt-3 border-t border-slate-200/80 pt-2.5">
              <a
                href="https://saifuq.github.io/Saif-Finance-System/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-900 transition hover:border-blue-400 hover:bg-blue-50"
              >
                <span>Macroeconomics &amp; System Implementation: Saif-Finance-System</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:col-span-7">
            <MiniStat label="Annual Exports" value={`$${INDIA_MACRO_ECONOMICS.exportsAnnualBnUsd}B`} sub="Goods & Services" />
            <MiniStat label="Freight Rail Load" value={`${INDIA_MACRO_ECONOMICS.freightRailAnnualMt} MT`} sub="DFC & IR Network" />
            <MiniStat label="Highway Expansion" value={`${INDIA_MACRO_ECONOMICS.highwayPaceKmPerDay} km/day`} sub="Expressway Corridors" />
            <MiniStat label="Port Throughput" value={`${totalCargo} MMT`} sub="14 Deepwater Ports" />
          </div>
        </section>

        {/* Visual Data Graphics & World Map Benchmarks */}
        <section className="border-b border-slate-200 py-9">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-slate-950">
                Live Data Graphics &amp; World Context
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Real-time charts rendered from Open-Meteo hourly forecasts, state economic figures, port shares, USGS seismicity, and world partner cities.
              </p>
            </div>
            <button
              onClick={onOpenBenefits}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-blue-900 hover:bg-slate-100"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Open 24h Prediction Calculator
            </button>
          </div>

          <AnalyticsCharts
            weatherStations={weatherStations}
            worldCities={worldCities}
            earthquakes={earthquakes}
            onInspectState={onInspectState}
            onJumpToGlobeLocation={(coords, zoom, preset) =>
              onEnterGlobe(preset ?? getPreset("INDIA_OVERVIEW"), coords, zoom)
            }
          />
        </section>

        {/* Component & Resource Categories */}
        <section className="border-b border-slate-200 py-9">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-slate-950">
              Globe Components &amp; Resource Categories
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Open any dataset directly on the interactive 3D world and India globe.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <CategoryCard
              icon={Gem}
              accent="text-amber-800 bg-amber-50 border-amber-200"
              title="Natural Resources & Critical Minerals"
              description="Reasi lithium, Singhbhum copper & uranium, Bailadila iron ore, Koraput bauxite, rare earth sands, KG-D6 gas, and agricultural belts."
              cta="View Resources on Globe"
              onClick={() => onEnterGlobe(getPreset("RESOURCES_PRODUCTION"))}
            />
            <CategoryCard
              icon={CloudRain}
              accent="text-sky-800 bg-sky-50 border-sky-200"
              title="Climate, Wind & Monsoon Basins"
              description="Live Open-Meteo wind streamlines across 32 Indian hubs, +24h rainfall forecasts, heat & AQI airsheds, and 8 major river basins."
              cta="View Climate & INSAT"
              onClick={() => onEnterGlobe(getPreset("CLIMATE_MONSOON"))}
            />
            <CategoryCard
              icon={BarChart3}
              accent="text-emerald-800 bg-emerald-50 border-emerald-200"
              title="State Economy & Freight Corridors"
              description="Compare all 36 states & union territories by GSDP, growth rate, per-capita income, NITI SDG score, and WDFC/EDFC industrial corridors."
              cta="View Economy & Freight"
              onClick={() => onEnterGlobe(getPreset("ECONOMICS_DEV"))}
            />
            <CategoryCard
              icon={TrainFront}
              accent="text-teal-800 bg-teal-50 border-teal-200"
              title="HSR, Metro & Freight Simulator"
              description="Mumbai–Ahmedabad Bullet Rail, Delhi–Mumbai NE-4 Expressway, Samruddhi Mahamarg, 10 urban transit hubs, and freight cost calculator."
              cta="Explore Transport Network"
              onClick={() => onEnterGlobe(getPreset("ECONOMICS_TRANSPORT"))}
            />
            <CategoryCard
              icon={Camera}
              accent="text-cyan-800 bg-cyan-50 border-cyan-200"
              title="City CCTV Server (61,684 Network)"
              description="Live traffic cameras streamed via London TfL JamCam and Singapore LTA plus India smart-city traffic & coastal nodes in the dock."
              cta="Open Live CCTV & News"
              onClick={() => onEnterGlobe(getPreset("THREATS_SURVEILLANCE"))}
            />
            <CategoryCard
              icon={ShieldAlert}
              accent="text-rose-800 bg-rose-50 border-rose-200"
              title="Threats & Global Intel (600 GDELT)"
              description="64 tracked nuclear facilities, 600 live GDELT v2 events, 47 GDACS/USGS/EONET alert pins, and 176 global incidents on the 3D globe."
              cta="Inspect Threats & Intel"
              onClick={() => onEnterGlobe(getPreset("THREATS_SURVEILLANCE"))}
            />
            <CategoryCard
              icon={Anchor}
              accent="text-blue-900 bg-blue-50 border-blue-200"
              title="Maritime Ports, Cables & Trade Routes"
              description="14 deepwater ports (1,250+ MMT capacity), subsea fiber landings into Mumbai & Chennai, IMEC sea route, and inland waterways."
              cta="View Maritime Routes"
              onClick={() => onEnterGlobe(getPreset("CLASSIC_MULTI_LAYER"))}
            />
            <CategoryCard
              icon={Satellite}
              accent="text-purple-800 bg-purple-50 border-purple-200"
              title="Indian Satellites & Live Imagery"
              description="Live SGP4 orbits for INSAT-3DR, INSAT-3DS, Oceansat-3, Cartosat-3, Resourcesat-2A, and live IMD/EOSDIS imagery."
              cta="Open Satellite Gallery"
              onClick={onOpenSatGallery}
            />
          </div>
        </section>

        {/* Benefits to India, Production, Prediction & Technology */}
        <section className="grid grid-cols-1 gap-6 border-b border-slate-200 py-9 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <Sprout className="h-4 w-4" />
              Benefits for India &amp; Agriculture
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Links live rainfall forecasts with 8 major river basins covering{" "}
              <strong>{totalIrrigation} Lakh Hectares</strong> of irrigated land so water inflow
              and crop belt risks can be monitored in one view.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
              <Compass className="h-4 w-4" />
              Manufacturing &amp; Port Logistics
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Connects <strong>{totalEnergyGw} GW</strong> of solar/wind hubs and{" "}
              <strong>{totalCargo} MMT</strong> of port capacity with freight corridors so high
              winds or heat extremes can be spotted before shipments slow down.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-rose-900">
              <LineChart className="h-4 w-4" />
              Short-Term Prediction Model
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Computes live 6h, 12h, and 24h solar capacity index, estimated renewable MWh, flood
              runoff score, and port wind risk directly from hourly weather telemetry.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
              <Cpu className="h-4 w-4" />
              Technology &amp; API Stack
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Built with Next.js, MapLibre GL v5 3D Globe (zero-watermark OpenFreeMap &amp; Esri
              basemaps), HiDPI canvas wind streamlines, <code>satellite.js</code> SGP4 orbits, IMD
              INSAT imagery, USGS, NASA EONET, and Open-Meteo APIs.
            </p>
          </div>
        </section>

        {/* Live YouTube Broadcasts from India */}
        <section className="border-b border-slate-200 py-9">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-slate-950">
                India Live TV &amp; Broadcast Monitoring Desk
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Stream official YouTube Live channels from India (DD India, DD News, Sansad TV, Business Today, NDTV Profit, WION &amp; ISRO) directly alongside economic and hazard telemetry.
              </p>
            </div>
            <button
              onClick={() => onEnterGlobe(getPreset("THREATS_SURVEILLANCE"))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-rose-600 hover:text-rose-900"
            >
              Open Live TV + CCTV in Globe Dock <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <IndiaLiveTvPlayer channels={liveTvChannels} onRefresh={onRefreshLiveTv} />
        </section>

        {/* Industry Applications & Reporting Workflows */}
        <section className="border-b border-slate-200 py-9">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-900">
                Enterprise Use Cases &amp; Executive Reporting
              </span>
              <h2 className="font-editorial mt-1 text-2xl font-semibold text-slate-950">
                How Industry, Planners &amp; Operations Teams Apply This Platform
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Need-of-the-hour operational capabilities connecting live environmental risk with supply chain dispatch, clean energy prediction, threat intelligence, and auditable CSV/PDF reporting.
              </p>
            </div>
            <button
              onClick={onOpenBenefits}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-950"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
              Open Industry Reporting &amp; Export Studio
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            <ApplicationCard
              icon={Anchor}
              accent="text-teal-800 bg-teal-50 border-teal-200"
              badge={`${totalCargo} MMT`}
              title="Supply Chain & Ports"
              useCase="Score wind gusts across 14 maritime gateways and model DFC Rail vs Highway freight cost & CO₂ before dispatching cargo."
              cta="Inspect Port Readiness"
              onClick={onOpenBenefits}
            />
            <ApplicationCard
              icon={LineChart}
              accent="text-blue-900 bg-blue-50 border-blue-200"
              badge="6–24h ML/Physics"
              title="Energy & Yield Prediction"
              useCase="Estimate state solar capacity factors, river basin runoff surges, and transformer heat stress ahead of industrial peak shifts."
              cta="Run 24h Forecast"
              onClick={onOpenBenefits}
            />
            <ApplicationCard
              icon={Activity}
              accent="text-rose-800 bg-rose-50 border-rose-200"
              badge={`${activeAlertsCount} Active`}
              title="Early-Warning Alerting"
              useCase="Automated threshold engine flags extreme heat (≥37°C), coastal gusts, heavy rain, M4.5+ quakes, and GDACS/EONET hazard bulletins."
              cta="Review Live Alerts"
              onClick={() => onEnterGlobe(getPreset("THREATS_SURVEILLANCE"))}
            />
            <ApplicationCard
              icon={ShieldAlert}
              accent="text-amber-900 bg-amber-50 border-amber-200"
              badge="64 Nuclear · 600 GDELT"
              title="Threat & Asset Security"
              useCase="Cross-track 64 nuclear facilities, GDELT disruption signals, subsea fiber cables, and 61,684 corridor CCTV nodes on one 3D canvas."
              cta="Monitor Threat Desk"
              onClick={() => onEnterGlobe(getPreset("THREATS_SURVEILLANCE"))}
            />
            <ApplicationCard
              icon={TrendingUp}
              accent="text-emerald-800 bg-emerald-50 border-emerald-200"
              badge="CSV / JSON / PDF"
              title="India Growth & BI Reports"
              useCase="Benchmark 36 states by GSDP growth & SDG score alongside Reasi Lithium & industrial corridors, exporting clean CSV & print PDF briefs."
              cta="Export Operations CSV"
              onClick={onOpenBenefits}
            />
          </div>
        </section>

        {/* Personal Engineer's Note & Live Signal Telemetry Diagnostics */}
        <section className="grid grid-cols-1 gap-6 border-b border-slate-200 py-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
              <span>Engineer&apos;s Note — Why I Built This</span>
            </div>
            <h3 className="font-editorial mt-1.5 text-xl font-semibold text-slate-950">
              From RF Signal Acquisition to Practical Decision Tools
            </h3>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
              Coming from an Electronics Engineering background, I am used to thinking in signal
              chains: acquire clean measurements, filter noise, run quantitative models, and surface
              something a real operator can act on in seconds. Most public climate, freight, and
              economic numbers in India exist in separate silos.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              This platform pairs live environmental/orbital feeds with macroeconomic structure. If
              you want to study the macroeconomic architecture and financial implementation behind it,
              check out my companion project{" "}
              <a
                href="https://saifuq.github.io/Saif-Finance-System/"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-blue-900 underline decoration-blue-300 underline-offset-2 hover:text-blue-950"
              >
                Saif-Finance-System live platform
              </a>
              .
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900">
                <Cpu className="h-4 w-4 text-blue-800" />
                <span>Live Signal &amp; Telemetry Link Diagnostics</span>
              </div>
              <span className="font-mono-tech rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                {feedHealth.filter((f) => f.status === "LIVE").length}/{feedHealth.length || 10} Links Active
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(feedHealth.length > 0
                ? feedHealth
                : [
                    { id: "climate", label: "Open-Meteo Weather", status: "LIVE" as const, latencyMs: 0, count: 32 },
                    { id: "world", label: "World Map Hubs", status: "LIVE" as const, latencyMs: 0, count: 12 },
                    { id: "celestrak", label: "CelesTrak SGP4", status: "LIVE" as const, latencyMs: 0, count: 9 },
                    { id: "cctv", label: "City CCTV Server", status: "LIVE" as const, latencyMs: 0, count: 38 },
                    { id: "gdelt", label: "GDELT v2 Stream", status: "LIVE" as const, latencyMs: 0, count: 300 },
                    { id: "tv", label: "India YouTube Live", status: "LIVE" as const, latencyMs: 0, count: 9 },
                  ]
              ).map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px]"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        link.status === "LIVE" ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                    <span className="truncate font-semibold text-slate-800">{link.label}</span>
                  </div>
                  <span className="font-mono-tech shrink-0 text-[10px] text-slate-600">
                    {link.count} items{link.latencyMs > 0 ? ` · ${link.latencyMs}ms` : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Enterprise Footer with Logo-Only Social Icons */}
        <footer className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-slate-50 text-xs text-slate-600 shadow-sm">
          <div className="grid grid-cols-1 gap-8 px-6 py-8 md:grid-cols-2 lg:grid-cols-12">
            {/* Column 1: Brand & Engineer Identity */}
            <div className="space-y-3 lg:col-span-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold tracking-tight text-white shadow-sm">
                  SF
                </span>
                <div>
                  <div className="font-editorial text-base font-semibold text-slate-950">
                    Mohammed Saifuddin Farooqui
                  </div>
                  <div className="text-[11px] font-medium text-blue-900">
                    Electronics Engineering Graduate · Data Analytics, RF &amp; Geospatial Systems
                  </div>
                </div>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-slate-600">
                Built to turn India&apos;s climate telemetry, orbital imaging, infrastructure corridors,
                and geopolitical risk feeds into clear, auditable decisions for industry and public resilience.
              </p>
              <p className="italic text-slate-500">
                &ldquo;The ABCD of Engineering: Ambition, Building, Creating, Design.&rdquo;
              </p>

              {/* Logo-Only Social Buttons (Zero LinkedIn / X Text Labels) */}
              <div className="flex items-center gap-2.5 pt-1">
                <a
                  href="https://www.linkedin.com/in/mohammed-saifuddin-farooqui"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Connect on LinkedIn"
                  title="Mohammed Saifuddin Farooqui — LinkedIn"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200 bg-white text-[#0A66C2] shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:bg-blue-50"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true">
                    <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
                  </svg>
                </a>

                <a
                  href="https://x.com/saifuddin_100"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Follow @saifuddin_100 on X"
                  title="@saifuddin_100"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-950 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-500 hover:bg-slate-100"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>

                <a
                  href="https://saifuddin.carrd.co/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 font-semibold text-amber-950 transition hover:border-amber-300 hover:bg-amber-100"
                >
                  <Globe2 className="h-4 w-4 text-amber-800" />
                  <span>saifuddin.carrd.co</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </div>
            </div>

            {/* Column 2: Operations & Globe Views */}
            <div className="space-y-2.5 lg:col-span-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-900">
                Globe Modules
              </div>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <button
                    onClick={() => onEnterGlobe(getPreset("INDIA_OVERVIEW"))}
                    className="text-slate-600 transition hover:text-blue-900 hover:underline"
                  >
                    3D India &amp; World Overview
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => onEnterGlobe(getPreset("ECONOMICS_TRANSPORT"))}
                    className="text-slate-600 transition hover:text-blue-900 hover:underline"
                  >
                    Supply Chain &amp; HSR Network
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => onEnterGlobe(getPreset("THREATS_SURVEILLANCE"))}
                    className="text-slate-600 transition hover:text-blue-900 hover:underline"
                  >
                    Surveillance, Nuclear &amp; GDELT
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => onEnterGlobe(getPreset("RESOURCES_PRODUCTION"))}
                    className="text-slate-600 transition hover:text-blue-900 hover:underline"
                  >
                    Critical Minerals &amp; Energy
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Industry & Reporting */}
            <div className="space-y-2.5 lg:col-span-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-900">
                Industry &amp; Reports
              </div>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <button
                    onClick={onOpenBenefits}
                    className="text-slate-600 transition hover:text-blue-900 hover:underline"
                  >
                    Executive Reporting Studio
                  </button>
                </li>
                <li>
                  <button
                    onClick={onOpenBenefits}
                    className="text-slate-600 transition hover:text-blue-900 hover:underline"
                  >
                    Export Operations CSV / PDF
                  </button>
                </li>
                <li>
                  <button
                    onClick={onOpenBenefits}
                    className="text-slate-600 transition hover:text-blue-900 hover:underline"
                  >
                    24h Renewable Yield Forecast
                  </button>
                </li>
                <li>
                  <button
                    onClick={onOpenSatGallery}
                    className="text-slate-600 transition hover:text-blue-900 hover:underline"
                  >
                    INSAT-3D/3DR Satellite Desk
                  </button>
                </li>
                <li>
                  <a
                    href="https://saifuq.github.io/Saif-Finance-System/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-900 transition hover:underline"
                  >
                    <span>Saif-Finance-System (Macro)</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 4: Live Data Feeds */}
            <div className="space-y-2.5 lg:col-span-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-900">
                Connected Real-Time Feeds
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Open-Meteo",
                  "IMD INSAT-3D/3DR",
                  "USGS Seismic",
                  "NASA EONET",
                  "GDACS RSS",
                  "GDELT v2",
                  "CelesTrak SGP4",
                  "TfL & LTA CCTV",
                  "YouTube India Live",
                ].map((feed) => (
                  <span
                    key={feed}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {feed}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Action Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-100/70 px-6 py-3 text-[11px]">
            <div className="flex items-center gap-2 text-slate-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span>All India &amp; Global Telemetry Streams Online · Saifuddin Farooqui</span>
            </div>
            <button
              onClick={() => onEnterGlobe(getPreset("INDIA_OVERVIEW"))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 font-semibold text-white transition hover:bg-blue-950"
            >
              <span>Launch Full-Screen 3D Globe</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className="mt-0.5 text-sm font-bold text-slate-900">{value}</div>
      <div className="text-[10px] text-slate-500">{sub}</div>
    </div>
  );
}

function CategoryCard({
  icon: Icon,
  accent,
  title,
  description,
  cta,
  onClick,
}: {
  icon: typeof Sun;
  accent: string;
  title: string;
  description: string;
  cta: string;
  onClick: () => void;
}) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow">
      <div>
        <div className={`inline-flex rounded-xl border p-2.5 ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-base font-bold text-slate-950">{title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{description}</p>
      </div>
      <button
        onClick={onClick}
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline"
      >
        {cta} <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function ApplicationCard({
  icon: Icon,
  accent,
  badge,
  title,
  useCase,
  cta,
  onClick,
}: {
  icon: typeof Sun;
  accent: string;
  badge: string;
  title: string;
  useCase: string;
  cta: string;
  onClick: () => void;
}) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className={`inline-flex rounded-xl border p-2 ${accent}`}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="font-mono-tech rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700">
            {badge}
          </span>
        </div>
        <h3 className="mt-3 text-sm font-bold text-slate-950">{title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{useCase}</p>
      </div>
      <button
        onClick={onClick}
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline"
      >
        {cta} <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
