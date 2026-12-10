"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Radio, RefreshCw, Tv } from "lucide-react";
import { IndiaLiveChannel } from "@/types/atlas";

interface IndiaLiveTvPlayerProps {
  channels: IndiaLiveChannel[];
  onRefresh?: () => void;
  compact?: boolean;
}

export function IndiaLiveTvPlayer({
  channels,
  onRefresh,
  compact = false,
}: IndiaLiveTvPlayerProps) {
  const [selectedId, setSelectedId] = useState<string>("dd-india");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  const filteredChannels = useMemo(() => {
    if (categoryFilter === "ALL") return channels;
    return channels.filter((c) => c.category === categoryFilter);
  }, [channels, categoryFilter]);

  const activeChannel = useMemo(() => {
    return (
      channels.find((c) => c.id === selectedId) ??
      filteredChannels[0] ??
      channels[0]
    );
  }, [channels, filteredChannels, selectedId]);

  const categories = useMemo(
    () => [
      "ALL",
      "National News",
      "Economy & Markets",
      "Parliament & Policy",
      "Global & Defense",
      "Space & Science",
    ],
    []
  );

  if (!activeChannel) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500">
        Loading Indian live YouTube broadcasts...
      </div>
    );
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Broadcast Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-600" />
            INDIA LIVE TV
          </span>
          <span className="text-xs font-bold text-slate-900">
            {activeChannel.name}
          </span>
          <span className="hidden text-[11px] text-slate-500 sm:inline">
            · {activeChannel.category} ({activeChannel.language})
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh Streams
            </button>
          )}
          <a
            href={activeChannel.watchUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-900 transition hover:border-blue-400 hover:bg-blue-50"
          >
            YouTube <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Category Filter Strip */}
      {!compact && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-white px-3.5 py-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                categoryFilter === cat
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              }`}
            >
              {cat === "ALL" ? `All India (${channels.length})` : cat}
            </button>
          ))}
        </div>
      )}

      <div
        className={`grid grid-cols-1 ${
          compact ? "lg:grid-cols-12" : "lg:grid-cols-12"
        }`}
      >
        {/* Embedded YouTube Player */}
        <div className="bg-slate-950 lg:col-span-8">
          <div className="relative aspect-video w-full">
            <iframe
              key={activeChannel.videoId}
              src={`https://www.youtube-nocookie.com/embed/${activeChannel.videoId}?rel=0&modestbranding=1`}
              title={`${activeChannel.name} — YouTube Live`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-3 py-1.5 text-[11px] text-slate-300">
            <span className="truncate font-medium">
              {activeChannel.streamTitle}
            </span>
            <span className="shrink-0 font-mono-tech text-[10px] text-emerald-400">
              {activeChannel.handle}
            </span>
          </div>
        </div>

        {/* Channel Roster */}
        <div
          className={`flex flex-col divide-y divide-slate-100 overflow-y-auto border-t border-slate-200 bg-slate-50/50 lg:col-span-4 lg:border-l lg:border-t-0 ${
            compact ? "max-h-56" : "max-h-[340px]"
          }`}
        >
          {filteredChannels.map((ch) => {
            const active = ch.id === activeChannel.id;
            return (
              <button
                key={ch.id}
                onClick={() => setSelectedId(ch.id)}
                className={`flex items-start gap-2.5 px-3 py-2.5 text-left transition ${
                  active
                    ? "bg-blue-50/90 ring-1 ring-inset ring-blue-200"
                    : "hover:bg-white"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                    active
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {active ? <Radio className="h-3 w-3 text-rose-400" /> : <Tv className="h-3 w-3" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-bold text-slate-900">
                      {ch.name}
                    </span>
                    <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">
                      LIVE
                    </span>
                  </div>
                  <div className="truncate text-[10px] text-slate-500">
                    {ch.category} · {ch.language}
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-600">
                    {ch.streamTitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
