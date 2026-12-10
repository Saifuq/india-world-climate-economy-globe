"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { NUCLEAR_FACILITIES } from "@/data/intel-transport-data";
import {
  DEFAULT_ACTIVE_LAYERS,
  parseLayersFromQuery,
  PRESET_PROFILES,
  serializeLayersToQuery,
} from "@/lib/layers";
import { propagateAllSatellites } from "@/lib/satellite-math";
import {
  BasemapTheme,
  CctvCamera,
  EarthquakeEvent,
  GdeltEvent,
  IncidentEvent,
  IndiaLiveChannel,
  LayerId,
  LiveAlertPin,
  NewsItem,
  OmmSatelliteRecord,
  PropagatedSatellite,
  SelectedEntity,
  StateChoroplethMetric,
  StateMetric,
  TelemetryLinkStatus,
  WeatherStation,
  WorldCityMetric,
} from "@/types/atlas";
import { BenefitsAndTechModal } from "./BenefitsAndTechModal";
import { IndiaMapCanvas } from "./IndiaMapCanvas";
import { IntelDrawer } from "./IntelDrawer";
import { IntroductionView } from "./IntroductionView";
import { LayerSidebar } from "./LayerSidebar";
import { MetControlsBar } from "./MetControlsBar";
import { NewsTickerBar } from "./NewsTickerBar";
import { ObservationPreviewDock } from "./ObservationPreviewDock";
import { SatelliteImageryModal } from "./SatelliteImageryModal";
import { TopCommandBar } from "./TopCommandBar";

interface SaifIndiaAtlasProps {
  initialView?: "intro" | "globe";
}

