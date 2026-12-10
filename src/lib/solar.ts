/**
 * Computes real-time Solar Terminator GeoJSON (night hemisphere polygon)
 * so MapLibre GL renders an accurate day/night boundary over India & IOR.
 */

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

export function getSubsolarPoint(date: Date): { lat: number; lon: number } {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;

  // Mean longitude & mean anomaly of the Sun (degrees)
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD;

  // Ecliptic longitude (degrees)
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const obliquity = (23.439 - 0.0000004 * n) * RAD;

  // Declination (radians -> degrees)
  const sinDec = Math.sin(obliquity) * Math.sin(lambda);
  const declination = Math.asin(sinDec) * DEG;

  // Right ascension (hours -> degrees)
  const y = Math.cos(obliquity) * Math.sin(lambda);
  const x = Math.cos(lambda);
  const raDeg = Math.atan2(y, x) * DEG;

  // Greenwich Mean Sidereal Time (degrees)
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  let subsolarLon = ((raDeg - gmst + 540) % 360) - 180;
  if (subsolarLon < -180) subsolarLon += 360;

  return { lat: declination, lon: subsolarLon };
}

export function buildSolarTerminatorGeoJSON(date: Date): GeoJSON.FeatureCollection {
  const { lat: decDeg, lon: subLonDeg } = getSubsolarPoint(date);
  const decRad = decDeg * RAD;
  const nightPoleLat = decDeg >= 0 ? -89.5 : 89.5;

  const terminatorCoords: [number, number][] = [];

  for (let lon = -180; lon <= 180; lon += 2) {
    const ha = (lon - subLonDeg) * RAD;
    let termLat: number;
    if (Math.abs(Math.tan(decRad)) < 1e-6) {
      termLat = 0;
    } else {
      termLat = Math.atan(-Math.cos(ha) / Math.tan(decRad)) * DEG;
    }
    termLat = Math.max(-89.5, Math.min(89.5, termLat));
    terminatorCoords.push([lon, Number(termLat.toFixed(3))]);
  }

  // Build closed polygon for the night side
  const nightRing: [number, number][] = [
    ...terminatorCoords,
    [180, nightPoleLat],
    [-180, nightPoleLat],
    terminatorCoords[0],
  ];

  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {
          type: "night-shadow",
          subsolarLat: Number(decDeg.toFixed(2)),
          subsolarLon: Number(subLonDeg.toFixed(2)),
        },
        geometry: {
          type: "Polygon",
          coordinates: [nightRing],
        },
      },
      {
        type: "Feature",
        properties: {
          type: "terminator-line",
          subsolarLat: Number(decDeg.toFixed(2)),
          subsolarLon: Number(subLonDeg.toFixed(2)),
        },
        geometry: {
          type: "LineString",
          coordinates: terminatorCoords,
        },
      },
    ],
  };
}
