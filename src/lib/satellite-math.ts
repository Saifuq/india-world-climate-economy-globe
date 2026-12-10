import {
  degreesLat,
  degreesLong,
  eciToGeodetic,
  gstime,
  json2satrec,
  OMMJsonObject,
  propagate,
  SatRec,
} from "satellite.js";
import { OmmSatelliteRecord, PropagatedSatellite } from "@/types/atlas";

export const FALLBACK_INDIA_SATELLITES: OmmSatelliteRecord[] = [
  {
    OBJECT_NAME: "INSAT-3DR",
    OBJECT_ID: "2016-054A",
    EPOCH: "2026-12-08T12:00:00.000000",
    MEAN_MOTION: 1.0027012,
    ECCENTRICITY: 0.00028,
    INCLINATION: 0.12,
    RA_OF_ASC_NODE: 82.4,
    ARG_OF_PERICENTER: 140.2,
    MEAN_ANOMALY: 210.5,
    NORAD_CAT_ID: 41752,
    BSTAR: 0.0,
    MEAN_MOTION_DOT: 0.0,
    MEAN_MOTION_DDOT: 0.0,
    agency: "ISRO",
    missionRole: "Geostationary Weather & Cyclone Imager (74°E)",
  },
  {
    OBJECT_NAME: "INSAT-3DS",
    OBJECT_ID: "2024-033A",
    EPOCH: "2026-12-08T12:00:00.000000",
    MEAN_MOTION: 1.002708,
    ECCENTRICITY: 0.00019,
    INCLINATION: 0.08,
    RA_OF_ASC_NODE: 92.1,
    ARG_OF_PERICENTER: 112.0,
    MEAN_ANOMALY: 252.8,
    NORAD_CAT_ID: 59008,
    BSTAR: 0.0,
    MEAN_MOTION_DOT: 0.0,
    MEAN_MOTION_DDOT: 0.0,
    agency: "ISRO",
    missionRole: "Next-Gen Monsoon, Atmospheric Sounder & Disaster Relay",
  },
  {
    OBJECT_NAME: "EOS-06 (OCEANSAT-3)",
    OBJECT_ID: "2022-158A",
    EPOCH: "2026-12-08T12:00:00.000000",
    MEAN_MOTION: 14.45521,
    ECCENTRICITY: 0.00018,
    INCLINATION: 98.35,
    RA_OF_ASC_NODE: 48.2,
    ARG_OF_PERICENTER: 89.4,
    MEAN_ANOMALY: 132.1,
    NORAD_CAT_ID: 54361,
    BSTAR: 0.000042,
    MEAN_MOTION_DOT: 0.000001,
    MEAN_MOTION_DDOT: 0.0,
    agency: "ISRO",
    missionRole: "Ocean Color, Sea-Surface Wind Scatterometer & Chlorophyll",
  },
  {
    OBJECT_NAME: "CARTOSAT-3",
    OBJECT_ID: "2019-081A",
    EPOCH: "2026-12-08T12:00:00.000000",
    MEAN_MOTION: 15.18234,
    ECCENTRICITY: 0.0011,
    INCLINATION: 97.49,
    RA_OF_ASC_NODE: 162.8,
    ARG_OF_PERICENTER: 74.1,
    MEAN_ANOMALY: 245.7,
    NORAD_CAT_ID: 44804,
    BSTAR: 0.000065,
    MEAN_MOTION_DOT: 0.000004,
    MEAN_MOTION_DDOT: 0.0,
    agency: "ISRO",
    missionRole: "Sub-Meter Urban Infrastructure, Corridor & Smart City Mapping",
  },
  {
    OBJECT_NAME: "RESOURCESAT-2A",
    OBJECT_ID: "2016-074A",
    EPOCH: "2026-12-08T12:00:00.000000",
    MEAN_MOTION: 14.2094,
    ECCENTRICITY: 0.00015,
    INCLINATION: 98.7,
    RA_OF_ASC_NODE: 295.4,
    ARG_OF_PERICENTER: 91.2,
    MEAN_ANOMALY: 44.3,
    NORAD_CAT_ID: 41877,
    BSTAR: 0.000028,
    MEAN_MOTION_DOT: 0.000001,
    MEAN_MOTION_DDOT: 0.0,
    agency: "ISRO",
    missionRole: "Crop Acreage, Forest Cover & Water Basin Remote Sensing",
  },
  {
    OBJECT_NAME: "RISAT-2B (EOS-01)",
    OBJECT_ID: "2019-028A",
    EPOCH: "2026-12-08T12:00:00.000000",
    MEAN_MOTION: 15.0512,
    ECCENTRICITY: 0.0014,
    INCLINATION: 37.0,
    RA_OF_ASC_NODE: 105.6,
    ARG_OF_PERICENTER: 42.8,
    MEAN_ANOMALY: 310.9,
    NORAD_CAT_ID: 44233,
    BSTAR: 0.000051,
    MEAN_MOTION_DOT: 0.000003,
    MEAN_MOTION_DDOT: 0.0,
    agency: "ISRO",
    missionRole: "All-Weather X-Band SAR Flood & Coastal Monitoring",
  },
  {
    OBJECT_NAME: "IRNSS-1I (NAVIC)",
    OBJECT_ID: "2018-035A",
    EPOCH: "2026-12-08T12:00:00.000000",
    MEAN_MOTION: 1.00269,
    ECCENTRICITY: 0.0021,
    INCLINATION: 29.0,
    RA_OF_ASC_NODE: 55.0,
    ARG_OF_PERICENTER: 185.0,
    MEAN_ANOMALY: 218.0,
    NORAD_CAT_ID: 43286,
    BSTAR: 0.0,
    MEAN_MOTION_DOT: 0.0,
    MEAN_MOTION_DDOT: 0.0,
    agency: "ISRO",
    missionRole: "NavIC Regional Positioning & Freight/Maritime Timing (55°E)",
  },
  {
    OBJECT_NAME: "ISS (ZARYA)",
    OBJECT_ID: "1998-067A",
    EPOCH: "2026-12-08T12:00:00.000000",
    MEAN_MOTION: 15.4956,
    ECCENTRICITY: 0.00068,
    INCLINATION: 51.64,
    RA_OF_ASC_NODE: 188.2,
    ARG_OF_PERICENTER: 48.0,
    MEAN_ANOMALY: 120.4,
    NORAD_CAT_ID: 25544,
    BSTAR: 0.00012,
    MEAN_MOTION_DOT: 0.000085,
    MEAN_MOTION_DDOT: 0.0,
    agency: "NASA/ROS",
    missionRole: "Low-Earth Orbit Microgravity & Earth Horizon Observation",
  },
];

