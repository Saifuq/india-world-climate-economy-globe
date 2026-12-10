"use client";

import { useState } from "react";
import {
  Camera,
  ChevronDown,
  ChevronRight,
  CloudRain,
  Compass,
  Gem,
  Landmark,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { LAYER_DEFINITIONS, PRESET_PROFILES } from "@/lib/layers";
import { LayerCategory, LayerId, StateChoroplethMetric } from "@/types/atlas";

interface LayerSidebarProps {
  open: boolean;
  activeLayers: LayerId[];
  onToggleLayer: (id: LayerId) => void;
  onSetCategoryLayers: (layerIds: LayerId[], enable: boolean) => void;
  onApplyPreset: (layers: LayerId[]) => void;
  stateMetric: StateChoroplethMetric;
  onChangeStateMetric: (metric: StateChoroplethMetric) => void;
  counts?: {
    cctvNetwork: number;
    nuclear: number;
    incidents: number;
    alerts: number;
    gdelt: number;
    quakes: number;
  };
}

const CATEGORY_META: {
  id: LayerCategory;
  label: string;
  icon: typeof Camera;
}[] = [
  { id: "SURVEILLANCE", label: "SURVEILLANCE", icon: Camera },
  { id: "THREATS_INTEL", label: "THREATS & INTEL", icon: ShieldAlert },
  { id: "ECONOMICS", label: "ECONOMICS & TRANSPORT", icon: Landmark },
  { id: "RESOURCES", label: "NATURAL RESOURCES", icon: Gem },
  { id: "CLIMATE", label: "CLIMATE & ATMOSPHERE", icon: CloudRain },
  { id: "MARITIME", label: "MARITIME & SATELLITES", icon: Compass },
];

const METRIC_OPTIONS: { value: StateChoroplethMetric; label: string }[] = [
  { value: "gsdpLakhCr", label: "State GSDP (₹ Lakh Cr)" },
  { value: "growthPct", label: "Real GSDP Growth (%)" },
  { value: "perCapitaInr", label: "Per Capita Income (₹)" },
  { value: "renewableGw", label: "Clean Energy (GW)" },
  { value: "sdgScore", label: "NITI SDG Score" },
];

export function LayerSidebar({
  open,
  activeLayers,
  onToggleLayer,
  onSetCategoryLayers,
  onApplyPreset,
  stateMetric,
  onChangeStateMetric,
  counts,
}: LayerSidebarProps) {
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});

  if (!open) return null;

  const toggleCat = (cat: string) => {
    setCollapsedCats((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const getCountBadge = (id: LayerId): string | null => {
    if (id === "cctv") return (counts?.cctvNetwork ?? 61684).toLocaleString("en-US");
    if (id === "nuclear_facilities") return String(counts?.nuclear ?? 64);
    if (id === "global_incidents") return String(counts?.incidents || 176);
    if (id === "live_alerts") return String(counts?.alerts || 47);
    if (id === "gdelt_events") return String(counts?.gdelt || 600);
    if (id === "earthquakes") return String(counts?.quakes || 0);
    return null;
  };

  return (
    <aside className="hud-panel fixed bottom-12 left-3 top-16 z-20 flex w-[282px] flex-col overflow-hidden rounded-xl">
      {/* Quick Views */}
      <div className="border-b border-slate-200 bg-slate-50/70 p-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-700">Quick Views</span>
          <button
            onClick={() => onApplyPreset([])}
            className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-red-700"
          >
            <Trash2 className="h-3 w-3" />
            NONE
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {PRESET_PROFILES.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onApplyPreset(preset.layers)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700 transition hover:border-blue-800/50 hover:bg-blue-50 hover:text-blue-900"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* State Metric Selector */}
      {activeLayers.includes("state_gdp") && (
        <div className="border-b border-amber-200 bg-amber-50/70 px-2.5 py-2">
          <label className="mb-1 block text-[10px] font-bold text-amber-900">
            Color Indian States By
          </label>
          <select
            value={stateMetric}
            onChange={(e) =>
              onChangeStateMetric(e.target.value as StateChoroplethMetric)
            }
            className="w-full rounded-md border border-amber-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-amber-600 focus:outline-none"
          >
            {METRIC_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Categorized Layer Switches */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-2">
        {CATEGORY_META.map((cat) => {
          const Icon = cat.icon;
          const items = LAYER_DEFINITIONS.filter((l) => l.category === cat.id);
          const itemIds = items.map((l) => l.id);
          const activeInCat = items.filter((l) => activeLayers.includes(l.id)).length;
          const isCollapsed = Boolean(collapsedCats[cat.id]);

          return (
            <div
              key={cat.id}
              className="rounded-lg border border-slate-200 bg-white"
            >
              <div className="flex items-center justify-between px-2.5 py-2">
                <button
                  onClick={() => toggleCat(cat.id)}
                  className="flex flex-1 items-center gap-1.5 text-left"
                >
                  <Icon className="h-3.5 w-3.5 text-blue-800" />
                  <span className="text-[10px] font-bold tracking-wide text-slate-800">
                    {cat.label}
                  </span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      onSetCategoryLayers(itemIds, activeInCat === 0)
                    }
                    className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                    title={
                      activeInCat > 0
                        ? `Turn off all ${cat.label}`
                        : `Turn on all ${cat.label}`
                    }
                  >
                    {activeInCat > 0 ? "NONE" : "ALL"}
                  </button>
                  <button onClick={() => toggleCat(cat.id)} className="text-slate-400">
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {!isCollapsed && (
                <div className="space-y-1 border-t border-slate-100 px-2 py-1.5">
                  {items.map((layer) => {
                    const active = activeLayers.includes(layer.id);
                    const badge = getCountBadge(layer.id);
                    return (
                      <button
                        key={layer.id}
                        onClick={() => onToggleLayer(layer.id)}
                        title={layer.description}
                        className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition ${
                          active
                            ? "bg-slate-100 text-slate-900"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="inline-block h-2 w-2 shrink-0 rounded-full"
                              style={{
                                backgroundColor: active ? layer.accent : "#cbd5e1",
                              }}
                            />
                            <span className="truncate text-[11px] font-semibold">
                              {layer.label}
                            </span>
                          </div>
                          <div className="pl-3.5 text-[9px] text-slate-500">
                            {layer.sourceLabel}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {badge && (
                            <span className="rounded bg-slate-200/75 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                              {badge}
                            </span>
                          )}
                          <span
                            className={`h-4 w-7 shrink-0 rounded-full p-0.5 transition ${
                              active ? "bg-blue-800" : "bg-slate-200"
                            }`}
                          >
                            <span
                              className={`block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                                active ? "translate-x-3" : "translate-x-0"
                              }`}
                            />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Note */}
      <div className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-[10px] text-slate-600">
        Saifuddin Farooqui · Click any camera, facility or state
      </div>
    </aside>
  );
}
