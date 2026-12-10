"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import {
  CABLE_LANDING_STATIONS,
  findStateByGeoName,
  INDIA_CABLES,
  INDIA_CORRIDORS,
  INDIA_ENERGY_ASSETS,
  INDIA_OBSERVATION_NODES,
  INDIA_PORTS,
  INDIA_RESOURCES,
  INDIA_RIVER_BASINS,
  INDIA_STATES_DATA,
} from "@/data/india-economics";
import {
  INDIA_TRANSPORT_LINES,
  INDIA_TRANSPORT_NODES,
  NUCLEAR_FACILITIES,
} from "@/data/intel-transport-data";
import { buildSolarTerminatorGeoJSON } from "@/lib/solar";
import {
  BasemapTheme,
  CctvCamera,
  EarthquakeEvent,
  GdeltEvent,
  IncidentEvent,
  LayerId,
  LiveAlertPin,
  NewsItem,
  PropagatedSatellite,
  SelectedEntity,
  StateChoroplethMetric,
  WeatherStation,
  WorldCityMetric,
} from "@/types/atlas";
import { WindOverlayCanvas } from "./WindOverlayCanvas";

interface IndiaMapCanvasProps {
  activeLayers: LayerId[];
  stateMetric: StateChoroplethMetric;
  basemapTheme?: BasemapTheme;
  weatherStations: WeatherStation[];
  worldCities?: WorldCityMetric[];
  earthquakes: EarthquakeEvent[];
  incidents: IncidentEvent[];
  satellites: PropagatedSatellite[];
  newsItems: NewsItem[];
  cctvCameras?: CctvCamera[];
  gdeltEvents?: GdeltEvent[];
  liveAlerts?: LiveAlertPin[];
  forecastHourOffset: number;
  windParticlesEnabled: boolean;
  windSpeedMultiplier: number;
  is3D: boolean;
  isGlobe?: boolean;
  flyTarget: { coords: [number, number]; zoom: number; ts: number } | null;
  onSelectEntity: (entity: SelectedEntity) => void;
  onCursorMove?: (coords: { lon: number; lat: number; zoom: number }) => void;
}

function interpolateAlongPath(
  coords: [number, number][],
  t: number
): [number, number] {
  if (coords.length === 0) return [78.96, 21.59];
  if (coords.length === 1) return coords[0];
  const clamped = ((t % 1) + 1) % 1;
  const totalSegs = coords.length - 1;
  const scaled = clamped * totalSegs;
  const idx = Math.min(Math.floor(scaled), totalSegs - 1);
  const localT = scaled - idx;
  const [x1, y1] = coords[idx];
  const [x2, y2] = coords[idx + 1];
  return [x1 + (x2 - x1) * localT, y1 + (y2 - y1) * localT];
}

function buildStateMetricColorExpression(
  metric: StateChoroplethMetric
): maplibregl.ExpressionSpecification {
  if (metric === "gsdpLakhCr") {
    return [
      "interpolate",
      ["linear"],
      ["coalesce", ["get", "gsdpLakhCr"], 0],
      0.2,
      "rgba(241, 245, 249, 0.48)",
      5,
      "rgba(186, 230, 253, 0.52)",
      15,
      "rgba(253, 230, 138, 0.55)",
      28,
      "rgba(251, 191, 36, 0.58)",
      42,
      "rgba(217, 119, 6, 0.62)",
    ];
  }
  if (metric === "growthPct") {
    return [
      "interpolate",
      ["linear"],
      ["coalesce", ["get", "growthPct"], 6.5],
      6.4,
      "rgba(226, 232, 240, 0.48)",
      7.4,
      "rgba(167, 243, 208, 0.52)",
      8.1,
      "rgba(52, 211, 153, 0.56)",
      8.8,
      "rgba(5, 150, 105, 0.62)",
    ];
  }
  if (metric === "perCapitaInr") {
    return [
      "interpolate",
      ["linear"],
      ["coalesce", ["get", "perCapitaInr"], 100000],
      70000,
      "rgba(241, 245, 249, 0.48)",
      160000,
      "rgba(191, 219, 254, 0.54)",
      280000,
      "rgba(129, 140, 248, 0.55)",
      450000,
      "rgba(67, 56, 202, 0.6)",
    ];
  }
  if (metric === "renewableGw") {
    return [
      "interpolate",
      ["linear"],
      ["coalesce", ["get", "renewableGw"], 0],
      0.2,
      "rgba(241, 245, 249, 0.46)",
      3,
      "rgba(153, 246, 228, 0.52)",
      12,
      "rgba(52, 211, 153, 0.56)",
      28,
      "rgba(4, 120, 87, 0.62)",
    ];
  }
  return [
    "interpolate",
    ["linear"],
    ["coalesce", ["get", "sdgScore"], 60],
    58,
    "rgba(254, 202, 202, 0.52)",
    67,
    "rgba(253, 230, 138, 0.52)",
    74,
    "rgba(186, 230, 253, 0.54)",
    79,
    "rgba(110, 231, 183, 0.6)",
  ];
}

const SHIPPING_LANES: [number, number][][] = [
  [
    [60.0, 22.8],
    [68.5, 22.2],
    [72.6, 18.9],
    [74.5, 13.0],
    [76.95, 8.2],
    [80.8, 6.2],
    [88.0, 6.0],
    [95.5, 6.2],
  ],
  [
    [76.95, 8.2],
    [78.4, 8.8],
    [80.6, 13.1],
    [83.6, 17.6],
    [87.0, 20.1],
    [88.2, 21.8],
  ],
  [
    [70.2, 22.8],
    [66.0, 21.2],
    [58.5, 24.5],
  ],
];

