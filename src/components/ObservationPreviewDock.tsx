"use client";

import { useState } from "react";
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Factory,
  Mountain,
  Radio,
  RefreshCw,
  Satellite,
  Tv,
  Waves,
  Wind,
  Zap,
} from "lucide-react";
import { INDIAN_SATELLITE_FEEDS } from "@/data/indian-sat-feeds";
import { INDIA_OBSERVATION_NODES } from "@/data/india-economics";
import {
  CctvCamera,
  IndiaLiveChannel,
  ObservationNode,
  SelectedEntity,
  WeatherStation,
} from "@/types/atlas";
import { IndiaLiveTvPlayer } from "./IndiaLiveTvPlayer";

interface ObservationPreviewDockProps {
  visible: boolean;
  sidebarOpen: boolean;
  drawerOpen: boolean;
  weatherStations: WeatherStation[];
  cctvCameras: CctvCamera[];
  liveTvChannels?: IndiaLiveChannel[];
  onRefreshCctv: () => void;
  onRefreshLiveTv?: () => void;
  onFlyTo: (coords: [number, number], zoom: number) => void;
  onSelectEntity: (entity: SelectedEntity) => void;
  onOpenSatGallery: (feedId?: string) => void;
}

function findNearestWx(
  coords: [number, number],
  stations: WeatherStation[]
): WeatherStation | undefined {
  let best: WeatherStation | undefined;
  let minD = Infinity;
  for (const s of stations) {
    const dx = s.coords[0] - coords[0];
    const dy = s.coords[1] - coords[1];
    const d = dx * dx + dy * dy;
    if (d < minD) {
      minD = d;
      best = s;
    }
  }
  return best;
}

function getSensorIcon(type: ObservationNode["sensorType"]) {
  switch (type) {
    case "HYDRO_GAUGE":
      return Waves;
    case "SOLAR_GRID":
      return Zap;
    case "HIMALAYA_GEO":
      return Mountain;
    case "URBAN_AIR":
      return Factory;
    default:
      return Wind;
  }
}

