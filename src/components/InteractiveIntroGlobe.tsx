"use client";

import { useEffect, useRef, useState } from "react";
import { Globe2, Maximize2, RotateCw, Satellite } from "lucide-react";
import { INDIA_PORTS, INDIA_RESOURCES } from "@/data/india-economics";
import { LayerId, PropagatedSatellite, WorldCityMetric } from "@/types/atlas";

interface InteractiveIntroGlobeProps {
  satellites: PropagatedSatellite[];
  worldCities: WorldCityMetric[];
  onOpenFullGlobe: (coords?: [number, number], zoom?: number, preset?: LayerId[]) => void;
}

type RingCoords = [number, number][];

function projectOrtho(
  lonDeg: number,
  latDeg: number,
  centerLonDeg: number,
  centerLatDeg: number,
  radius: number,
  cx: number,
  cy: number
): { x: number; y: number; visible: boolean } {
  const rad = Math.PI / 180;
  const lam = lonDeg * rad;
  const phi = latDeg * rad;
  const lam0 = centerLonDeg * rad;
  const phi0 = centerLatDeg * rad;

  const cosC =
    Math.sin(phi0) * Math.sin(phi) +
    Math.cos(phi0) * Math.cos(phi) * Math.cos(lam - lam0);

  const x = cx + radius * Math.cos(phi) * Math.sin(lam - lam0);
  const y =
    cy -
    radius *
      (Math.cos(phi0) * Math.sin(phi) -
        Math.sin(phi0) * Math.cos(phi) * Math.cos(lam - lam0));

  return { x, y, visible: cosC >= 0 };
}

