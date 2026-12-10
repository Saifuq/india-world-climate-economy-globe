import { NextResponse } from "next/server";
import zlib from "node:zlib";
import { GdeltEvent } from "@/types/atlas";

let cache: { ts: number; events: GdeltEvent[]; totalParsed: number; source: string } | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000;

function extractFirstFileFromZip(buf: Buffer): string {
  if (buf.readUInt32LE(0) !== 0x04034b50) {
    throw new Error("Invalid ZIP signature");
  }
  const compressionMethod = buf.readUInt16LE(8);
  const compressedSize = buf.readUInt32LE(18);
  const fileNameLen = buf.readUInt16LE(26);
  const extraLen = buf.readUInt16LE(28);
  const dataStart = 30 + fileNameLen + extraLen;

  // Locate Central Directory signature in case compressedSize is 0 (data descriptor flag)
  let dataEnd = compressedSize > 0 ? dataStart + compressedSize : buf.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]), dataStart);
  if (dataEnd <= dataStart) {
    dataEnd = buf.length;
  }

  const slice = buf.subarray(dataStart, dataEnd);
  if (compressionMethod === 0) {
    return slice.toString("utf8");
  }
  if (compressionMethod === 8) {
    return zlib.inflateRawSync(slice).toString("utf8");
  }
  throw new Error(`Unsupported ZIP compression method ${compressionMethod}`);
}

const FALLBACK_GDELT: GdeltEvent[] = [
  {
    id: "gd-fb-1",
    place: "New Delhi, Delhi, India",
    countryCode: "IN",
    coords: [77.21, 28.61],
    goldstein: 3.4,
    avgTone: 1.8,
    actor1: "INDIA GOV",
    actor2: "INFRASTRUCTURE",
    sourceUrl: "https://www.gdeltproject.org/",
    dateStr: new Date().toISOString().slice(0, 10),
  },
  {
    id: "gd-fb-2",
    place: "Mumbai, Maharashtra, India",
    countryCode: "IN",
    coords: [72.88, 19.07],
    goldstein: 4.1,
    avgTone: 2.1,
    actor1: "PORT AUTHORITY",
    actor2: "TRADE",
    sourceUrl: "https://www.gdeltproject.org/",
    dateStr: new Date().toISOString().slice(0, 10),
  },
];

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      events: cache.events,
      totalParsed: cache.totalParsed,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  try {
    const manifestRes = await fetch("https://data.gdeltproject.org/gdeltv2/lastupdate.txt", {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!manifestRes.ok) throw new Error(`GDELT manifest HTTP ${manifestRes.status}`);
    const manifestText = await manifestRes.text();
    const exportLine = manifestText
      .split(/\r?\n/)
      .find((l) => l.includes("export.CSV.zip"));
    if (!exportLine) throw new Error("Missing export.CSV.zip in GDELT manifest");

    const zipUrl = exportLine.trim().split(/\s+/).pop()!.replace("http://", "https://");
    const zipRes = await fetch(zipUrl, {
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    });
    if (!zipRes.ok) throw new Error(`GDELT ZIP HTTP ${zipRes.status}`);

    const zipBuf = Buffer.from(await zipRes.arrayBuffer());
    const csvText = extractFirstFileFromZip(zipBuf);
    const lines = csvText.split(/\r?\n/);

    const indiaEvents: GdeltEvent[] = [];
    const globalEvents: GdeltEvent[] = [];
    const seenCoords = new Set<string>();

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const cols = line.split("\t");
      if (cols.length < 61) continue;

      const lat = Number(cols[56]);
      const lon = Number(cols[57]);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) continue;

      const place = cols[52] || "Global Location";
      const countryCode = cols[53] || "";
      const coordKey = `${lon.toFixed(2)},${lat.toFixed(2)}`;
      if (seenCoords.has(coordKey)) continue;
      seenCoords.add(coordKey);

      const ev: GdeltEvent = {
        id: `gd-${cols[0] || i}`,
        place,
        countryCode,
        coords: [Number(lon.toFixed(3)), Number(lat.toFixed(3))],
        goldstein: Number((Number(cols[30]) || 0).toFixed(1)),
        avgTone: Number((Number(cols[34]) || 0).toFixed(1)),
        actor1: cols[6] || cols[5] || "Report",
        actor2: cols[16] || cols[15] || "",
        sourceUrl: cols[60] || "https://www.gdeltproject.org/",
        dateStr: cols[1] || "",
      };

      if (countryCode === "IN" || place.toLowerCase().includes("india")) {
        indiaEvents.push(ev);
      } else {
        globalEvents.push(ev);
      }
    }

    const combined = [...indiaEvents, ...globalEvents].slice(0, 600);
    cache = {
      ts: Date.now(),
      events: combined,
      totalParsed: indiaEvents.length + globalEvents.length,
      source: "gdelt-v2-live",
    };

    return NextResponse.json({
      events: combined,
      totalParsed: cache.totalParsed,
      source: "gdelt-v2-live",
      updatedAt: new Date(cache.ts).toISOString(),
    });
  } catch {
    return NextResponse.json({
      events: FALLBACK_GDELT,
      totalParsed: FALLBACK_GDELT.length,
      source: "fallback",
      updatedAt: new Date().toISOString(),
    });
  }
}