export function IndiaMapCanvas({
  activeLayers,
  stateMetric,
  basemapTheme = "positron",
  weatherStations,
  worldCities = [],
  earthquakes,
  incidents,
  satellites,
  newsItems,
  cctvCameras = [],
  gdeltEvents = [],
  liveAlerts = [],
  forecastHourOffset,
  windParticlesEnabled,
  windSpeedMultiplier,
  is3D,
  isGlobe = true,
  flyTarget,
  onSelectEntity,
  onCursorMove,
}: IndiaMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const weatherRef = useRef(weatherStations);
  weatherRef.current = weatherStations;
  const worldCitiesRef = useRef(worldCities);
  worldCitiesRef.current = worldCities;
  const quakesRef = useRef(earthquakes);
  quakesRef.current = earthquakes;
  const incidentsRef = useRef(incidents);
  incidentsRef.current = incidents;
  const satsRef = useRef(satellites);
  satsRef.current = satellites;
  const newsRef = useRef(newsItems);
  newsRef.current = newsItems;
  const cctvRef = useRef(cctvCameras);
  cctvRef.current = cctvCameras;
  const gdeltRef = useRef(gdeltEvents);
  gdeltRef.current = gdeltEvents;
  const alertsRef = useRef(liveAlerts);
  alertsRef.current = liveAlerts;
  const onSelectRef = useRef(onSelectEntity);
  onSelectRef.current = onSelectEntity;
  const onCursorRef = useRef(onCursorMove);
  onCursorRef.current = onCursorMove;
  const activeLayersRef = useRef(activeLayers);
  activeLayersRef.current = activeLayers;
  const stateMetricRef = useRef(stateMetric);
  stateMetricRef.current = stateMetric;
  const basemapThemeRef = useRef(basemapTheme);
  basemapThemeRef.current = basemapTheme;
  const is3DRef = useRef(is3D);
  is3DRef.current = is3D;
  const isGlobeRef = useRef(isGlobe);
  isGlobeRef.current = isGlobe;

  const findNearestWeather = (coords: [number, number]): WeatherStation | undefined => {
    let best: WeatherStation | undefined;
    let bestDist = Infinity;
    for (const st of weatherRef.current) {
      const dx = st.coords[0] - coords[0];
      const dy = st.coords[1] - coords[1];
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = st;
      }
    }
    return best;
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const dpr =
      typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2.5) : 1;

    const map = new maplibregl.Map({
      container: containerRef.current,
      center: [79.5, 21.3],
      zoom: 3.65,
      minZoom: 1.4,
      maxZoom: 13,
      pitch: is3DRef.current ? 42 : 0,
      bearing: 0,
      pixelRatio: dpr,
      attributionControl: false,
      style: "/api/map-style",
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "bottom-right");

    map.on("mousemove", (e) => {
      onCursorRef.current?.({
        lon: Number(e.lngLat.lng.toFixed(3)),
        lat: Number(e.lngLat.lat.toFixed(3)),
        zoom: Number(map.getZoom().toFixed(2)),
      });
    });

    map.on("load", async () => {
      try {
        map.setProjection({ type: isGlobeRef.current ? "globe" : "mercator" });
      } catch {
        // Ignore if projection unsupported
      }

      // Optional World Relief & World Satellite Basemap Overlays (instant toggle)
      const firstLabelId = map
        .getStyle()
        .layers.find((l) => l.type === "symbol")?.id;

      map.addSource("esri-relief-src", {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
      });
      map.addLayer(
        {
          id: "layer-basemap-relief",
          type: "raster",
          source: "esri-relief-src",
          layout: { visibility: basemapThemeRef.current === "relief" ? "visible" : "none" },
        },
        firstLabelId
      );

      map.addSource("esri-sat-src", {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
      });
      map.addLayer(
        {
          id: "layer-basemap-satellite",
          type: "raster",
          source: "esri-sat-src",
          layout: { visibility: basemapThemeRef.current === "satellite" ? "visible" : "none" },
        },
        firstLabelId
      );

      // Satellite Reflectance Overlay (optional layer)
      map.addSource("sat-imagery-src", {
        type: "raster",
        tiles: ["/api/sat-tile?z={z}&x={x}&y={y}"],
        tileSize: 256,
        maxzoom: 9,
        bounds: [56, 2, 102, 40],
      });
      map.addLayer({
        id: "layer-sat-imagery",
        type: "raster",
        source: "sat-imagery-src",
        layout: { visibility: "none" },
        paint: {
          "raster-opacity": 0.34,
          "raster-contrast": 0.12,
        },
      });

      // 1. Day/Night Solar Terminator
      map.addSource("day-night-src", {
        type: "geojson",
        data: buildSolarTerminatorGeoJSON(new Date()),
      });
      map.addLayer({
        id: "layer-day-night-fill",
        type: "fill",
        source: "day-night-src",
        filter: ["==", ["get", "type"], "night-shadow"],
        paint: {
          "fill-color": "#1e293b",
          "fill-opacity": 0.16,
        },
      });
      map.addLayer({
        id: "layer-day-night-line",
        type: "line",
        source: "day-night-src",
        filter: ["==", ["get", "type"], "terminator-line"],
        paint: {
          "line-color": "#1d4ed8",
          "line-width": 1.6,
          "line-dasharray": [4, 3],
          "line-opacity": 0.65,
        },
      });

      // 2. India States GeoJSON enriched with GSDP / Climate / SDG properties
      let statesGeo: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
      try {
        const res = await fetch("/data/india-states.geojson");
        if (res.ok) {
          const raw = (await res.json()) as GeoJSON.FeatureCollection;
          statesGeo = {
            type: "FeatureCollection",
            features: raw.features.map((f, idx) => {
              const stNm = String((f.properties as Record<string, unknown>)?.st_nm ?? "");
              const stData = findStateByGeoName(stNm);
              return {
                ...f,
                id: idx + 1,
                properties: {
                  ...f.properties,
                  stateId: stData?.id ?? stNm,
                  displayName: stData?.name ?? stNm,
                  gsdpLakhCr: stData?.gsdpLakhCr ?? 1,
                  growthPct: stData?.growthPct ?? 7.0,
                  perCapitaInr: stData?.perCapitaInr ?? 150000,
                  renewableGw: stData?.renewableGw ?? 0.5,
                  sdgScore: stData?.sdgScore ?? 68,
                },
              };
            }),
          };
        }
      } catch {
        // Fallback silently if offline
      }

      map.addSource("india-states-src", {
        type: "geojson",
        data: statesGeo,
      });

      map.addLayer({
        id: "layer-state-gdp-fill",
        type: "fill",
        source: "india-states-src",
        paint: {
          "fill-color": buildStateMetricColorExpression(stateMetricRef.current),
          "fill-opacity": [
            "case",
            ["boolean", ["feature-state", "hover"], false],
            0.8,
            0.52,
          ],
        },
      });

      map.addLayer({
        id: "layer-india-borders",
        type: "line",
        source: "india-states-src",
        paint: {
          "line-color": "#1e3a8a",
          "line-width": 1.05,
          "line-opacity": 0.52,
        },
      });

      // 3. Rain / Precipitation Heatmap & Cells
      map.addSource("rain-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-rain-glow",
        type: "circle",
        source: "rain-src",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "intensity"], 0],
            0,
            16,
            2,
            40,
            10,
            72,
          ],
          "circle-color": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "intensity"], 0],
            0,
            "rgba(14, 165, 233, 0.08)",
            0.5,
            "rgba(2, 132, 199, 0.34)",
            3,
            "rgba(29, 78, 216, 0.52)",
            10,
            "rgba(109, 40, 217, 0.62)",
          ],
          "circle-blur": 0.72,
        },
      });

      // 4. Heat & Urban AQI layer
      map.addSource("heat-aqi-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-heat-aqi-halo",
        type: "circle",
        source: "heat-aqi-src",
        paint: {
          "circle-radius": 18,
          "circle-color": [
            "case",
            [">=", ["get", "usAqi"], 150],
            "rgba(185, 28, 28, 0.25)",
            [">=", ["get", "temp"], 34],
            "rgba(217, 119, 6, 0.25)",
            "rgba(190, 18, 60, 0.14)",
          ],
          "circle-blur": 0.55,
        },
      });
      map.addLayer({
        id: "layer-heat-aqi-dot",
        type: "circle",
        source: "heat-aqi-src",
        paint: {
          "circle-radius": 5,
          "circle-color": [
            "case",
            [">=", ["get", "usAqi"], 150],
            "#b91c1c",
            [">=", ["get", "temp"], 34],
            "#d97706",
            "#be123c",
          ],
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 5. Monsoon River Basins & Reservoirs
      map.addSource("basins-line-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: INDIA_RIVER_BASINS.map((b) => ({
            type: "Feature",
            properties: { id: b.id, name: b.name },
            geometry: { type: "LineString", coordinates: b.path },
          })),
        },
      });
      map.addLayer({
        id: "layer-monsoon-basins-line",
        type: "line",
        source: "basins-line-src",
        paint: {
          "line-color": "#0284c7",
          "line-width": 2.4,
          "line-opacity": 0.78,
        },
      });
      map.addSource("basins-dam-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: INDIA_RIVER_BASINS.map((b) => ({
            type: "Feature",
            properties: { id: b.id, name: b.damName, river: b.river },
            geometry: { type: "Point", coordinates: b.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-monsoon-basins-dams",
        type: "circle",
        source: "basins-dam-src",
        paint: {
          "circle-radius": 6.5,
          "circle-color": "#0284c7",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 6. Natural Resources (Minerals/Ore/Energy & Agriculture/Bio-Resources)
      const minerals = INDIA_RESOURCES.filter(
        (r) => r.resourceCategory !== "Agriculture & Forestry"
      );
      const agri = INDIA_RESOURCES.filter(
        (r) => r.resourceCategory === "Agriculture & Forestry"
      );

      map.addSource("resources-minerals-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: minerals.map((r) => ({
            type: "Feature",
            properties: { id: r.id, name: r.name, cat: r.resourceCategory },
            geometry: { type: "Point", coordinates: r.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-resources-minerals",
        type: "circle",
        source: "resources-minerals-src",
        paint: {
          "circle-radius": 6.8,
          "circle-color": [
            "match",
            ["get", "cat"],
            "Critical Minerals",
            "#7c2d12",
            "Energy Reserves",
            "#334155",
            "#9a3412",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#fef3c7",
        },
      });

      map.addSource("resources-agri-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: agri.map((r) => ({
            type: "Feature",
            properties: { id: r.id, name: r.name },
            geometry: { type: "Point", coordinates: r.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-resources-agri",
        type: "circle",
        source: "resources-agri-src",
        paint: {
          "circle-radius": 6.8,
          "circle-color": "#15803d",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#dcfce7",
        },
      });

      // 7. Subsea Fiber Cables & Landing Stations
      map.addSource("cables-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: INDIA_CABLES.map((c) => ({
            type: "Feature",
            properties: { id: c.id, name: c.name },
            geometry: { type: "LineString", coordinates: c.coordinates },
          })),
        },
      });
      map.addLayer({
        id: "layer-cables-line",
        type: "line",
        source: "cables-src",
        paint: {
          "line-color": "#6d28d9",
          "line-width": 2.0,
          "line-opacity": 0.75,
        },
      });
      map.addSource("cables-cls-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: CABLE_LANDING_STATIONS.map((cls) => ({
            type: "Feature",
            properties: { id: cls.id, city: cls.city, cableCount: cls.cableCount },
            geometry: { type: "Point", coordinates: cls.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-cables-cls",
        type: "circle",
        source: "cables-cls-src",
        paint: {
          "circle-radius": 6.5,
          "circle-color": "#7c3aed",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 8. Corridors: econ_corridors, sdk_sea, sdk_air, sdk_naval
      const addCorridorDomain = (
        domain: "econ_corridors" | "sdk_sea" | "sdk_air" | "sdk_naval",
        color: string,
        width: number,
        dashed: boolean
      ) => {
        const list = INDIA_CORRIDORS.filter((c) => c.domain === domain);
        map.addSource(`corr-${domain}-src`, {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: list.map((c) => ({
              type: "Feature",
              properties: { id: c.id, name: c.name, code: c.code },
              geometry: { type: "LineString", coordinates: c.coordinates },
            })),
          },
        });
        map.addLayer({
          id: `layer-${domain}-line`,
          type: "line",
          source: `corr-${domain}-src`,
          paint: {
            "line-color": color,
            "line-width": width,
            "line-opacity": 0.85,
            ...(dashed ? { "line-dasharray": [3, 2.5] } : {}),
          },
        });
      };

      addCorridorDomain("econ_corridors", "#b45309", 2.6, false);
      addCorridorDomain("sdk_sea", "#0369a1", 2.1, true);
      addCorridorDomain("sdk_air", "#4338ca", 1.7, true);
      addCorridorDomain("sdk_naval", "#0f766e", 2.0, true);

      map.addSource("anim-vessels-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-maritime-vessels",
        type: "circle",
        source: "anim-vessels-src",
        paint: {
          "circle-radius": 3.8,
          "circle-color": "#0284c7",
          "circle-stroke-width": 1.2,
          "circle-stroke-color": "#ffffff",
        },
      });

      map.addSource("anim-air-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-sdk-air-planes",
        type: "circle",
        source: "anim-air-src",
        paint: {
          "circle-radius": 4,
          "circle-color": "#3730a3",
          "circle-stroke-width": 1.3,
          "circle-stroke-color": "#ffffff",
        },
      });

      map.addSource("anim-freight-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-econ-freight",
        type: "circle",
        source: "anim-freight-src",
        paint: {
          "circle-radius": 4,
          "circle-color": "#92400e",
          "circle-stroke-width": 1.3,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 9. Maritime Ports
      map.addSource("ports-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: INDIA_PORTS.map((p) => ({
            type: "Feature",
            properties: {
              id: p.id,
              name: p.name,
              throughputMmt: p.throughputMmt,
            },
            geometry: { type: "Point", coordinates: p.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-maritime-ports",
        type: "circle",
        source: "ports-src",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "throughputMmt"],
            20,
            5.5,
            150,
            9.0,
            300,
            11.0,
          ],
          "circle-color": "#0369a1",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });
      map.addLayer({
        id: "layer-maritime-labels",
        type: "symbol",
        source: "ports-src",
        layout: {
          "text-field": ["get", "name"],
          "text-size": 10.5,
          "text-offset": [0, 1.35],
          "text-anchor": "top",
          "text-optional": true,
        },
        paint: {
          "text-color": "#0c4a6e",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1.8,
        },
      });

      // 10. Clean Energy & Green Hydrogen Grid
      map.addSource("energy-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: INDIA_ENERGY_ASSETS.map((e) => ({
            type: "Feature",
            properties: {
              id: e.id,
              name: e.name,
              type: e.type,
              capacityMw: e.capacityMw,
            },
            geometry: { type: "Point", coordinates: e.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-energy-grid",
        type: "circle",
        source: "energy-src",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["get", "capacityMw"],
            750,
            5.5,
            3000,
            8.5,
            30000,
            11.5,
          ],
          "circle-color": [
            "match",
            ["get", "type"],
            "Solar Park",
            "#d97706",
            "Wind Cluster",
            "#0f766e",
            "Green Hydrogen",
            "#047857",
            "Nuclear",
            "#7e22ce",
            "#0284c7",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 11. Weather / Wind Barbs
      map.addSource("wind-nodes-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-wind-nodes",
        type: "circle",
        source: "wind-nodes-src",
        paint: {
          "circle-radius": 4.2,
          "circle-color": "#0f766e",
          "circle-opacity": 0.85,
          "circle-stroke-width": 1.2,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 12. Ground Telemetry Stations (cctv)
      map.addSource("cctv-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: INDIA_OBSERVATION_NODES.map((n) => ({
            type: "Feature",
            properties: { id: n.id, code: n.code, name: n.name },
            geometry: { type: "Point", coordinates: n.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-cctv-nodes",
        type: "circle",
        source: "cctv-src",
        paint: {
          "circle-radius": 6,
          "circle-color": "#0e7490",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 13. Earthquakes (USGS Live)
      map.addSource("earthquakes-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-earthquakes-pulse",
        type: "circle",
        source: "earthquakes-src",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "magnitude"], 3],
            2.5,
            10,
            4.5,
            18,
            6.5,
            28,
          ],
          "circle-color": "rgba(185, 28, 28, 0.18)",
          "circle-stroke-width": 1.6,
          "circle-stroke-color": "#b91c1c",
        },
      });
      map.addLayer({
        id: "layer-earthquakes-core",
        type: "circle",
        source: "earthquakes-src",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["coalesce", ["get", "magnitude"], 3],
            2.5,
            3.8,
            5.5,
            7.5,
          ],
          "circle-color": "#dc2626",
        },
      });

      // 14. Regional Incidents (EONET + NDMA)
      map.addSource("incidents-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-incidents-ring",
        type: "circle",
        source: "incidents-src",
        paint: {
          "circle-radius": 13,
          "circle-color": "rgba(194, 65, 12, 0.16)",
          "circle-stroke-width": 1.6,
          "circle-stroke-color": "#c2410c",
        },
      });
      map.addLayer({
        id: "layer-incidents-dot",
        type: "circle",
        source: "incidents-src",
        paint: {
          "circle-radius": 5,
          "circle-color": "#ea580c",
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 15. Satellites (SGP4 Live Orbits + Markers)
      map.addSource("sat-tracks-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-sat-tracks",
        type: "line",
        source: "sat-tracks-src",
        paint: {
          "line-color": "#7e22ce",
          "line-width": 1.3,
          "line-dasharray": [2, 2],
          "line-opacity": 0.56,
        },
      });
      map.addSource("sat-nodes-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-sat-nodes",
        type: "circle",
        source: "sat-nodes-src",
        paint: {
          "circle-radius": 6.5,
          "circle-color": "#7e22ce",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });
      map.addLayer({
        id: "layer-sat-labels",
        type: "symbol",
        source: "sat-nodes-src",
        layout: {
          "text-field": ["get", "name"],
          "text-size": 10.5,
          "text-offset": [0, 1.25],
          "text-anchor": "top",
          "text-optional": true,
        },
        paint: {
          "text-color": "#4c1d95",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1.8,
        },
      });

      // 16. Geoparsed Live News Pins
      map.addSource("news-pins-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-news-pins",
        type: "circle",
        source: "news-pins-src",
        paint: {
          "circle-radius": 5.8,
          "circle-color": "#a16207",
          "circle-stroke-width": 1.8,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 17. Global World Map Hubs (from /api/world)
      map.addSource("world-cities-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-world-cities",
        type: "circle",
        source: "world-cities-src",
        paint: {
          "circle-radius": 5.5,
          "circle-color": "#1e3a8a",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });
      map.addLayer({
        id: "layer-world-labels",
        type: "symbol",
        source: "world-cities-src",
        layout: {
          "text-field": ["get", "label"],
          "text-size": 10,
          "text-offset": [0, 1.2],
          "text-anchor": "top",
          "text-optional": true,
        },
        paint: {
          "text-color": "#1e3a8a",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1.8,
        },
      });

      // 18. Nuclear Facilities (64 sites: India + Global)
      map.addSource("nuclear-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: NUCLEAR_FACILITIES.map((n) => ({
            type: "Feature",
            properties: { id: n.id, name: n.name, status: n.status },
            geometry: { type: "Point", coordinates: n.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-nuclear-nodes",
        type: "circle",
        source: "nuclear-src",
        paint: {
          "circle-radius": 6,
          "circle-color": [
            "match",
            ["get", "status"],
            "Operational",
            "#eab308",
            "Under Construction",
            "#3b82f6",
            "#94a3b8",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#1e293b",
        },
      });
      map.addLayer({
        id: "layer-nuclear-labels",
        type: "symbol",
        source: "nuclear-src",
        minzoom: 3.5,
        layout: {
          "text-field": ["get", "name"],
          "text-size": 9.5,
          "text-offset": [0, 1.2],
          "text-anchor": "top",
          "text-optional": true,
        },
        paint: {
          "text-color": "#713f12",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1.6,
        },
      });

      // 19. High-Speed Rail & Expressway Transport Network
      map.addSource("transport-lines-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: INDIA_TRANSPORT_LINES.map((l) => ({
            type: "Feature",
            properties: { id: l.id, name: l.name, category: l.category },
            geometry: { type: "LineString", coordinates: l.coordinates },
          })),
        },
      });
      map.addLayer({
        id: "layer-transport-lines",
        type: "line",
        source: "transport-lines-src",
        paint: {
          "line-color": [
            "match",
            ["get", "category"],
            "High-Speed Rail",
            "#0f766e",
            "#0d9488",
          ],
          "line-width": 2.4,
          "line-dasharray": [3, 1.5],
          "line-opacity": 0.88,
        },
      });
      map.addSource("transport-nodes-src", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: INDIA_TRANSPORT_NODES.map((t) => ({
            type: "Feature",
            properties: { id: t.id, name: t.name, mode: t.mode },
            geometry: { type: "Point", coordinates: t.coords },
          })),
        },
      });
      map.addLayer({
        id: "layer-transport-nodes",
        type: "circle",
        source: "transport-nodes-src",
        paint: {
          "circle-radius": 6.2,
          "circle-color": "#0d9488",
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 20. GDELT Events (up to 600 geolocated global events)
      map.addSource("gdelt-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-gdelt-events",
        type: "circle",
        source: "gdelt-src",
        paint: {
          "circle-radius": 4,
          "circle-color": "#64748b",
          "circle-opacity": 0.72,
          "circle-stroke-width": 1,
          "circle-stroke-color": "#ffffff",
        },
      });

      // 21. Live Alert Pins (47 multi-agency alerts)
      map.addSource("live-alerts-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "layer-live-alerts-ring",
        type: "circle",
        source: "live-alerts-src",
        paint: {
          "circle-radius": 11,
          "circle-color": "rgba(225, 29, 72, 0.16)",
          "circle-stroke-width": 1.6,
          "circle-stroke-color": "#e11d48",
        },
      });
      map.addLayer({
        id: "layer-live-alerts-dot",
        type: "circle",
        source: "live-alerts-src",
        paint: {
          "circle-radius": 4.8,
          "circle-color": "#e11d48",
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#ffffff",
        },
      });

      let hoveredStateId: string | number | null = null;
      const interactiveLayers = [
        "layer-world-cities",
        "layer-nuclear-nodes",
        "layer-transport-nodes",
        "layer-live-alerts-ring",
        "layer-gdelt-events",
        "layer-maritime-ports",
        "layer-energy-grid",
        "layer-resources-minerals",
        "layer-resources-agri",
        "layer-monsoon-basins-dams",
        "layer-cctv-nodes",
        "layer-earthquakes-pulse",
        "layer-incidents-ring",
        "layer-sat-nodes",
        "layer-news-pins",
        "layer-cables-line",
        "layer-cables-cls",
        "layer-econ_corridors-line",
        "layer-sdk_sea-line",
        "layer-sdk_air-line",
        "layer-sdk_naval-line",
        "layer-wind-nodes",
        "layer-heat-aqi-dot",
        "layer-state-gdp-fill",
      ];

      for (const lid of interactiveLayers) {
        map.on("mouseenter", lid, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", lid, () => {
          map.getCanvas().style.cursor = "";
        });
      }

      map.on("mousemove", "layer-state-gdp-fill", (e) => {
        if (!e.features?.length) return;
        if (hoveredStateId !== null) {
          map.setFeatureState(
            { source: "india-states-src", id: hoveredStateId },
            { hover: false }
          );
        }
        hoveredStateId = e.features[0].id ?? null;
        if (hoveredStateId !== null) {
          map.setFeatureState(
            { source: "india-states-src", id: hoveredStateId },
            { hover: true }
          );
        }
      });

      map.on("mouseleave", "layer-state-gdp-fill", () => {
        if (hoveredStateId !== null) {
          map.setFeatureState(
            { source: "india-states-src", id: hoveredStateId },
            { hover: false }
          );
        }
        hoveredStateId = null;
      });

      map.on("click", (e) => {
        const pointFeatures = map.queryRenderedFeatures(e.point, {
          layers: interactiveLayers.filter(
            (l) => l !== "layer-state-gdp-fill" && map.getLayer(l)
          ),
        });

        if (pointFeatures.length > 0) {
          const feat = pointFeatures[0];
          const lid = feat.layer.id;
          const id = String(feat.properties?.id ?? "");

          if (lid === "layer-world-cities") {
            const wc = worldCitiesRef.current.find((w) => w.id === id);
            if (wc) {
              onSelectRef.current({ kind: "worldCity", data: wc });
              return;
            }
          }
          if (lid === "layer-resources-minerals" || lid === "layer-resources-agri") {
            const resNode = INDIA_RESOURCES.find((r) => r.id === id);
            if (resNode) {
              onSelectRef.current({
                kind: "resource",
                data: resNode,
                weather: findNearestWeather(resNode.coords),
              });
              return;
            }
          }
          if (lid === "layer-maritime-ports") {
            const port = INDIA_PORTS.find((p) => p.id === id);
            if (port) {
              onSelectRef.current({
                kind: "port",
                data: port,
                weather: findNearestWeather(port.coords),
              });
              return;
            }
          }
          if (lid === "layer-energy-grid") {
            const asset = INDIA_ENERGY_ASSETS.find((a) => a.id === id);
            if (asset) {
              onSelectRef.current({
                kind: "energy",
                data: asset,
                weather: findNearestWeather(asset.coords),
              });
              return;
            }
          }
          if (lid === "layer-monsoon-basins-dams") {
            const basin = INDIA_RIVER_BASINS.find((b) => b.id === id);
            if (basin) {
              onSelectRef.current({
                kind: "basin",
                data: basin,
                weather: findNearestWeather(basin.coords),
              });
              return;
            }
          }
          if (lid === "layer-nuclear-nodes") {
            const nuc = NUCLEAR_FACILITIES.find((n) => n.id === id);
            if (nuc) {
              onSelectRef.current({ kind: "nuclear", data: nuc });
              return;
            }
          }
          if (lid === "layer-transport-nodes") {
            const tr = INDIA_TRANSPORT_NODES.find((t) => t.id === id);
            if (tr) {
              onSelectRef.current({ kind: "transport", data: tr });
              return;
            }
          }
          if (lid === "layer-live-alerts-ring") {
            const al = alertsRef.current.find((a) => a.id === id);
            if (al) {
              onSelectRef.current({ kind: "alertPin", data: al });
              return;
            }
          }
          if (lid === "layer-gdelt-events") {
            const gd = gdeltRef.current.find((g) => g.id === id);
            if (gd) {
              onSelectRef.current({ kind: "gdelt", data: gd });
              return;
            }
          }
          if (lid === "layer-cctv-nodes") {
            const cam = cctvRef.current.find((c) => c.id === id);
            if (cam) {
              onSelectRef.current({ kind: "cctvCam", data: cam });
              return;
            }
            const node = INDIA_OBSERVATION_NODES.find((n) => n.id === id);
            if (node) {
              onSelectRef.current({
                kind: "observation",
                data: node,
                weather: findNearestWeather(node.coords),
              });
              return;
            }
          }
          if (lid === "layer-earthquakes-pulse") {
            const eq = quakesRef.current.find((q) => q.id === id);
            if (eq) {
              onSelectRef.current({ kind: "earthquake", data: eq });
              return;
            }
          }
          if (lid === "layer-incidents-ring") {
            const inc = incidentsRef.current.find((i) => i.id === id);
            if (inc) {
              onSelectRef.current({ kind: "incident", data: inc });
              return;
            }
          }
          if (lid === "layer-sat-nodes") {
            const noradId = Number(feat.properties?.noradId);
            const sat = satsRef.current.find((s) => s.noradId === noradId);
            if (sat) {
              onSelectRef.current({ kind: "satellite", data: sat });
              return;
            }
          }
          if (lid === "layer-news-pins") {
            const item = newsRef.current.find((n) => n.id === id);
            if (item) {
              onSelectRef.current({ kind: "news", data: item });
              return;
            }
          }
          if (lid === "layer-cables-line") {
            const cable = INDIA_CABLES.find((c) => c.id === id);
            if (cable) {
              onSelectRef.current({ kind: "cable", data: cable });
              return;
            }
          }
          if (lid === "layer-cables-cls") {
            const cls = CABLE_LANDING_STATIONS.find((c) => c.id === id);
            const cable = cls
              ? INDIA_CABLES.find((c) => c.landingCities.includes(cls.city))
              : undefined;
            if (cable) {
              onSelectRef.current({ kind: "cable", data: cable });
              return;
            }
          }
          if (lid.startsWith("layer-econ_corridors") || lid.startsWith("layer-sdk_")) {
            const corr = INDIA_CORRIDORS.find((c) => c.id === id);
            if (corr) {
              onSelectRef.current({ kind: "corridor", data: corr });
              return;
            }
          }
          if (lid === "layer-wind-nodes" || lid === "layer-heat-aqi-dot") {
            const wx = weatherRef.current.find((w) => w.id === id);
            if (wx) {
              onSelectRef.current({ kind: "weather", data: wx });
              return;
            }
          }
        }

        if (
          activeLayersRef.current.includes("state_gdp") &&
          map.getLayer("layer-state-gdp-fill")
        ) {
          const stateFeatures = map.queryRenderedFeatures(e.point, {
            layers: ["layer-state-gdp-fill"],
          });
          if (stateFeatures.length > 0) {
            const stNm = String(stateFeatures[0].properties?.st_nm ?? "");
            const stateObj =
              findStateByGeoName(stNm) ??
              INDIA_STATES_DATA.find((s) => s.id === stateFeatures[0].properties?.stateId);
            if (stateObj) {
              onSelectRef.current({
                kind: "state",
                data: stateObj,
                weather: findNearestWeather(stateObj.coords),
              });
            }
          }
        }
      });

      mapRef.current = map;
      setMapReady(true);
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    try {
      map.setProjection({ type: isGlobe ? "globe" : "mercator" });
    } catch {
      // Ignore projection toggle failure
    }
  }, [isGlobe, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer("layer-basemap-relief")) {
      map.setLayoutProperty(
        "layer-basemap-relief",
        "visibility",
        basemapTheme === "relief" ? "visible" : "none"
      );
    }
    if (map.getLayer("layer-basemap-satellite")) {
      map.setLayoutProperty(
        "layer-basemap-satellite",
        "visibility",
        basemapTheme === "satellite" ? "visible" : "none"
      );
    }
  }, [basemapTheme, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const wcSrc = map.getSource("world-cities-src") as maplibregl.GeoJSONSource | undefined;
    if (wcSrc) {
      wcSrc.setData({
        type: "FeatureCollection",
        features: worldCities.map((c) => ({
          type: "Feature",
          properties: { id: c.id, label: `${c.city} ${c.temperatureC}°C` },
          geometry: { type: "Point", coordinates: c.coords },
        })),
      });
    }
  }, [worldCities, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const setVis = (layerIds: string[], active: boolean) => {
      const val = active ? "visible" : "none";
      for (const id of layerIds) {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, "visibility", val);
        }
      }
    };

    const has = (id: LayerId) => activeLayers.includes(id);

    setVis(["layer-sat-imagery"], has("sat_imagery"));
    setVis(["layer-day-night-fill", "layer-day-night-line"], has("day_night"));
    setVis(["layer-state-gdp-fill"], has("state_gdp"));
    setVis(["layer-rain-glow"], has("rain_controls"));
    setVis(["layer-heat-aqi-halo", "layer-heat-aqi-dot"], has("heat_aqi"));
    setVis(["layer-monsoon-basins-line", "layer-monsoon-basins-dams"], has("monsoon_basins"));
    setVis(["layer-resources-minerals"], has("resources_minerals"));
    setVis(["layer-resources-agri"], has("agri_forestry"));
    setVis(["layer-cables-line", "layer-cables-cls"], has("cables"));
    setVis(["layer-econ_corridors-line", "layer-econ-freight"], has("econ_corridors"));
    setVis(["layer-energy-grid"], has("energy_grid"));
    setVis(["layer-maritime-ports", "layer-maritime-labels", "layer-maritime-vessels"], has("maritime"));
    setVis(["layer-sdk_sea-line"], has("sdk_sea"));
    setVis(["layer-sdk_air-line", "layer-sdk-air-planes"], has("sdk_air"));
    setVis(["layer-sdk_naval-line"], has("sdk_naval"));
    setVis(["layer-wind-nodes"], has("wind_controls"));
    setVis(["layer-cctv-nodes"], has("cctv"));
    setVis(["layer-earthquakes-pulse", "layer-earthquakes-core"], has("earthquakes"));
    setVis(["layer-incidents-ring", "layer-incidents-dot"], has("global_incidents"));
    setVis(["layer-sat-tracks", "layer-sat-nodes", "layer-sat-labels"], has("satellites"));
    setVis(["layer-news-pins"], has("live_news"));
    setVis(["layer-nuclear-nodes", "layer-nuclear-labels"], has("nuclear_facilities"));
    setVis(["layer-transport-lines", "layer-transport-nodes"], has("transport_network"));
    setVis(["layer-gdelt-events"], has("gdelt_events"));
    setVis(["layer-live-alerts-ring", "layer-live-alerts-dot"], has("live_alerts"));
  }, [activeLayers, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || cctvCameras.length === 0) return;
    const cctvSrc = map.getSource("cctv-src") as maplibregl.GeoJSONSource | undefined;
    if (cctvSrc) {
      cctvSrc.setData({
        type: "FeatureCollection",
        features: cctvCameras.map((c) => ({
          type: "Feature",
          properties: { id: c.id, name: c.name, city: c.city },
          geometry: { type: "Point", coordinates: c.coords },
        })),
      });
    }
  }, [cctvCameras, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const gdeltSrc = map.getSource("gdelt-src") as maplibregl.GeoJSONSource | undefined;
    if (gdeltSrc) {
      gdeltSrc.setData({
        type: "FeatureCollection",
        features: gdeltEvents.map((g) => ({
          type: "Feature",
          properties: { id: g.id, goldstein: g.goldstein },
          geometry: { type: "Point", coordinates: g.coords },
        })),
      });
    }
  }, [gdeltEvents, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const alertSrc = map.getSource("live-alerts-src") as maplibregl.GeoJSONSource | undefined;
    if (alertSrc) {
      alertSrc.setData({
        type: "FeatureCollection",
        features: liveAlerts.map((a) => ({
          type: "Feature",
          properties: { id: a.id, severity: a.severity },
          geometry: { type: "Point", coordinates: a.coords },
        })),
      });
    }
  }, [liveAlerts, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !map.getLayer("layer-state-gdp-fill")) return;
    map.setPaintProperty(
      "layer-state-gdp-fill",
      "fill-color",
      buildStateMetricColorExpression(stateMetric)
    );
  }, [stateMetric, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const rainSrc = map.getSource("rain-src") as maplibregl.GeoJSONSource | undefined;
    if (rainSrc) {
      rainSrc.setData({
        type: "FeatureCollection",
        features: weatherStations.map((st) => {
          const rainVal =
            forecastHourOffset > 0 && st.hourlyRain.length > forecastHourOffset
              ? st.hourlyRain[forecastHourOffset]
              : st.rainMm;
          return {
            type: "Feature",
            properties: {
              id: st.id,
              intensity: rainVal > 0 ? rainVal : st.precipProbPct / 50,
            },
            geometry: { type: "Point", coordinates: st.coords },
          };
        }),
      });
    }

    const heatSrc = map.getSource("heat-aqi-src") as maplibregl.GeoJSONSource | undefined;
    if (heatSrc) {
      heatSrc.setData({
        type: "FeatureCollection",
        features: weatherStations.map((st) => ({
          type: "Feature",
          properties: {
            id: st.id,
            temp: st.temperatureC,
            usAqi: st.usAqi,
          },
          geometry: { type: "Point", coordinates: st.coords },
        })),
      });
    }

    const windSrc = map.getSource("wind-nodes-src") as maplibregl.GeoJSONSource | undefined;
    if (windSrc) {
      windSrc.setData({
        type: "FeatureCollection",
        features: weatherStations.map((st) => ({
          type: "Feature",
          properties: { id: st.id, speed: st.windSpeedKmh },
          geometry: { type: "Point", coordinates: st.coords },
        })),
      });
    }
  }, [weatherStations, forecastHourOffset, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const eqSrc = map.getSource("earthquakes-src") as maplibregl.GeoJSONSource | undefined;
    if (eqSrc) {
      eqSrc.setData({
        type: "FeatureCollection",
        features: earthquakes.map((q) => ({
          type: "Feature",
          properties: { id: q.id, magnitude: q.magnitude, place: q.place },
          geometry: { type: "Point", coordinates: q.coords },
        })),
      });
    }
  }, [earthquakes, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const incSrc = map.getSource("incidents-src") as maplibregl.GeoJSONSource | undefined;
    if (incSrc) {
      incSrc.setData({
        type: "FeatureCollection",
        features: incidents.map((i) => ({
          type: "Feature",
          properties: { id: i.id, title: i.title },
          geometry: { type: "Point", coordinates: i.coords },
        })),
      });
    }
  }, [incidents, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const trackSrc = map.getSource("sat-tracks-src") as maplibregl.GeoJSONSource | undefined;
    const nodeSrc = map.getSource("sat-nodes-src") as maplibregl.GeoJSONSource | undefined;

    if (trackSrc) {
      const trackFeatures: GeoJSON.Feature[] = [];
      for (const sat of satellites) {
        for (const seg of sat.trackSegments) {
          trackFeatures.push({
            type: "Feature",
            properties: { noradId: sat.noradId, name: sat.name },
            geometry: { type: "LineString", coordinates: seg },
          });
        }
      }
      trackSrc.setData({ type: "FeatureCollection", features: trackFeatures });
    }

    if (nodeSrc) {
      nodeSrc.setData({
        type: "FeatureCollection",
        features: satellites.map((s) => ({
          type: "Feature",
          properties: { noradId: s.noradId, name: s.name, overIndia: s.overIndia },
          geometry: { type: "Point", coordinates: s.coords },
        })),
      });
    }
  }, [satellites, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const newsSrc = map.getSource("news-pins-src") as maplibregl.GeoJSONSource | undefined;
    if (newsSrc) {
      newsSrc.setData({
        type: "FeatureCollection",
        features: newsItems.map((n) => ({
          type: "Feature",
          properties: { id: n.id, category: n.category },
          geometry: { type: "Point", coordinates: n.coords },
        })),
      });
    }
  }, [newsItems, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const interval = setInterval(() => {
      const src = map.getSource("day-night-src") as maplibregl.GeoJSONSource | undefined;
      if (src) src.setData(buildSolarTerminatorGeoJSON(new Date()));
    }, 60000);
    return () => clearInterval(interval);
  }, [mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const airRoutes = INDIA_CORRIDORS.filter((c) => c.domain === "sdk_air");
    const freightRoutes = INDIA_CORRIDORS.filter((c) => c.domain === "econ_corridors");

    const timer = setInterval(() => {
      const tSec = Date.now() / 1000;

      if (activeLayersRef.current.includes("maritime")) {
        const vesselSrc = map.getSource("anim-vessels-src") as maplibregl.GeoJSONSource | undefined;
        if (vesselSrc) {
          const features: GeoJSON.Feature[] = [];
          SHIPPING_LANES.forEach((lane, laneIdx) => {
            for (let k = 0; k < 4; k++) {
              const progress = (tSec * 0.014 + k * 0.25 + laneIdx * 0.13) % 1;
              features.push({
                type: "Feature",
                properties: { id: `ship-${laneIdx}-${k}` },
                geometry: { type: "Point", coordinates: interpolateAlongPath(lane, progress) },
              });
            }
          });
          vesselSrc.setData({ type: "FeatureCollection", features });
        }
      }

      if (activeLayersRef.current.includes("sdk_air")) {
        const airSrc = map.getSource("anim-air-src") as maplibregl.GeoJSONSource | undefined;
        if (airSrc) {
          const features: GeoJSON.Feature[] = [];
          airRoutes.forEach((route, idx) => {
            for (let k = 0; k < 2; k++) {
              const progress = (tSec * 0.045 + k * 0.5 + idx * 0.2) % 1;
              features.push({
                type: "Feature",
                properties: { id: `air-${idx}-${k}` },
                geometry: {
                  type: "Point",
                  coordinates: interpolateAlongPath(route.coordinates, progress),
                },
              });
            }
          });
          airSrc.setData({ type: "FeatureCollection", features });
        }
      }

      if (activeLayersRef.current.includes("econ_corridors")) {
        const freightSrc = map.getSource("anim-freight-src") as maplibregl.GeoJSONSource | undefined;
        if (freightSrc) {
          const features: GeoJSON.Feature[] = [];
          freightRoutes.forEach((route, idx) => {
            for (let k = 0; k < 2; k++) {
              const progress = (tSec * 0.02 + k * 0.5 + idx * 0.17) % 1;
              features.push({
                type: "Feature",
                properties: { id: `rail-${idx}-${k}` },
                geometry: {
                  type: "Point",
                  coordinates: interpolateAlongPath(route.coordinates, progress),
                },
              });
            }
          });
          freightSrc.setData({ type: "FeatureCollection", features });
        }
      }
    }, 120);

    return () => clearInterval(timer);
  }, [mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.easeTo({ pitch: is3D ? 45 : 0, duration: 600 });
  }, [is3D, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !flyTarget) return;
    map.flyTo({
      center: flyTarget.coords,
      zoom: flyTarget.zoom,
      speed: 1.4,
      curve: 1.2,
      essential: true,
    });
  }, [flyTarget, mapReady]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      <div ref={containerRef} className="h-full w-full" />
      <WindOverlayCanvas
        map={mapRef.current}
        enabled={mapReady && activeLayers.includes("wind_controls") && windParticlesEnabled}
        stations={weatherStations}
        forecastHourOffset={forecastHourOffset}
        speedMultiplier={windSpeedMultiplier}
        particleDensity="normal"
      />
    </div>
  );
}
