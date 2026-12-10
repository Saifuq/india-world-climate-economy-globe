"use client";

import { useEffect, useState } from "react";
import {
  Download,
  ExternalLink,
  Layers,
  RefreshCw,
  Satellite,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { INDIAN_SATELLITE_FEEDS } from "@/data/indian-sat-feeds";

interface SatelliteImageryModalProps {
  open: boolean;
  initialFeedId?: string;
  satOverlayEnabled: boolean;
  onToggleSatOverlay: () => void;
  onClose: () => void;
}

export function SatelliteImageryModal({
  open,
  initialFeedId,
  satOverlayEnabled,
  onToggleSatOverlay,
  onClose,
}: SatelliteImageryModalProps) {
  const [selectedId, setSelectedId] = useState(
    initialFeedId ?? INDIAN_SATELLITE_FEEDS[0].id
  );
  const [zoom, setZoom] = useState(1);
  const [cacheBust, setCacheBust] = useState(0);

  useEffect(() => {
    if (initialFeedId) {
      setSelectedId(initialFeedId);
      setZoom(1);
    }
  }, [initialFeedId]);

  if (!open) return null;

  const activeFeed =
    INDIAN_SATELLITE_FEEDS.find((f) => f.id === selectedId) ??
    INDIAN_SATELLITE_FEEDS[0];

  const imgSrc =
    cacheBust > 0
      ? `${activeFeed.imageUrl}&t=${cacheBust}`
      : activeFeed.imageUrl;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white text-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200 bg-blue-50">
              <Satellite className="h-4 w-4 text-blue-800" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Indian Satellite Imagery — IMD INSAT-3D, INSAT-3DR &amp; EOSDIS Optical
              </h2>
              <p className="text-xs text-slate-600">
                High-resolution infrared, visible, water vapor, and true-color imagery over India
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleSatOverlay}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                satOverlayEnabled
                  ? "border-blue-800/40 bg-blue-100 text-blue-950"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{satOverlayEnabled ? "Map Overlay: On" : "Show on Map"}</span>
            </button>

            <button
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
              title="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))))}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
              title="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCacheBust(Date.now())}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
              title="Refresh Image"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <a
              href={activeFeed.imageUrl}
              download={`${activeFeed.id}.jpg`}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
              title="Download Image"
            >
              <Download className="h-4 w-4" />
            </a>
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
              aria-label="Close satellite viewer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          <div className="w-72 shrink-0 space-y-2 overflow-y-auto border-r border-slate-200 bg-slate-50/70 p-2.5">
            {INDIAN_SATELLITE_FEEDS.map((feed) => {
              const active = feed.id === activeFeed.id;
              return (
                <button
                  key={feed.id}
                  onClick={() => {
                    setSelectedId(feed.id);
                    setZoom(1);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                    active
                      ? "border-blue-800/50 bg-blue-50 text-slate-900 shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <img
                    src={feed.imageUrl}
                    alt={feed.title}
                    className="h-14 w-16 shrink-0 rounded-md border border-slate-300 bg-slate-900 object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">{feed.title}</div>
                    <div className="mt-0.5 text-[10px] font-semibold text-amber-800">
                      {feed.agency}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">{feed.band}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-1 flex-col overflow-hidden bg-slate-950">
            <div className="flex flex-1 items-center justify-center overflow-auto p-4">
              <img
                src={imgSrc}
                alt={activeFeed.title}
                style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
                className="max-h-full max-w-full rounded-xl border border-slate-700 object-contain shadow-2xl transition-transform duration-200"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                    {activeFeed.satellite}
                  </span>
                  <span className="rounded bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-900">
                    {activeFeed.band}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-700">{activeFeed.description}</p>
              </div>
              <a
                href={activeFeed.sourcePage}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs font-semibold text-blue-800 hover:underline"
              >
                Official Source <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