export function InteractiveIntroGlobe({
  satellites,
  worldCities,
  onOpenFullGlobe,
}: InteractiveIntroGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const countriesRef = useRef<{ name: string; rings: RingCoords[] }[]>([]);
  const [center, setCenter] = useState<{ lon: number; lat: number }>({
    lon: 79,
    lat: 20,
  });
  const [autoSpin, setAutoSpin] = useState(false);
  const [tab, setTab] = useState<"GLOBE" | "INSAT">("GLOBE");
  const dragRef = useRef<{ active: boolean; x: number; y: number; lon: number; lat: number }>({
    active: false,
    x: 0,
    y: 0,
    lon: 79,
    lat: 20,
  });

  // Load world-countries.geojson once for crisp vector globe rendering
  useEffect(() => {
    let active = true;
    fetch("/data/world-countries.geojson")
      .then((r) => r.json())
      .then((geo: GeoJSON.FeatureCollection) => {
        if (!active) return;
        const parsed: { name: string; rings: RingCoords[] }[] = [];
        for (const f of geo.features) {
          const name = String((f.properties as Record<string, unknown>)?.name ?? "");
          const rings: RingCoords[] = [];
          if (f.geometry.type === "Polygon") {
            for (const r of f.geometry.coordinates) {
              rings.push(r as RingCoords);
            }
          } else if (f.geometry.type === "MultiPolygon") {
            for (const poly of f.geometry.coordinates) {
              for (const r of poly) {
                rings.push(r as RingCoords);
              }
            }
          }
          parsed.push({ name, rings });
        }
        countriesRef.current = parsed;
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!autoSpin || tab !== "GLOBE") return;
    const t = setInterval(() => {
      setCenter((c) => ({ ...c, lon: ((c.lon + 0.45 + 180) % 360) - 180 }));
    }, 35);
    return () => clearInterval(t);
  }, [autoSpin, tab]);

  useEffect(() => {
    if (tab !== "GLOBE") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : 540;
    const h = parent ? parent.clientHeight : 360;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.43;

    ctx.clearRect(0, 0, w, h);

    // Sphere ocean gradient
    const oceanGrad = ctx.createRadialGradient(
      cx - radius * 0.28,
      cy - radius * 0.28,
      radius * 0.1,
      cx,
      cy,
      radius
    );
    oceanGrad.addColorStop(0, "#f8fafc");
    oceanGrad.addColorStop(0.75, "#e0f2fe");
    oceanGrad.addColorStop(1, "#bae6fd");

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = oceanGrad;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#94a3b8";
    ctx.stroke();

    // Subtle latitude/longitude graticule lines
    ctx.strokeStyle = "rgba(15, 23, 42, 0.08)";
    ctx.lineWidth = 0.7;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const pt = projectOrtho(lon, lat, center.lon, center.lat, radius, cx, cy);
        if (!pt.visible) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(pt.x, pt.y);
          started = true;
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      }
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let started = false;
      for (let lat = -85; lat <= 85; lat += 5) {
        const pt = projectOrtho(lon, lat, center.lon, center.lat, radius, cx, cy);
        if (!pt.visible) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(pt.x, pt.y);
          started = true;
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      }
      ctx.stroke();
    }

    // Draw world countries from world-countries.geojson
    for (const country of countriesRef.current) {
      const isIndia = country.name === "India";
      for (const ring of country.rings) {
        ctx.beginPath();
        let moved = false;
        let visibleCount = 0;
        for (let i = 0; i < ring.length; i++) {
          const [lon, lat] = ring[i];
          const pt = projectOrtho(lon, lat, center.lon, center.lat, radius, cx, cy);
          if (pt.visible) {
            visibleCount++;
            if (!moved) {
              ctx.moveTo(pt.x, pt.y);
              moved = true;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          } else {
            moved = false;
          }
        }
        if (visibleCount > 1) {
          ctx.closePath();
          ctx.fillStyle = isIndia ? "#fef3c7" : "#f1f5f9";
          ctx.fill();
          ctx.strokeStyle = isIndia ? "#b45309" : "#94a3b8";
          ctx.lineWidth = isIndia ? 1.4 : 0.7;
          ctx.stroke();
        }
      }
    }

    // Draw India Resource & Port dots
    for (const r of INDIA_RESOURCES) {
      const pt = projectOrtho(r.coords[0], r.coords[1], center.lon, center.lat, radius, cx, cy);
      if (!pt.visible) continue;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = r.resourceCategory === "Agriculture & Forestry" ? "#15803d" : "#9a3412";
      ctx.fill();
    }
    for (const p of INDIA_PORTS.slice(0, 8)) {
      const pt = projectOrtho(p.coords[0], p.coords[1], center.lon, center.lat, radius, cx, cy);
      if (!pt.visible) continue;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#0369a1";
      ctx.fill();
    }

    // Draw Global City Hubs
    for (const wc of worldCities) {
      const pt = projectOrtho(wc.coords[0], wc.coords[1], center.lon, center.lat, radius, cx, cy);
      if (!pt.visible) continue;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.3, 0, Math.PI * 2);
      ctx.fillStyle = "#1e3a8a";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = "600 10px system-ui, sans-serif";
      ctx.fillStyle = "#0f172a";
      ctx.fillText(wc.city, pt.x + 5, pt.y + 3);
    }

    // Draw Live Propagated Satellites
    for (const sat of satellites) {
      const pt = projectOrtho(sat.coords[0], sat.coords[1], center.lon, center.lat, radius * 1.04, cx, cy);
      if (!pt.visible) continue;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#7e22ce";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }, [center, tab, satellites, worldCities]);

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setTab("GLOBE")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              tab === "GLOBE"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            Interactive World &amp; India Globe
          </button>
          <button
            onClick={() => setTab("INSAT")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              tab === "INSAT"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            <Satellite className="h-3.5 w-3.5" />
            Live INSAT-3D Feed
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {tab === "GLOBE" && (
            <>
              <button
                onClick={() => {
                  setAutoSpin(false);
                  setCenter({ lon: 79, lat: 20 });
                }}
                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
              >
                Focus India
              </button>
              <button
                onClick={() => setAutoSpin((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${
                  autoSpin
                    ? "border-blue-800/40 bg-blue-50 text-blue-900"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <RotateCw className="h-3 w-3" />
                {autoSpin ? "Spinning" : "Spin"}
              </button>
            </>
          )}
          <button
            onClick={() => onOpenFullGlobe([79.5, 21.3], 3.65)}
            className="inline-flex items-center gap-1 rounded-md bg-blue-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-950"
          >
            <Maximize2 className="h-3 w-3" />
            Full Map
          </button>
        </div>
      </div>

      {/* Interactive Canvas or Live INSAT-3D */}
      <div className="relative h-80 w-full flex-1 bg-white sm:h-96">
        {tab === "GLOBE" ? (
          <>
            <canvas
              ref={canvasRef}
              onMouseDown={(e) => {
                setAutoSpin(false);
                dragRef.current = {
                  active: true,
                  x: e.clientX,
                  y: e.clientY,
                  lon: center.lon,
                  lat: center.lat,
                };
              }}
              onMouseMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.x;
                const dy = e.clientY - dragRef.current.y;
                setCenter({
                  lon: ((dragRef.current.lon - dx * 0.35 + 180) % 360 + 360) % 360 - 180,
                  lat: Math.max(-75, Math.min(75, dragRef.current.lat + dy * 0.35)),
                });
              }}
              onMouseUp={() => {
                dragRef.current.active = false;
              }}
              onMouseLeave={() => {
                dragRef.current.active = false;
              }}
              className="h-full w-full cursor-grab active:cursor-grabbing"
            />
            <div className="pointer-events-none absolute bottom-3 left-4 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-[11px] text-slate-600 shadow-sm">
              Drag to rotate globe · Gold = India · Purple = Live Satellites · Blue = Ports &amp; World Hubs
            </div>
          </>
        ) : (
          <div className="relative h-full w-full bg-slate-950">
            <img
              src="/api/sat-imagery?channel=insat3d_ir1"
              alt="Live IMD INSAT-3D Infrared Satellite View of India"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 to-transparent px-4 py-3 text-white">
              <div className="text-xs font-semibold text-amber-300">
                IMD / ISRO INSAT-3D Infrared-1
              </div>
              <div className="text-xs text-slate-200">
                Live cloud-top temperature and monsoon band observation across India
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