function toOmmJson(record: OmmSatelliteRecord): OMMJsonObject {
  return {
    OBJECT_NAME: record.OBJECT_NAME,
    OBJECT_ID: record.OBJECT_ID,
    EPOCH: record.EPOCH,
    MEAN_MOTION: record.MEAN_MOTION,
    ECCENTRICITY: record.ECCENTRICITY,
    INCLINATION: record.INCLINATION,
    RA_OF_ASC_NODE: record.RA_OF_ASC_NODE,
    ARG_OF_PERICENTER: record.ARG_OF_PERICENTER,
    MEAN_ANOMALY: record.MEAN_ANOMALY,
    EPHEMERIS_TYPE: 0,
    CLASSIFICATION_TYPE: "U",
    NORAD_CAT_ID: record.NORAD_CAT_ID,
    ELEMENT_SET_NO: record.ELEMENT_SET_NO ?? 999,
    REV_AT_EPOCH: record.REV_AT_EPOCH ?? 1000,
    BSTAR: record.BSTAR ?? 0,
    MEAN_MOTION_DOT: record.MEAN_MOTION_DOT ?? 0,
    MEAN_MOTION_DDOT: record.MEAN_MOTION_DDOT ?? 0,
  };
}

function getLatLonAltAtDate(
  satrec: SatRec,
  date: Date
): { lon: number; lat: number; altKm: number; velKmS: number } | null {
  const pv = propagate(satrec, date);
  if (!pv || typeof pv.position === "boolean" || typeof pv.velocity === "boolean") {
    return null;
  }
  const gmst = gstime(date);
  const geodetic = eciToGeodetic(pv.position, gmst);
  const lon = degreesLong(geodetic.longitude);
  const lat = degreesLat(geodetic.latitude);
  const altKm = geodetic.height;
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || !Number.isFinite(altKm)) {
    return null;
  }
  const v = pv.velocity;
  const velKmS = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
  return { lon, lat, altKm, velKmS };
}

export function isOverIndiaRegion(lon: number, lat: number): boolean {
  return lon >= 62 && lon <= 100 && lat >= 2 && lat <= 40;
}

export function propagateSatelliteRecord(
  record: OmmSatelliteRecord,
  now: Date
): PropagatedSatellite | null {
  try {
    const satrec = json2satrec(toOmmJson(record));
    const current = getLatLonAltAtDate(satrec, now);
    if (!current) return null;

    // For geostationary / synchronous orbits, track span is short figure-8; for LEO compute +/- 45m
    const isGeo = record.MEAN_MOTION < 2.0;
    const stepMinutes = isGeo ? 30 : 2;
    const spanMinutes = isGeo ? 720 : 46;

    const segments: [number, number][][] = [];
    let currentSegment: [number, number][] = [];
    let prevLon: number | null = null;

    for (let m = -spanMinutes; m <= spanMinutes; m += stepMinutes) {
      const t = new Date(now.getTime() + m * 60000);
      const pt = getLatLonAltAtDate(satrec, t);
      if (!pt) continue;
      if (prevLon !== null && Math.abs(pt.lon - prevLon) > 180) {
        if (currentSegment.length > 1) {
          segments.push(currentSegment);
        }
        currentSegment = [];
      }
      currentSegment.push([Number(pt.lon.toFixed(3)), Number(pt.lat.toFixed(3))]);
      prevLon = pt.lon;
    }
    if (currentSegment.length > 1) {
      segments.push(currentSegment);
    }

    return {
      noradId: Number(record.NORAD_CAT_ID),
      name: record.OBJECT_NAME,
      agency: record.agency ?? (record.OBJECT_NAME.includes("ISS") ? "NASA/ROS" : "ISRO"),
      missionRole: record.missionRole ?? "Earth Observation & Telemetry",
      coords: [Number(current.lon.toFixed(3)), Number(current.lat.toFixed(3))],
      altitudeKm: Math.round(current.altKm),
      velocityKmS: Number(current.velKmS.toFixed(2)),
      overIndia: isOverIndiaRegion(current.lon, current.lat),
      trackSegments: segments,
    };
  } catch {
    return null;
  }
}

export function propagateAllSatellites(
  records: OmmSatelliteRecord[],
  now: Date
): PropagatedSatellite[] {
  return records
    .map((r) => propagateSatelliteRecord(r, now))
    .filter((s): s is PropagatedSatellite => s !== null);
}