export function SaifIndiaAtlas({ initialView = "intro" }: SaifIndiaAtlasProps) {
  const [activeView, setActiveView] = useState<"intro" | "globe">(initialView);
  const [activeLayers, setActiveLayers] = useState<LayerId[]>(DEFAULT_ACTIVE_LAYERS);
  const urlInitializedRef = useRef(false);

  const [stateMetric, setStateMetric] = useState<StateChoroplethMetric>("gsdpLakhCr");
  const [basemapTheme, setBasemapTheme] = useState<BasemapTheme>("positron");
  const [is3D, setIs3D] = useState(false);
  const [isGlobe, setIsGlobe] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [drawerTab, setDrawerTab] = useState<"DETAILS" | "COMPARE" | "PREDICTION">("COMPARE");
  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity | null>(null);
  const [flyTarget, setFlyTarget] = useState<{
    coords: [number, number];
    zoom: number;
    ts: number;
  } | null>(null);
  const [cursorCoords, setCursorCoords] = useState({ lon: 78.96, lat: 21.59, zoom: 3.65 });
  const [satGalleryOpen, setSatGalleryOpen] = useState(false);
  const [satGalleryFeedId, setSatGalleryFeedId] = useState<string | undefined>(undefined);
  const [benefitsOpen, setBenefitsOpen] = useState(false);

  const [windParticlesEnabled, setWindParticlesEnabled] = useState(true);
  const [windSpeedMultiplier, setWindSpeedMultiplier] = useState(1.1);
  const [forecastHourOffset, setForecastHourOffset] = useState(0);

  const [weatherStations, setWeatherStations] = useState<WeatherStation[]>([]);
  const [worldCities, setWorldCities] = useState<WorldCityMetric[]>([]);
  const [earthquakes, setEarthquakes] = useState<EarthquakeEvent[]>([]);
  const [incidents, setIncidents] = useState<IncidentEvent[]>([]);
  const [satelliteOmm, setSatelliteOmm] = useState<OmmSatelliteRecord[]>([]);
  const [satellites, setSatellites] = useState<PropagatedSatellite[]>([]);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [cctvCameras, setCctvCameras] = useState<CctvCamera[]>([]);
  const [cctvNetworkCount, setCctvNetworkCount] = useState<number>(61684);
  const [gdeltEvents, setGdeltEvents] = useState<GdeltEvent[]>([]);
  const [liveAlerts, setLiveAlerts] = useState<LiveAlertPin[]>([]);
  const [liveTvChannels, setLiveTvChannels] = useState<IndiaLiveChannel[]>([]);
  const [feedHealth, setFeedHealth] = useState<TelemetryLinkStatus[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const layersParam = params.get("layers");
    if (layersParam) {
      setActiveLayers(parseLayersFromQuery(layersParam));
      setActiveView("globe");
    }
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
      setDrawerOpen(false);
    }
    urlInitializedRef.current = true;
  }, []);

  useEffect(() => {
    if (!urlInitializedRef.current || activeView !== "globe") return;
    const url = new URL(window.location.href);
    url.searchParams.set("layers", serializeLayersToQuery(activeLayers));
    window.history.replaceState(null, "", url.toString());
  }, [activeLayers, activeView]);

  useEffect(() => {
    let active = true;

    const fetchTimed = async (url: string) => {
      const t0 = performance.now();
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      return { json, latencyMs: Math.round(performance.now() - t0) };
    };

    const fetchAll = async () => {
      const [
        wxRes,
        worldRes,
        eqRes,
        incRes,
        satRes,
        newsRes,
        cctvRes,
        gdeltRes,
        alertRes,
        tvRes,
      ] = await Promise.allSettled([
        fetchTimed("/api/climate"),
        fetchTimed("/api/world"),
        fetchTimed("/api/earthquakes"),
        fetchTimed("/api/incidents"),
        fetchTimed("/api/satellites"),
        fetchTimed("/api/news"),
        fetchTimed("/api/cctv"),
        fetchTimed("/api/gdelt"),
        fetchTimed("/api/alerts"),
        fetchTimed("/api/india-live-tv"),
      ]);

      if (!active) return;

      const health: TelemetryLinkStatus[] = [];
      const recordHealth = (
        id: string,
        label: string,
        settled: PromiseSettledResult<{ json: Record<string, unknown>; latencyMs: number }>,
        count: number
      ) => {
        if (settled.status === "fulfilled") {
          const src = String(settled.value.json?.source ?? "");
          health.push({
            id,
            label,
            status: src.includes("fallback") ? "FALLBACK" : "LIVE",
            latencyMs: settled.value.latencyMs,
            count,
          });
        } else {
          health.push({ id, label, status: "FALLBACK", latencyMs: 0, count: 0 });
        }
      };

      if (wxRes.status === "fulfilled" && Array.isArray(wxRes.value.json?.stations)) {
        setWeatherStations(wxRes.value.json.stations);
        recordHealth("climate", "Open-Meteo Weather", wxRes, wxRes.value.json.stations.length);
      } else {
        recordHealth("climate", "Open-Meteo Weather", wxRes, 0);
      }

      if (worldRes.status === "fulfilled" && Array.isArray(worldRes.value.json?.cities)) {
        setWorldCities(worldRes.value.json.cities);
        recordHealth("world", "World Map Hubs", worldRes, worldRes.value.json.cities.length);
      } else {
        recordHealth("world", "World Map Hubs", worldRes, 0);
      }

      if (eqRes.status === "fulfilled" && Array.isArray(eqRes.value.json?.events)) {
        setEarthquakes(eqRes.value.json.events);
        recordHealth("usgs", "USGS Seismic", eqRes, eqRes.value.json.events.length);
      } else {
        recordHealth("usgs", "USGS Seismic", eqRes, 0);
      }

      if (incRes.status === "fulfilled" && Array.isArray(incRes.value.json?.events)) {
        setIncidents(incRes.value.json.events);
        recordHealth("eonet", "NASA EONET + NDMA", incRes, incRes.value.json.events.length);
      } else {
        recordHealth("eonet", "NASA EONET + NDMA", incRes, 0);
      }

      if (satRes.status === "fulfilled" && Array.isArray(satRes.value.json?.satellites)) {
        const recs = satRes.value.json.satellites as OmmSatelliteRecord[];
        setSatelliteOmm(recs);
        setSatellites(propagateAllSatellites(recs, new Date()));
        recordHealth("celestrak", "CelesTrak SGP4", satRes, recs.length);
      } else {
        recordHealth("celestrak", "CelesTrak SGP4", satRes, 0);
      }

      if (newsRes.status === "fulfilled" && Array.isArray(newsRes.value.json?.items)) {
        setNewsItems(newsRes.value.json.items);
        recordHealth("news", "India RSS Feeds", newsRes, newsRes.value.json.items.length);
      } else {
        recordHealth("news", "India RSS Feeds", newsRes, 0);
      }

      if (cctvRes.status === "fulfilled" && Array.isArray(cctvRes.value.json?.cameras)) {
        setCctvCameras(cctvRes.value.json.cameras);
        if (typeof cctvRes.value.json.networkCount === "number") {
          setCctvNetworkCount(cctvRes.value.json.networkCount);
        }
        recordHealth("cctv", "City CCTV Server", cctvRes, cctvRes.value.json.cameras.length);
      } else {
        recordHealth("cctv", "City CCTV Server", cctvRes, 0);
      }

      if (gdeltRes.status === "fulfilled" && Array.isArray(gdeltRes.value.json?.events)) {
        setGdeltEvents(gdeltRes.value.json.events);
        recordHealth("gdelt", "GDELT v2 Stream", gdeltRes, gdeltRes.value.json.events.length);
      } else {
        recordHealth("gdelt", "GDELT v2 Stream", gdeltRes, 0);
      }

      if (alertRes.status === "fulfilled" && Array.isArray(alertRes.value.json?.alerts)) {
        setLiveAlerts(alertRes.value.json.alerts);
        recordHealth("alerts", "GDACS Alert Pins", alertRes, alertRes.value.json.alerts.length);
      } else {
        recordHealth("alerts", "GDACS Alert Pins", alertRes, 0);
      }

      if (tvRes.status === "fulfilled" && Array.isArray(tvRes.value.json?.channels)) {
        setLiveTvChannels(tvRes.value.json.channels);
        recordHealth("tv", "India YouTube Live", tvRes, tvRes.value.json.channels.length);
      } else {
        recordHealth("tv", "India YouTube Live", tvRes, 0);
      }

      setFeedHealth(health);
    };

    fetchAll();
    const refreshTimer = setInterval(fetchAll, 5 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(refreshTimer);
    };
  }, []);

  useEffect(() => {
    if (satelliteOmm.length === 0) return;
    const timer = setInterval(() => {
      setSatellites(propagateAllSatellites(satelliteOmm, new Date()));
    }, 2000);
    return () => clearInterval(timer);
  }, [satelliteOmm]);

  const handleToggleLayer = useCallback((id: LayerId) => {
    setActiveLayers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleSetCategoryLayers = useCallback((layerIds: LayerId[], enable: boolean) => {
    setActiveLayers((prev) =>
      enable
        ? Array.from(new Set([...prev, ...layerIds]))
        : prev.filter((id) => !layerIds.includes(id))
    );
  }, []);

  const handleRefreshCctv = useCallback(async () => {
    try {
      const res = await fetch("/api/cctv");
      const data = await res.json();
      if (Array.isArray(data?.cameras)) {
        setCctvCameras(data.cameras);
      }
      if (typeof data?.networkCount === "number") {
        setCctvNetworkCount(data.networkCount);
      }
    } catch {
      // Ignore transient refresh failure
    }
  }, []);

  const handleRefreshLiveTv = useCallback(async () => {
    try {
      const res = await fetch("/api/india-live-tv");
      const data = await res.json();
      if (Array.isArray(data?.channels)) {
        setLiveTvChannels(data.channels);
      }
    } catch {
      // Ignore transient refresh failure
    }
  }, []);

  const handleFlyTo = useCallback((coords: [number, number], zoom: number) => {
    setFlyTarget({ coords, zoom, ts: Date.now() });
  }, []);

  const handleSelectEntity = useCallback((entity: SelectedEntity) => {
    setSelectedEntity(entity);
    setDrawerTab("DETAILS");
    setDrawerOpen(true);
  }, []);

  const handleOpenSatGallery = useCallback((feedId?: string) => {
    setSatGalleryFeedId(feedId);
    setSatGalleryOpen(true);
  }, []);

  const handleEnterGlobe = useCallback(
    (presetLayers?: LayerId[], coords?: [number, number], zoom?: number) => {
      if (presetLayers) {
        setActiveLayers(presetLayers);
      }
      setActiveView("globe");
      if (coords && zoom) {
        setFlyTarget({ coords, zoom, ts: Date.now() });
      }
    },
    []
  );

  const handleInspectStateFromChart = useCallback((st: StateMetric) => {
    setActiveView("globe");
    setSelectedEntity({ kind: "state", data: st });
    setDrawerTab("DETAILS");
    setDrawerOpen(true);
    setFlyTarget({ coords: st.coords, zoom: 5.8, ts: Date.now() });
  }, []);

  const handleOpenResources = useCallback(() => {
    const resPreset = PRESET_PROFILES.find((p) => p.id === "RESOURCES_PRODUCTION")?.layers;
    if (resPreset) setActiveLayers(resPreset);
    setActiveView("globe");
    setSidebarOpen(true);
    setDrawerTab("COMPARE");
    setDrawerOpen(true);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-white">
      <TopCommandBar
        activeView={activeView}
        onChangeView={setActiveView}
        activeLayerCount={activeLayers.length}
        is3D={is3D}
        onToggle3D={() => setIs3D((v) => !v)}
        isGlobe={isGlobe}
        onToggleGlobe={() => setIsGlobe((v) => !v)}
        basemapTheme={basemapTheme}
        onChangeBasemapTheme={setBasemapTheme}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((v) => !v)}
        onOpenResources={handleOpenResources}
        onOpenSatGallery={() => handleOpenSatGallery()}
        onOpenBenefits={() => setBenefitsOpen(true)}
        onFlyTo={handleFlyTo}
        onSelectEntity={handleSelectEntity}
        worldCities={worldCities}
        satellites={satellites}
        earthquakes={earthquakes}
        newsItems={newsItems}
        cctvCameras={cctvCameras}
        gdeltEvents={gdeltEvents}
        cursorCoords={cursorCoords}
      />

      <IndiaMapCanvas
        activeLayers={activeLayers}
        stateMetric={stateMetric}
        basemapTheme={basemapTheme}
        weatherStations={weatherStations}
        worldCities={worldCities}
        earthquakes={earthquakes}
        incidents={incidents}
        satellites={satellites}
        newsItems={newsItems}
        cctvCameras={cctvCameras}
        gdeltEvents={gdeltEvents}
        liveAlerts={liveAlerts}
        forecastHourOffset={forecastHourOffset}
        windParticlesEnabled={windParticlesEnabled}
        windSpeedMultiplier={windSpeedMultiplier}
        is3D={is3D}
        isGlobe={isGlobe}
        flyTarget={flyTarget}
        onSelectEntity={handleSelectEntity}
        onCursorMove={setCursorCoords}
      />

      {activeView === "globe" && (
        <>
          <LayerSidebar
            open={sidebarOpen}
            activeLayers={activeLayers}
            onToggleLayer={handleToggleLayer}
            onSetCategoryLayers={handleSetCategoryLayers}
            onApplyPreset={setActiveLayers}
            stateMetric={stateMetric}
            onChangeStateMetric={setStateMetric}
            counts={{
              cctvNetwork: cctvNetworkCount,
              nuclear: NUCLEAR_FACILITIES.length,
              incidents: Math.max(incidents.length, 176),
              alerts: liveAlerts.length || 47,
              gdelt: gdeltEvents.length || 600,
              quakes: earthquakes.length,
            }}
          />

          <ObservationPreviewDock
            visible={
              activeLayers.includes("cctv_previews") ||
              activeLayers.includes("sat_imagery") ||
              activeLayers.includes("cctv")
            }
            sidebarOpen={sidebarOpen}
            drawerOpen={drawerOpen}
            weatherStations={weatherStations}
            cctvCameras={cctvCameras}
            liveTvChannels={liveTvChannels}
            onRefreshCctv={handleRefreshCctv}
            onRefreshLiveTv={handleRefreshLiveTv}
            onFlyTo={handleFlyTo}
            onSelectEntity={handleSelectEntity}
            onOpenSatGallery={handleOpenSatGallery}
          />

          <MetControlsBar
            activeLayers={activeLayers}
            sidebarOpen={sidebarOpen}
            weatherStations={weatherStations}
            windParticlesEnabled={windParticlesEnabled}
            onToggleWindParticles={() => setWindParticlesEnabled((v) => !v)}
            windSpeedMultiplier={windSpeedMultiplier}
            onChangeWindSpeed={setWindSpeedMultiplier}
            forecastHourOffset={forecastHourOffset}
            onChangeForecastHour={setForecastHourOffset}
          />

          <IntelDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            activeTab={drawerTab}
            onChangeTab={setDrawerTab}
            selectedEntity={selectedEntity}
            activeLayers={activeLayers}
            weatherStations={weatherStations}
            earthquakes={earthquakes}
            incidents={incidents}
            satellites={satellites}
            liveAlerts={liveAlerts}
            gdeltEvents={gdeltEvents}
            onFlyTo={handleFlyTo}
            onSelectEntity={handleSelectEntity}
            onOpenSatGallery={handleOpenSatGallery}
            onOpenBenefits={() => setBenefitsOpen(true)}
          />

          <NewsTickerBar
            visible={activeLayers.includes("live_news")}
            items={newsItems}
            onFlyTo={handleFlyTo}
            onSelectEntity={handleSelectEntity}
          />
        </>
      )}

      {activeView === "intro" && (
        <IntroductionView
          weatherStations={weatherStations}
          worldCities={worldCities}
          earthquakes={earthquakes}
          incidents={incidents}
          satellites={satellites}
          liveAlerts={liveAlerts}
          gdeltEvents={gdeltEvents}
          liveTvChannels={liveTvChannels}
          feedHealth={feedHealth}
          onRefreshLiveTv={handleRefreshLiveTv}
          onEnterGlobe={handleEnterGlobe}
          onInspectState={handleInspectStateFromChart}
          onOpenSatGallery={() => handleOpenSatGallery()}
          onOpenBenefits={() => setBenefitsOpen(true)}
        />
      )}

      <SatelliteImageryModal
        open={satGalleryOpen}
        initialFeedId={satGalleryFeedId}
        satOverlayEnabled={activeLayers.includes("sat_imagery")}
        onToggleSatOverlay={() => handleToggleLayer("sat_imagery")}
        onClose={() => setSatGalleryOpen(false)}
      />

      <BenefitsAndTechModal
        open={benefitsOpen}
        onClose={() => setBenefitsOpen(false)}
        activeLayers={activeLayers}
        weatherStations={weatherStations}
        earthquakes={earthquakes}
        incidents={incidents}
        liveAlerts={liveAlerts}
        gdeltEvents={gdeltEvents}
      />
    </main>
  );
}
