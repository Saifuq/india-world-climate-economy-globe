import { NextRequest, NextResponse } from "next/server";

const styleCache = new Map<string, { ts: number; json: Record<string, unknown> }>();
const STYLE_TTL_MS = 6 * 60 * 60 * 1000;

function buildEsriRasterStyle(
  name: string,
  baseTiles: string[],
  labelTiles?: string[],
  attribution = "Tiles © Esri | Built by Saifuddin Farooqui"
): Record<string, unknown> {
  const sources: Record<string, unknown> = {
    "esri-base": {
      type: "raster",
      tiles: baseTiles,
      tileSize: 256,
      attribution,
    },
  };
  const layers: Record<string, unknown>[] = [
    {
      id: "bg-white",
      type: "background",
      paint: { "background-color": "#f8fafc" },
    },
    {
      id: "esri-base-layer",
      type: "raster",
      source: "esri-base",
    },
  ];

  if (labelTiles) {
    sources["esri-labels"] = {
      type: "raster",
      tiles: labelTiles,
      tileSize: 256,
    };
    layers.push({
      id: "esri-labels-layer",
      type: "raster",
      source: "esri-labels",
      paint: { "raster-opacity": 0.92 },
    });
  }

  return {
    version: 8,
    name,
    projection: { type: "globe" },
    sky: {
      "sky-color": "#f1f5f9",
      "horizon-color": "#e2e8f0",
      "fog-color": "#ffffff",
      "sky-horizon-blend": 0.45,
      "atmosphere-blend": 0.3,
    },
    sources,
    layers,
  };
}

export async function GET(req: NextRequest) {
  const theme = req.nextUrl.searchParams.get("theme") ?? "positron";

  if (theme === "relief") {
    return NextResponse.json(
      buildEsriRasterStyle(
        "World Topographic Relief Globe",
        [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
        ]
      )
    );
  }

  if (theme === "satellite") {
    return NextResponse.json(
      buildEsriRasterStyle(
        "World Satellite Globe",
        [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        ]
      )
    );
  }

  const cached = styleCache.get("positron");
  if (cached && Date.now() - cached.ts < STYLE_TTL_MS) {
    return NextResponse.json(cached.json);
  }

  try {
    const res = await fetch("https://tiles.openfreemap.org/styles/positron", {
      signal: AbortSignal.timeout(7000),
      headers: { "User-Agent": "Saifuddin-India-World-Globe/1.0" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`OpenFreeMap HTTP ${res.status}`);
    const style = (await res.json()) as Record<string, unknown>;

    const enhanced = {
      ...style,
      projection: { type: "globe" },
      sky: {
        "sky-color": "#f1f5f9",
        "horizon-color": "#e2e8f0",
        "fog-color": "#ffffff",
        "sky-horizon-blend": 0.45,
        "atmosphere-blend": 0.3,
      },
    };

    styleCache.set("positron", { ts: Date.now(), json: enhanced });
    return NextResponse.json(enhanced);
  } catch {
    return NextResponse.json(
      buildEsriRasterStyle(
        "World Light Gray Globe",
        [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        ],
        [
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
        ]
      )
    );
  }
}
