"use client";

import { CloudRain, Sun, Wind } from "lucide-react";
import { getSubsolarPoint } from "@/lib/solar";
import { LayerId, WeatherStation } from "@/types/atlas";

interface MetControlsBarProps {
  activeLayers: LayerId[];
  sidebarOpen: boolean;
  weatherStations: WeatherStation[];
  windParticlesEnabled: boolean;
  onToggleWindParticles: () => void;
  windSpeedMultiplier: number;
  onChangeWindSpeed: (val: number) => void;
  forecastHourOffset: number;
  onChangeForecastHour: (hour: number) => void;
}

const FORECAST_STEPS = [0, 3, 6, 12, 18, 24];

export function MetControlsBar({
  activeLayers,
  sidebarOpen,
  weatherStations,
  windParticlesEnabled,
  onToggleWindParticles,
  windSpeedMultiplier,
  onChangeWindSpeed,
  forecastHourOffset,
  onChangeForecastHour,
}: MetControlsBarProps) {
  const showWind = activeLayers.includes("wind_controls");
  const showRain = activeLayers.includes("rain_controls");
  const showSolar = activeLayers.includes("day_night");

  if (!showWind && !showRain && !showSolar) return null;

  const peakWind = [...weatherStations].sort(
    (a, b) => b.windSpeedKmh - a.windSpeedKmh
  )[0];
  const peakRain = [...weatherStations].sort((a, b) => {
    const ar =
      forecastHourOffset > 0 && a.hourlyRain.length > forecastHourOffset
        ? a.hourlyRain[forecastHourOffset]
        : a.rainMm;
    const br =
      forecastHourOffset > 0 && b.hourlyRain.length > forecastHourOffset
        ? b.hourlyRain[forecastHourOffset]
        : b.rainMm;
    return br - ar;
  })[0];

  const peakRainVal = peakRain
    ? forecastHourOffset > 0 && peakRain.hourlyRain.length > forecastHourOffset
      ? peakRain.hourlyRain[forecastHourOffset]
      : peakRain.rainMm
    : 0;

  const subsolar = getSubsolarPoint(new Date());

  return (
    <div
      className={`pointer-events-none fixed top-16 z-20 flex flex-wrap items-start gap-2 transition-all ${
        sidebarOpen ? "left-3 md:left-[296px]" : "left-3"
      }`}
    >
      {showWind && (
        <div className="hud-panel pointer-events-auto flex flex-col gap-1 rounded-xl px-3 py-2">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <Wind className="h-3.5 w-3.5 text-teal-700" />
              <span className="text-[11px] font-bold text-slate-800">
                Wind Flow
              </span>
            </div>
            <button
              onClick={onToggleWindParticles}
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                windParticlesEnabled
                  ? "bg-teal-100 text-teal-900"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {windParticlesEnabled ? "Active" : "Paused"}
            </button>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-slate-700">
            <span>Speed</span>
            <input
              type="range"
              min={0.5}
              max={2.4}
              step={0.1}
              value={windSpeedMultiplier}
              onChange={(e) => onChangeWindSpeed(Number(e.target.value))}
              className="h-1 w-20 accent-teal-700"
            />
            <span className="font-semibold text-teal-800">{windSpeedMultiplier.toFixed(1)}x</span>
          </div>
          {peakWind && (
            <div className="text-[10px] text-slate-500">
              Peak: {peakWind.name} ({peakWind.windSpeedKmh} km/h)
            </div>
          )}
        </div>
      )}

      {showRain && (
        <div className="hud-panel pointer-events-auto flex flex-col gap-1 rounded-xl px-3 py-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <CloudRain className="h-3.5 w-3.5 text-sky-700" />
              <span className="text-[11px] font-bold text-slate-800">
                Rain Forecast
              </span>
            </div>
            <span className="text-[10px] font-bold text-sky-800">
              {forecastHourOffset === 0 ? "Now" : `+${forecastHourOffset}h`}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {FORECAST_STEPS.map((h) => (
              <button
                key={h}
                onClick={() => onChangeForecastHour(h)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition ${
                  forecastHourOffset === h
                    ? "border border-sky-700/40 bg-sky-100 text-sky-900"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
              >
                {h === 0 ? "Now" : `+${h}h`}
              </button>
            ))}
          </div>
          {peakRain && (
            <div className="text-[10px] text-slate-500">
              Max: {peakRain.name} ({peakRainVal.toFixed(1)} mm/h · {peakRain.precipProbPct}% prob)
            </div>
          )}
        </div>
      )}

      {showSolar && (
        <div className="hud-panel pointer-events-auto hidden xl:flex flex-col gap-0.5 rounded-xl px-3 py-2">
          <div className="flex items-center gap-1.5">
            <Sun className="h-3.5 w-3.5 text-amber-700" />
            <span className="text-[11px] font-bold text-slate-800">
              Sunlight Angle
            </span>
          </div>
          <div className="text-[10px] text-slate-500">
            Subsolar: {subsolar.lat.toFixed(1)}°N, {subsolar.lon.toFixed(1)}°E
          </div>
        </div>
      )}
    </div>
  );
}
