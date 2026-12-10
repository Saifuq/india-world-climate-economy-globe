"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Check,
  Compass,
  ExternalLink,
  Globe2,
  Layers,
  PanelRight,
  Search,
  Share2,
  X,
} from "lucide-react";
import {
  INDIA_CORRIDORS,
  INDIA_ENERGY_ASSETS,
  INDIA_OBSERVATION_NODES,
  INDIA_PORTS,
  INDIA_RESOURCES,
  INDIA_RIVER_BASINS,
  INDIA_STATES_DATA,
} from "@/data/india-economics";
import {
  INDIA_TRANSPORT_NODES,
  NUCLEAR_FACILITIES,
} from "@/data/intel-transport-data";
import {
  BasemapTheme,
  CctvCamera,
  EarthquakeEvent,
  GdeltEvent,
  NewsItem,
  PropagatedSatellite,
  SelectedEntity,
  WorldCityMetric,
} from "@/types/atlas";

interface SearchHit {
  id: string;
  label: string;
  sublabel: string;
  badge: string;
  coords: [number, number];
  zoom: number;
  entity: SelectedEntity;
}

interface TopCommandBarProps {
  activeView: "intro" | "globe";
  onChangeView: (view: "intro" | "globe") => void;
  activeLayerCount: number;
  is3D: boolean;
  onToggle3D: () => void;
  isGlobe: boolean;
  onToggleGlobe: () => void;
  basemapTheme: BasemapTheme;
  onChangeBasemapTheme: (theme: BasemapTheme) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  onOpenResources: () => void;
  onOpenSatGallery: () => void;
  onOpenBenefits: () => void;
  onFlyTo: (coords: [number, number], zoom: number) => void;
  onSelectEntity: (entity: SelectedEntity) => void;
  worldCities: WorldCityMetric[];
  satellites: PropagatedSatellite[];
  earthquakes: EarthquakeEvent[];
  newsItems: NewsItem[];
  cctvCameras?: CctvCamera[];
  gdeltEvents?: GdeltEvent[];
  cursorCoords: { lon: number; lat: number; zoom: number };
}

