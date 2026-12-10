import { NextRequest, NextResponse } from "next/server";

let resolvedDate: { dateStr: string; ts: number } | null = null;
const DATE_TTL_MS = 6 * 60 * 60 * 1000;

async function getValidGibsDate(): Promise<string> {
  if (resolvedDate && Date.now() - resolvedDate.ts < DATE_TTL_MS) {
    return resolvedDate.dateStr;
  }
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const candidates = [yesterday, "2025-12-08"];

  for (const d of candidates) {
    try {
      const probe = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/${d}/GoogleMapsCompatible_Level9/4/6/11.jpg`;
      const res = await fetch(probe, {
        signal: AbortSignal.timeout(5000),
        headers: { "User-Agent": "Saif-India-Atlas-Tiles/1.0" },
      });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        if (buf.byteLength > 3000) {
          resolvedDate = { dateStr: d, ts: Date.now() };
          return d;
        }
      }
    } catch {
      // Check fallback date
    }
  }
  resolvedDate = { dateStr: "2025-12-08", ts: Date.now() };
  return "2025-12-08";
}

export async function GET(req: NextRequest) {
  const z = Number(req.nextUrl.searchParams.get("z") ?? "4");
  const x = Number(req.nextUrl.searchParams.get("x") ?? "11");
  const y = Number(req.nextUrl.searchParams.get("y") ?? "6");

  if (!Number.isInteger(z) || !Number.isInteger(x) || !Number.isInteger(y) || z < 1 || z > 9) {
    return new NextResponse(null, { status: 400 });
  }

  const dateStr = await getValidGibsDate();
  const tileUrl = `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/${dateStr}/GoogleMapsCompatible_Level9/${z}/${y}/${x}.jpg`;

  try {
    const res = await fetch(tileUrl, {
      signal: AbortSignal.timeout(7000),
      headers: { "User-Agent": "Saif-India-Atlas-Tiles/1.0" },
    });
    if (!res.ok) {
      return new NextResponse(null, { status: 404 });
    }
    const bytes = await res.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=21600",
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
