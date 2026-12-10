import { NextRequest, NextResponse } from "next/server";
import { INDIAN_SATELLITE_FEEDS } from "@/data/indian-sat-feeds";

const IMD_MAP: Record<string, string> = {
  insat3d_ir1: "https://mausam.imd.gov.in/Satellite/3Dasiasec_ir1.jpg",
  insat3d_vis: "https://mausam.imd.gov.in/Satellite/3Dasiasec_vis.jpg",
  insat3d_wv: "https://mausam.imd.gov.in/Satellite/3Dasiasec_wv.jpg",
  insat3d_ctbt: "https://mausam.imd.gov.in/Satellite/3Dasiasec_ctbt.jpg",
  insat3dr_ir1: "https://mausam.imd.gov.in/Satellite/rswmo_ir1.jpg",
  insat3dr_vis: "https://mausam.imd.gov.in/Satellite/rswmo_vis.jpg",
  insat3dr_wv: "https://mausam.imd.gov.in/Satellite/rswmo_wv.jpg",
};

const NASA_LAYER_MAP: Record<string, string> = {
  viirs_india: "VIIRS_SNPP_CorrectedReflectance_TrueColor",
  modis_india: "MODIS_Terra_CorrectedReflectance_TrueColor",
};

const imageCache = new Map<string, { ts: number; bytes: ArrayBuffer; contentType: string }>();
const IMD_TTL_MS = 15 * 60 * 1000;
const NASA_TTL_MS = 6 * 60 * 60 * 1000;

async function fetchWorldviewSnapshot(layer: string): Promise<ArrayBuffer> {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const candidateDates = [yesterday, "2025-12-08"];

  for (const dateStr of candidateDates) {
    const url =
      `https://wvs.earthdata.nasa.gov/api/v1/snapshot?REQUEST=GetSnapshot` +
      `&TIME=${dateStr}&BBOX=6,66,37,98&CRS=EPSG:4326&LAYERS=${layer}` +
      `&FORMAT=image/jpeg&WIDTH=1600&HEIGHT=1550`;

    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(12000),
        headers: { "User-Agent": "Saif-India-Atlas-SatViewer/1.0" },
        cache: "no-store",
      });
      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      // Blank NASA placeholder images are ~6KB; genuine composite JPEGs exceed 30KB
      if (buf.byteLength > 25000) {
        return buf;
      }
    } catch {
      // Try next candidate date
    }
  }
  throw new Error("No valid NASA snapshot available");
}

export async function GET(req: NextRequest) {
  const channel = req.nextUrl.searchParams.get("channel");
  if (!channel) {
    return NextResponse.json({
      feeds: INDIAN_SATELLITE_FEEDS,
      updatedAt: new Date().toISOString(),
    });
  }

  const cached = imageCache.get(channel);
  const ttl = NASA_LAYER_MAP[channel] ? NASA_TTL_MS : IMD_TTL_MS;
  if (cached && Date.now() - cached.ts < ttl) {
    return new NextResponse(cached.bytes, {
      status: 200,
      headers: {
        "Content-Type": cached.contentType,
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  if (IMD_MAP[channel]) {
    try {
      const res = await fetch(IMD_MAP[channel], {
        signal: AbortSignal.timeout(25000),
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "image/jpeg,image/*;q=0.8",
        },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`IMD HTTP ${res.status}`);
      const bytes = await res.arrayBuffer();
      const contentType = res.headers.get("content-type") ?? "image/jpeg";
      imageCache.set(channel, { ts: Date.now(), bytes, contentType });
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=300",
        },
      });
    } catch {
      if (cached) {
        return new NextResponse(cached.bytes, {
          status: 200,
          headers: { "Content-Type": cached.contentType },
        });
      }
      return NextResponse.json({ error: "IMD feed temporarily unavailable" }, { status: 502 });
    }
  }

  if (NASA_LAYER_MAP[channel]) {
    try {
      const bytes = await fetchWorldviewSnapshot(NASA_LAYER_MAP[channel]);
      imageCache.set(channel, { ts: Date.now(), bytes, contentType: "image/jpeg" });
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "public, max-age=3600",
        },
      });
    } catch {
      return NextResponse.json({ error: "Optical snapshot temporarily unavailable" }, { status: 502 });
    }
  }

  return NextResponse.json({ error: "Unknown satellite channel" }, { status: 404 });
}
