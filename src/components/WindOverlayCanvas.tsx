"use client";

import { useEffect, useRef } from "react";
import type maplibregl from "maplibre-gl";
import { WeatherStation } from "@/types/atlas";

interface WindOverlayCanvasProps {
  map: maplibregl.Map | null;
  enabled: boolean;
  stations: WeatherStation[];
  forecastHourOffset: number;
  speedMultiplier: number;
  particleDensity: "normal" | "high";
}

interface Particle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

function getStationWindVector(
  station: WeatherStation,
  hourOffset: number
): { u: number; v: number; speed: number } {
  const speed =
    hourOffset > 0 && station.hourlyWind.length > hourOffset
      ? station.hourlyWind[hourOffset]
      : station.windSpeedKmh;
  const rad = ((station.windDirectionDeg + 180) * Math.PI) / 180;
  return {
    u: Math.sin(rad) * speed,
    v: -Math.cos(rad) * speed,
    speed,
  };
}

export function WindOverlayCanvas({
  map,
  enabled,
  stations,
  forecastHourOffset,
  speedMultiplier,
  particleDensity,
}: WindOverlayCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stationsRef = useRef(stations);
  stationsRef.current = stations;
  const hourRef = useRef(forecastHourOffset);
  hourRef.current = forecastHourOffset;
  const speedRef = useRef(speedMultiplier);
  speedRef.current = speedMultiplier;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !map || !enabled) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let widthCss = 0;
    let heightCss = 0;
    const count = particleDensity === "high" ? 1050 : 620;
    const particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      widthCss = parent.clientWidth;
      heightCss = parent.clientHeight;
      canvas.width = Math.round(widthCss * dpr);
      canvas.height = Math.round(heightCss * dpr);
      canvas.style.width = `${widthCss}px`;
      canvas.style.height = `${heightCss}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnParticle = (): Particle => ({
      x: Math.random() * widthCss,
      y: Math.random() * heightCss,
      age: Math.floor(Math.random() * 60),
      maxAge: 55 + Math.floor(Math.random() * 55),
    });

    resize();
    for (let i = 0; i < count; i++) {
      particles.push(spawnParticle());
    }

    const handleResize = () => resize();
    const handleMoveStart = () => {
      ctx.clearRect(0, 0, widthCss, heightCss);
    };

    window.addEventListener("resize", handleResize);
    map.on("movestart", handleMoveStart);

    const interpolateWindAtScreen = (px: number, py: number) => {
      const currentStations = stationsRef.current;
      if (!currentStations.length) return { u: 0.4, v: -0.2, speed: 10 };

      const lngLat = map.unproject([px, py]);
      if (!lngLat || !Number.isFinite(lngLat.lng) || !Number.isFinite(lngLat.lat)) {
        return { u: 0, v: 0, speed: 0 };
      }
      const lon = lngLat.lng;
      const lat = lngLat.lat;

      if (lon < 52 || lon > 106 || lat < -4 || lat > 42) {
        return { u: 0, v: 0, speed: 0 };
      }

      let sumW = 0;
      let sumU = 0;
      let sumV = 0;
      let sumS = 0;

      for (let i = 0; i < currentStations.length; i++) {
        const st = currentStations[i];
        const dx = lon - st.coords[0];
        const dy = lat - st.coords[1];
        const distSq = dx * dx + dy * dy + 0.35;
        const w = 1 / (distSq * distSq);
        const vec = getStationWindVector(st, hourRef.current);
        sumW += w;
        sumU += vec.u * w;
        sumV += vec.v * w;
        sumS += vec.speed * w;
      }

      return {
        u: sumU / sumW,
        v: sumV / sumW,
        speed: sumS / sumW,
      };
    };

    const renderFrame = () => {
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = "rgba(0, 0, 0, 0.87)";
      ctx.fillRect(0, 0, widthCss, heightCss);
      ctx.globalCompositeOperation = "source-over";

      const mult = 0.085 * speedRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.age >= p.maxAge || p.x < 0 || p.x > widthCss || p.y < 0 || p.y > heightCss) {
          particles[i] = spawnParticle();
          continue;
        }

        const { u, v, speed } = interpolateWindAtScreen(p.x, p.y);
        if (speed <= 0.1) {
          p.age = p.maxAge;
          continue;
        }

        const nx = p.x + u * mult;
        const ny = p.y + v * mult;

        const alpha = Math.min(0.84, 0.32 + speed / 34);
        // Deep cobalt / forest teal / burnt ochre streamlines crisp on white paper map
        ctx.strokeStyle =
          speed > 26
            ? `rgba(180, 83, 9, ${alpha})`
            : speed > 16
              ? `rgba(15, 118, 110, ${alpha})`
              : `rgba(3, 105, 161, ${alpha * 0.85})`;
        ctx.lineWidth = speed > 22 ? 1.65 : 1.25;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        p.x = nx;
        p.y = ny;
        p.age += 1;
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      map.off("movestart", handleMoveStart);
      ctx.clearRect(0, 0, widthCss, heightCss);
    };
  }, [map, enabled, particleDensity]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-10"
      aria-hidden="true"
    />
  );
}