export function ObservationPreviewDock({
  visible,
  sidebarOpen,
  drawerOpen,
  weatherStations,
  cctvCameras,
  liveTvChannels = [],
  onRefreshCctv,
  onRefreshLiveTv,
  onFlyTo,
  onSelectEntity,
  onOpenSatGallery,
}: ObservationPreviewDockProps) {
  const [dockTab, setDockTab] = useState<"CCTV" | "YOUTUBE" | "SATELLITE" | "SENSORS">("CCTV");
  const [minimized, setMinimized] = useState(false);

  if (!visible) return null;

  const liveSnapshotCams = cctvCameras.filter((c) => Boolean(c.imageUrl));

  return (
    <section
      className={`pointer-events-auto fixed bottom-12 z-20 transition-all ${
        sidebarOpen ? "left-3 md:left-[296px]" : "left-3"
      } ${drawerOpen ? "right-3 lg:right-[404px]" : "right-3"}`}
    >
      <div className="hud-panel overflow-hidden rounded-xl">
        {/* Dock Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3 py-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                setDockTab("CCTV");
                setMinimized(false);
              }}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                dockTab === "CCTV"
                  ? "border border-teal-700/30 bg-teal-100/80 text-teal-950"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>City CCTV Live ({liveSnapshotCams.length})</span>
            </button>

            <button
              onClick={() => {
                setDockTab("YOUTUBE");
                setMinimized(false);
              }}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                dockTab === "YOUTUBE"
                  ? "border border-rose-700/30 bg-rose-100/85 text-rose-950"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Tv className="h-3.5 w-3.5" />
              <span>India Live TV ({liveTvChannels.length || 9})</span>
            </button>

            <button
              onClick={() => {
                setDockTab("SATELLITE");
                setMinimized(false);
              }}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                dockTab === "SATELLITE"
                  ? "border border-amber-700/30 bg-amber-100/80 text-amber-950"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Satellite className="h-3.5 w-3.5" />
              <span>Indian Satellites ({INDIAN_SATELLITE_FEEDS.length})</span>
            </button>

            <button
              onClick={() => {
                setDockTab("SENSORS");
                setMinimized(false);
              }}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                dockTab === "SENSORS"
                  ? "border border-sky-700/30 bg-sky-100/80 text-sky-950"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              <span>India Stations ({INDIA_OBSERVATION_NODES.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {dockTab === "CCTV" && (
              <button
                onClick={onRefreshCctv}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RefreshCw className="h-3 w-3" />
                Refresh Cams
              </button>
            )}
            {dockTab === "SATELLITE" && (
              <button
                onClick={() => onOpenSatGallery()}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-blue-900 hover:bg-blue-50"
              >
                View Full Gallery
              </button>
            )}
            <button
              onClick={() => setMinimized((v) => !v)}
              className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
              title={minimized ? "Show live previews" : "Minimize live previews"}
            >
              {minimized ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Dock Body */}
        {!minimized && (
          <div
            className={
              dockTab === "YOUTUBE"
                ? "max-h-[305px] overflow-y-auto bg-white p-2.5"
                : "flex gap-2.5 overflow-x-auto bg-white p-2.5"
            }
          >
            {dockTab === "YOUTUBE" && (
              <IndiaLiveTvPlayer
                channels={liveTvChannels}
                onRefresh={onRefreshLiveTv}
                compact
              />
            )}

            {dockTab === "CCTV" &&
              (liveSnapshotCams.length > 0 ? liveSnapshotCams : cctvCameras).map((cam) => {
                const wx = findNearestWx(cam.coords, weatherStations);
                return (
                  <button
                    key={cam.id}
                    onClick={() => {
                      onFlyTo(cam.coords, 10.5);
                      onSelectEntity({ kind: "cctvCam", data: cam, weather: wx });
                    }}
                    className="group relative w-44 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white text-left shadow-sm transition hover:border-teal-700/60 hover:shadow"
                  >
                    <div className="relative h-24 w-full overflow-hidden bg-slate-900">
                      {cam.imageUrl ? (
                        <img
                          src={cam.imageUrl}
                          alt={cam.name}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="paper-grid-bg flex h-full w-full items-center justify-center bg-slate-100 text-[10px] font-semibold text-slate-500">
                          Smart City Telemetry
                        </div>
                      )}
                      <span className="absolute left-1.5 top-1.5 rounded bg-white/95 px-1.5 py-0.5 text-[8px] font-bold text-slate-900 shadow-sm">
                        {cam.source}
                      </span>
                    </div>
                    <div className="p-2">
                      <div className="truncate text-[11px] font-bold text-slate-900">
                        {cam.name}
                      </div>
                      <div className="truncate text-[10px] text-slate-500">
                        {cam.city}, {cam.country}
                      </div>
                    </div>
                  </button>
                );
              })}

            {dockTab === "SATELLITE" &&
              INDIAN_SATELLITE_FEEDS.map((feed) => (
                <button
                  key={feed.id}
                  onClick={() => onOpenSatGallery(feed.id)}
                  className="group relative w-44 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white text-left shadow-sm transition hover:border-blue-800/50 hover:shadow"
                >
                  <div className="relative h-24 w-full overflow-hidden bg-slate-900">
                    <img
                      src={feed.imageUrl}
                      alt={feed.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-slate-900 shadow-sm">
                      {feed.agency}
                    </span>
                  </div>
                  <div className="p-2">
                    <div className="truncate text-[11px] font-bold text-slate-900">
                      {feed.title}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {feed.band}
                    </div>
                  </div>
                </button>
              ))}

            {dockTab === "SENSORS" &&
              INDIA_OBSERVATION_NODES.map((node) => {
                const wx = findNearestWx(node.coords, weatherStations);
                const Icon = getSensorIcon(node.sensorType);
                const sparkHeights = wx?.hourlyWind?.slice(0, 8) ?? [
                  10, 12, 11, 14, 15, 13, 12, 11,
                ];
                const maxH = Math.max(...sparkHeights, 20);

                return (
                  <button
                    key={node.id}
                    onClick={() => {
                      onFlyTo(node.coords, 8.2);
                      onSelectEntity({ kind: "observation", data: node, weather: wx });
                    }}
                    className="group relative w-44 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-2 text-left shadow-sm transition hover:border-sky-700/50 hover:shadow"
                  >
                    <div className="paper-grid-bg relative mb-1.5 h-14 overflow-hidden rounded border border-slate-200 bg-slate-50 p-1.5">
                      <div className="flex items-center justify-between">
                        <span className="rounded bg-blue-100 px-1 py-0.5 text-[8px] font-bold text-blue-900">
                          {node.code}
                        </span>
                        <span className="text-[8px] font-semibold text-emerald-700">
                          Live
                        </span>
                      </div>
                      <div className="mt-1.5 flex h-6 items-end gap-1">
                        {sparkHeights.map((v, bi) => (
                          <div
                            key={`${node.id}-b-${bi}`}
                            className="flex-1 rounded-t bg-sky-700/65 group-hover:bg-amber-600"
                            style={{
                              height: `${Math.max(18, Math.round((v / maxH) * 100))}%`,
                            }}
                          />
                        ))}
                      </div>
                      <Icon className="absolute bottom-1 right-1 h-3.5 w-3.5 text-slate-400" />
                    </div>

                    <div className="truncate text-[11px] font-bold text-slate-900">
                      {node.city}, {node.state}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {node.focusMetric}
                    </div>
                    {wx && (
                      <div className="mt-1 flex items-center justify-between border-t border-slate-100 pt-1 text-[10px] font-semibold text-slate-700">
                        <span>{wx.temperatureC}°C</span>
                        <span>{wx.windSpeedKmh} km/h</span>
                        <span
                          className={
                            wx.usAqi > 150 ? "text-red-700" : "text-emerald-800"
                          }
                        >
                          AQI {wx.usAqi}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
          </div>
        )}
      </div>
    </section>
  );
}
