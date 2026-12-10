import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  findStateByGeoName,
  INDIA_RESOURCES,
  INDIA_STATES_DATA,
} from "../src/data/india-economics";
import {
  INDIA_MACRO_ECONOMICS,
  INDIA_TRANSPORT_LINES,
  INDIA_TRANSPORT_NODES,
  NUCLEAR_FACILITIES,
} from "../src/data/intel-transport-data";
import { INDIAN_SATELLITE_FEEDS } from "../src/data/indian-sat-feeds";
import { classifyNewsCategory, geoparseIndiaHeadline } from "../src/lib/geoparse";
import { parseLayersFromQuery, serializeLayersToQuery } from "../src/lib/layers";
import {
  buildOperationsCsv,
  evaluateEarlyWarningAlerts,
  evaluateSupplyChainReadiness,
  simulateShockScenario,
} from "../src/lib/reporting";
import {
  FALLBACK_INDIA_SATELLITES,
  propagateAllSatellites,
} from "../src/lib/satellite-math";
import { buildSolarTerminatorGeoJSON, getSubsolarPoint } from "../src/lib/solar";

test("parseLayersFromQuery handles 14-layer multi-domain URL query string", () => {
  const input =
    "maritime,satellites,cctv,cctv_previews,live_news,earthquakes,global_incidents,day_night,cables,sdk_sea,sdk_air,sdk_naval,wind_controls,rain_controls";
  const parsed = parseLayersFromQuery(input);
  assert.equal(parsed.length, 14);
  assert.equal(serializeLayersToQuery(parsed), input);
});

test("parseLayersFromQuery ignores invalid layer keys and falls back on empty", () => {
  const parsed = parseLayersFromQuery("maritime,invalid_foo,state_gdp");
  assert.deepEqual(parsed, ["maritime", "state_gdp"]);

  const fallback = parseLayersFromQuery("only_invalid");
  assert.ok(fallback.includes("state_gdp"));
  assert.ok(fallback.includes("wind_controls"));
});

test("buildSolarTerminatorGeoJSON produces valid night polygon and terminator line", () => {
  const now = new Date("2026-12-09T09:00:00Z");
  const sub = getSubsolarPoint(now);
  assert.ok(sub.lat >= -23.6 && sub.lat <= 23.6);
  assert.ok(sub.lon >= -180 && sub.lon <= 180);

  const geo = buildSolarTerminatorGeoJSON(now);
  assert.equal(geo.features.length, 2);
  const nightPoly = geo.features[0];
  assert.equal(nightPoly.geometry.type, "Polygon");
  const ring = nightPoly.geometry.coordinates[0];
  assert.deepEqual(ring[0], ring[ring.length - 1]);
});

test("propagateAllSatellites computes valid SGP4 positions and track segments", () => {
  const now = new Date("2026-12-09T09:00:00Z");
  const sats = propagateAllSatellites(FALLBACK_INDIA_SATELLITES, now);
  assert.equal(sats.length, FALLBACK_INDIA_SATELLITES.length);
  for (const s of sats) {
    assert.ok(Number.isFinite(s.coords[0]) && s.coords[0] >= -180 && s.coords[0] <= 180);
    assert.ok(Number.isFinite(s.coords[1]) && s.coords[1] >= -90 && s.coords[1] <= 90);
    assert.ok(s.altitudeKm > 300);
    assert.ok(s.velocityKmS > 1.5);
    assert.ok(s.trackSegments.length >= 1);
  }
});

test("geoparseIndiaHeadline and classifyNewsCategory resolve Indian cities & sectors", () => {
  const geo = geoparseIndiaHeadline(
    "Khavda Hybrid Solar Park expands clean hydrogen transmission in Gujarat"
  );
  assert.equal(geo.locationName, "Gujarat");
  assert.equal(
    classifyNewsCategory("Khavda Hybrid Solar Park expands clean hydrogen grid"),
    "ENERGY"
  );
  assert.equal(
    classifyNewsCategory("IMD warns of Bay of Bengal cyclone heavy monsoon rainfall"),
    "CLIMATE"
  );
  assert.equal(
    classifyNewsCategory("Vadhavan deepwater port and freight corridor rail approved"),
    "INFRASTRUCTURE"
  );
});

