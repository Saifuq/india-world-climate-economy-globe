"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, Newspaper } from "lucide-react";
import { NewsItem, SelectedEntity } from "@/types/atlas";

interface NewsTickerBarProps {
  visible: boolean;
  items: NewsItem[];
  onFlyTo: (coords: [number, number], zoom: number) => void;
  onSelectEntity: (entity: SelectedEntity) => void;
}

const CAT_BADGE: Record<NewsItem["category"], string> = {
  ECONOMY: "bg-amber-100 text-amber-900 border-amber-300",
  CLIMATE: "bg-sky-100 text-sky-900 border-sky-300",
  INFRASTRUCTURE: "bg-indigo-100 text-indigo-900 border-indigo-300",
  ENERGY: "bg-emerald-100 text-emerald-900 border-emerald-300",
};

export function NewsTickerBar({
  visible,
  items,
  onFlyTo,
  onSelectEntity,
}: NewsTickerBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [filterCat, setFilterCat] = useState<"ALL" | NewsItem["category"]>("ALL");

  if (!visible || items.length === 0) return null;

  const filtered =
    filterCat === "ALL" ? items : items.filter((i) => i.category === filterCat);

  const tickerItems = [...items.slice(0, 12), ...items.slice(0, 12)];

  return (
    <div className="pointer-events-auto fixed inset-x-3 bottom-2 z-30">
      {expanded && (
        <div className="hud-panel-strong mb-2 max-h-72 overflow-hidden rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
            <div className="flex items-center gap-2">
              <Newspaper className="h-3.5 w-3.5 text-amber-800" />
              <span className="text-xs font-bold text-slate-900">
                India Economy, Climate &amp; Infrastructure News ({filtered.length})
              </span>
            </div>
            <div className="flex items-center gap-1">
              {(["ALL", "ECONOMY", "CLIMATE", "INFRASTRUCTURE", "ENERGY"] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => setFilterCat(cat)}
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold transition ${
                      filterCat === cat
                        ? "border border-blue-800/40 bg-blue-100 text-blue-950"
                        : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200"
                    }`}
                  >
                    {cat === "ALL" ? "All" : cat.charAt(0) + cat.slice(1).toLowerCase()}
                  </button>
                )
              )}
            </div>
          </div>
          <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto bg-white p-2.5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  onFlyTo(item.coords, 6.8);
                  onSelectEntity({ kind: "news", data: item });
                }}
                className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 transition hover:border-blue-800/50 hover:bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${CAT_BADGE[item.category]}`}
                  >
                    {item.category}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {item.locationName}
                  </span>
                </div>
                <div className="mt-1.5 line-clamp-2 text-xs font-bold text-slate-900">
                  {item.title}
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                  <span>{item.source}</span>
                  {item.link !== "#" && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-0.5 font-semibold text-blue-800 hover:underline"
                    >
                      Source <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Compact Live Ticker Bar */}
      <div className="hud-panel flex h-9 items-center overflow-hidden rounded-lg">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex h-full shrink-0 items-center gap-1.5 border-r border-slate-200 bg-amber-50 px-3 text-xs font-bold text-amber-950 hover:bg-amber-100"
        >
          <Newspaper className="h-3.5 w-3.5 text-amber-800" />
          <span>India News</span>
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </button>

        <div className="relative flex-1 overflow-hidden">
          <div className="animate-ticker items-center gap-6 px-4">
            {tickerItems.map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                onClick={() => {
                  onFlyTo(item.coords, 6.8);
                  onSelectEntity({ kind: "news", data: item });
                }}
                className="flex items-center gap-2 whitespace-nowrap text-xs text-slate-800 hover:text-blue-900"
              >
                <span
                  className={`rounded border px-1.5 py-0.5 text-[9px] font-bold ${CAT_BADGE[item.category]}`}
                >
                  {item.category}
                </span>
                <span className="text-[10px] font-semibold text-slate-500">
                  [{item.locationName}]
                </span>
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