export function TopCommandBar({
  activeView,
  onChangeView,
  activeLayerCount,
  is3D,
  onToggle3D,
  isGlobe,
  onToggleGlobe,
  basemapTheme,
  onChangeBasemapTheme,
  sidebarOpen,
  onToggleSidebar,
  drawerOpen,
  onToggleDrawer,
  onOpenResources,
  onOpenSatGallery,
  onOpenBenefits,
  onFlyTo,
  onSelectEntity,
  worldCities,
  satellites,
  earthquakes,
  newsItems,
  cctvCameras = [],
  gdeltEvents = [],
}: TopCommandBarProps) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape") {
        setFocused(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const searchHits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];

    for (const s of INDIA_STATES_DATA) {
      if (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase() === q ||
        s.keySectors.some((sec) => sec.toLowerCase().includes(q))
      ) {
        hits.push({
          id: `st-${s.id}`,
          label: s.name,
          sublabel: `GSDP ₹${s.gsdpLakhCr}L Cr · ${s.growthPct}% YoY · ${s.renewableGw} GW RE`,
          badge: "State",
          coords: s.coords,
          zoom: 5.8,
          entity: { kind: "state", data: s },
        });
      }
    }

    for (const r of INDIA_RESOURCES) {
      if (
        r.name.toLowerCase().includes(q) ||
        r.commodity.toLowerCase().includes(q) ||
        r.state.toLowerCase().includes(q)
      ) {
        hits.push({
          id: r.id,
          label: r.name,
          sublabel: `${r.commodity} · ${r.state}`,
          badge: "Resource",
          coords: r.coords,
          zoom: 6.8,
          entity: { kind: "resource", data: r },
        });
      }
    }

    for (const p of INDIA_PORTS) {
      if (p.name.toLowerCase().includes(q) || p.state.toLowerCase().includes(q)) {
        hits.push({
          id: p.id,
          label: p.name,
          sublabel: `${p.state} · ${p.throughputMmt} MMT cargo`,
          badge: "Port",
          coords: p.coords,
          zoom: 7.4,
          entity: { kind: "port", data: p },
        });
      }
    }

    for (const e of INDIA_ENERGY_ASSETS) {
      if (e.name.toLowerCase().includes(q) || e.type.toLowerCase().includes(q)) {
        hits.push({
          id: e.id,
          label: e.name,
          sublabel: `${e.type} · ${e.capacityMw} MW (${e.state})`,
          badge: "Energy",
          coords: e.coords,
          zoom: 7.4,
          entity: { kind: "energy", data: e },
        });
      }
    }

    for (const c of INDIA_CORRIDORS) {
      if (c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)) {
        hits.push({
          id: c.id,
          label: c.name,
          sublabel: `${c.category} · ${c.lengthKm} km`,
          badge: "Corridor",
          coords: c.coordinates[Math.floor(c.coordinates.length / 2)],
          zoom: 5.2,
          entity: { kind: "corridor", data: c },
        });
      }
    }

    for (const b of INDIA_RIVER_BASINS) {
      if (b.name.toLowerCase().includes(q) || b.damName.toLowerCase().includes(q)) {
        hits.push({
          id: b.id,
          label: `${b.river} — ${b.damName}`,
          sublabel: `${b.hydroMw} MW Hydro · ${b.irrigationLakhHa}L Ha`,
          badge: "Basin",
          coords: b.coords,
          zoom: 6.8,
          entity: { kind: "basin", data: b },
        });
      }
    }

    for (const n of INDIA_OBSERVATION_NODES) {
      if (n.name.toLowerCase().includes(q) || n.city.toLowerCase().includes(q)) {
        hits.push({
          id: n.id,
          label: n.name,
          sublabel: `${n.code} · ${n.focusMetric}`,
          badge: "Station",
          coords: n.coords,
          zoom: 7.8,
          entity: { kind: "observation", data: n },
        });
      }
    }

    for (const sat of satellites) {
      if (sat.name.toLowerCase().includes(q)) {
        hits.push({
          id: `sat-${sat.noradId}`,
          label: sat.name,
          sublabel: `${sat.agency} · Alt ${sat.altitudeKm} km`,
          badge: "Satellite",
          coords: sat.coords,
          zoom: 3.6,
          entity: { kind: "satellite", data: sat },
        });
      }
    }

    for (const eq of earthquakes) {
      if (eq.place.toLowerCase().includes(q)) {
        hits.push({
          id: eq.id,
          label: eq.title,
          sublabel: `Depth ${eq.depthKm} km · ${eq.seismicZoneHint}`,
          badge: "Quake",
          coords: eq.coords,
          zoom: 6.5,
          entity: { kind: "earthquake", data: eq },
        });
      }
    }

    for (const nw of newsItems) {
      if (nw.title.toLowerCase().includes(q) || nw.locationName.toLowerCase().includes(q)) {
        hits.push({
          id: nw.id,
          label: nw.title,
          sublabel: `${nw.source} · ${nw.locationName}`,
          badge: "News",
          coords: nw.coords,
          zoom: 6.2,
          entity: { kind: "news", data: nw },
        });
      }
    }

    for (const wc of worldCities) {
      if (wc.city.toLowerCase().includes(q) || wc.country.toLowerCase().includes(q)) {
        hits.push({
          id: wc.id,
          label: `${wc.city}, ${wc.country}`,
          sublabel: `GDP $${wc.gdpTrillionUsd}T · ${wc.temperatureC}°C`,
          badge: "World",
          coords: wc.coords,
          zoom: 4.2,
          entity: { kind: "worldCity", data: wc },
        });
      }
    }

    for (const n of NUCLEAR_FACILITIES) {
      if (n.name.toLowerCase().includes(q) || n.country.toLowerCase().includes(q)) {
        hits.push({
          id: n.id,
          label: n.name,
          sublabel: `${n.country} · ${n.capacityMw} MW (${n.status})`,
          badge: "Nuclear",
          coords: n.coords,
          zoom: 6.2,
          entity: { kind: "nuclear", data: n },
        });
      }
    }

    for (const tr of INDIA_TRANSPORT_NODES) {
      if (
        tr.name.toLowerCase().includes(q) ||
        tr.city.toLowerCase().includes(q) ||
        tr.mode.toLowerCase().includes(q)
      ) {
        hits.push({
          id: tr.id,
          label: tr.name,
          sublabel: `${tr.mode} · ${tr.networkKm} km`,
          badge: "Transport",
          coords: tr.coords,
          zoom: 7.0,
          entity: { kind: "transport", data: tr },
        });
      }
    }

    for (const cam of cctvCameras) {
      if (
        cam.name.toLowerCase().includes(q) ||
        cam.city.toLowerCase().includes(q) ||
        cam.source.toLowerCase().includes(q)
      ) {
        hits.push({
          id: cam.id,
          label: cam.name,
          sublabel: `${cam.source} · ${cam.city}`,
          badge: "CCTV",
          coords: cam.coords,
          zoom: 9.2,
          entity: { kind: "cctvCam", data: cam },
        });
      }
    }

    for (const g of gdeltEvents.slice(0, 120)) {
      if (g.place.toLowerCase().includes(q) || g.actor1.toLowerCase().includes(q)) {
        hits.push({
          id: g.id,
          label: g.place,
          sublabel: `GDELT ${g.countryCode} · Goldstein ${g.goldstein}`,
          badge: "GDELT",
          coords: g.coords,
          zoom: 5.5,
          entity: { kind: "gdelt", data: g },
        });
      }
    }

    return hits.slice(0, 10);
  }, [query, worldCities, satellites, earthquakes, newsItems, cctvCameras, gdeltEvents]);

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md">
      {/* Left: Brand & Classic Navigation Menu */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => onChangeView("intro")}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
            SF
          </span>
          <div className="leading-tight">
            <div className="text-xs font-bold text-slate-950">
              India Climate &amp; Resource Globe
            </div>
            <div className="text-[10px] text-slate-500">
              Saifuddin Farooqui · Electronics Engineer
            </div>
          </div>
        </button>

        {/* Primary Modern Navigation Menu */}
        <nav className="hidden md:flex items-center gap-1 border-l border-slate-200 pl-3">
          <button
            onClick={() => onChangeView("intro")}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              activeView === "intro"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            Introduction
          </button>
          <button
            onClick={() => onChangeView("globe")}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              activeView === "globe"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
            }`}
          >
            3D Globe Map
          </button>
          <button
            onClick={onOpenResources}
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-amber-50 hover:text-amber-900"
          >
            Resources
          </button>
          <button
            onClick={onOpenSatGallery}
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-sky-900"
          >
            Indian Satellites
          </button>
          <button
            onClick={onOpenBenefits}
            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-900"
          >
            Industry &amp; Reports
          </button>
          <a
            href="https://saifuddin.carrd.co/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-900 transition hover:bg-blue-50"
          >
            Portfolio <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://www.linkedin.com/in/mohammed-saifuddin-farooqui"
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
            title="LinkedIn — Mohammed Saifuddin Farooqui"
            className="hidden sm:inline-flex items-center justify-center rounded-lg p-1.5 text-[#0A66C2] transition hover:bg-blue-50"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
              <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
            </svg>
          </a>
          <a
            href="https://x.com/saifuddin_100"
            target="_blank"
            rel="noreferrer"
            aria-label="X"
            title="X (@saifuddin_100)"
            className="hidden sm:inline-flex items-center justify-center rounded-lg p-1.5 text-slate-900 transition hover:bg-slate-100"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>
        </nav>
      </div>

      {/* Right: Search & Map Workspace Controls */}
      <div className="flex items-center gap-1.5">
        <div className="relative hidden xl:block w-64">
          <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 focus-within:border-slate-400 focus-within:bg-white">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              ref={inputRef}
              value={query}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 180)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search states, lithium, nuclear, CCTV…"
              className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {focused && searchHits.length > 0 && (
            <div className="hud-panel-strong absolute left-0 right-0 top-10 z-50 max-h-80 overflow-y-auto rounded-lg p-1.5">
              {searchHits.map((hit) => (
                <button
                  key={hit.id}
                  onMouseDown={() => {
                    onChangeView("globe");
                    onFlyTo(hit.coords, hit.zoom);
                    onSelectEntity(hit.entity);
                    setQuery("");
                    setFocused(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition hover:bg-slate-100"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900">
                      {hit.label}
                    </div>
                    <div className="truncate text-[10px] text-slate-600">
                      {hit.sublabel}
                    </div>
                  </div>
                  <span className="shrink-0 rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                    {hit.badge}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {activeView === "globe" && (
          <>
            <button
              onClick={onToggleSidebar}
              title="Toggle Map Layers"
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
                sidebarOpen
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Layers ({activeLayerCount})</span>
            </button>

            <button
              onClick={onToggleGlobe}
              title="Switch between 3D Globe and Flat Map"
              className={`flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                isGlobe
                  ? "border-blue-800/35 bg-blue-50 text-blue-900"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <Globe2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isGlobe ? "Globe" : "Flat"}</span>
            </button>

            <button
              onClick={onToggle3D}
              title="Tilt 3D View"
              className={`hidden sm:flex h-9 items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition ${
                is3D
                  ? "border-blue-800/35 bg-blue-50 text-blue-900"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>{is3D ? "3D" : "2D"}</span>
            </button>

            <button
              onClick={() => onFlyTo([79.5, 21.3], 3.65)}
              title="Center Globe on India"
              className="hidden sm:flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Compass className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">India</span>
            </button>

            <button
              onClick={() => onFlyTo([55.0, 20.0], 1.75)}
              title="Zoom Out to World Globe"
              className="hidden sm:flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>World</span>
            </button>

            <select
              value={basemapTheme}
              onChange={(e) => onChangeBasemapTheme(e.target.value as BasemapTheme)}
              title="Globe Basemap Style"
              className="hidden lg:block h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 focus:border-slate-400 focus:outline-none"
            >
              <option value="positron">Light Atlas</option>
              <option value="relief">World Relief</option>
              <option value="satellite">Satellite</option>
            </select>

            <button
              onClick={handleCopyShareUrl}
              title="Share layer URL"
              className="hidden sm:flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden lg:inline">{copied ? "Copied" : "Share"}</span>
            </button>

            <button
              onClick={onToggleDrawer}
              title="Toggle Details & Prediction Drawer"
              className={`flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
                drawerOpen
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <PanelRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