test("All 36 Indian States/UTs in GeoJSON resolve 1-to-1 in INDIA_STATES_DATA", () => {
  const geoPath = path.join(process.cwd(), "public", "data", "india-states.geojson");
  const raw = JSON.parse(fs.readFileSync(geoPath, "utf8")) as {
    features: { properties: { st_nm: string } }[];
  };
  assert.equal(raw.features.length, 36);
  assert.equal(INDIA_STATES_DATA.length, 36);
  for (const feat of raw.features) {
    const match = findStateByGeoName(feat.properties.st_nm);
    assert.ok(match, `Missing state metric for GeoJSON st_nm=${feat.properties.st_nm}`);
  }
});

test("Indian satellite feeds catalog includes INSAT-3D, INSAT-3DR and optical feeds", () => {
  assert.ok(INDIAN_SATELLITE_FEEDS.length >= 9);
  const ids = new Set(INDIAN_SATELLITE_FEEDS.map((f) => f.id));
  assert.ok(ids.has("insat3d_ir1"));
  assert.ok(ids.has("insat3dr_vis"));
  assert.ok(ids.has("viirs_india"));
});

test("Resources category data and layer parameters parse cleanly", () => {
  assert.ok(INDIA_RESOURCES.length >= 14);
  const parsed = parseLayersFromQuery("resources_minerals,agri_forestry,state_gdp");
  assert.deepEqual(parsed, ["resources_minerals", "agri_forestry", "state_gdp"]);
});

test("World countries GeoJSON loads cleanly with India and global polygons", () => {
  const worldPath = path.join(process.cwd(), "public", "data", "world-countries.geojson");
  const raw = JSON.parse(fs.readFileSync(worldPath, "utf8")) as {
    features: { properties: { name: string } }[];
  };
  assert.ok(raw.features.length >= 170);
  assert.ok(raw.features.some((f) => f.properties.name === "India"));
});

test("Surveillance, Threats & Intel, and Transport datasets match required counts and parse cleanly", () => {
  assert.equal(NUCLEAR_FACILITIES.length, 64);
  assert.ok(INDIA_TRANSPORT_NODES.length >= 10);
  assert.ok(INDIA_TRANSPORT_LINES.length >= 3);
  assert.ok(INDIA_MACRO_ECONOMICS.gdpUsdTrillion > 4);
  const parsed = parseLayersFromQuery(
    "nuclear_facilities,gdelt_events,live_alerts,transport_network"
  );
  assert.deepEqual(parsed, [
    "nuclear_facilities",
    "gdelt_events",
    "live_alerts",
    "transport_network",
  ]);
});

test("Industry reporting utilities score port readiness, threshold alerts, and escape CSV cleanly", () => {
  const sampleStations = [
    {
      id: "st-bom",
      name: "Mumbai",
      state: "Maharashtra",
      role: "Port" as const,
      coords: [72.88, 19.07] as [number, number],
      temperatureC: 39.2,
      apparentTempC: 42.1,
      windSpeedKmh: 36.5,
      windDirectionDeg: 240,
      windGustsKmh: 48.0,
      rainMm: 10.5,
      precipProbPct: 85,
      cloudCoverPct: 30,
      solarRadiationWm2: 710,
      pm25: 48,
      usAqi: 132,
      hourlyRain: [5, 10],
      hourlyWind: [32, 36],
      hourlyTimes: ["12:00", "13:00"],
    },
  ];
  const readiness = evaluateSupplyChainReadiness(sampleStations);
  assert.equal(readiness.length, 14);
  assert.equal(readiness[0].status, "Constrained");

  const alerts = evaluateEarlyWarningAlerts({
    weatherStations: sampleStations,
    earthquakes: [],
    incidents: [],
    liveAlerts: [],
    gdeltEvents: [],
  });
  assert.ok(alerts.some((a) => a.domain === "SUPPLY_CHAIN" && a.severity === "Critical"));
  assert.ok(alerts.some((a) => a.domain === "CLIMATE_GRID"));

  const csv = buildOperationsCsv({
    generatedIso: "2026-12-10T08:00:00Z",
    weatherStations: sampleStations,
    alerts,
    report: null,
  });
  assert.ok(csv.includes("SECTION,ENTITY,REGION"));
  assert.ok(csv.includes("Mumbai"));
  assert.ok(csv.includes("Maharashtra"));

  const shock = simulateShockScenario({
    baseReport: null,
    monsoonSurgePct: 40,
    heatwaveDeltaC: 5,
    portDelayPct: 30,
  });
  assert.ok(shock.solarDeratingLossPct > 8);
  assert.ok(shock.adjustedSolarMwh24h < 75000);
  assert.ok(shock.adjustedFloodRiskScore >= 50);
  assert.ok(shock.extraLogisticsDelayHrs > 10);
});
