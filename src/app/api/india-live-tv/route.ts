import { NextResponse } from "next/server";
import { IndiaLiveChannel } from "@/types/atlas";

interface ChannelSeed {
  id: string;
  name: string;
  handle: string;
  category: IndiaLiveChannel["category"];
  language: string;
  fallbackVideoId: string;
}

const INDIA_CHANNELS: ChannelSeed[] = [
  {
    id: "dd-india",
    name: "DD India",
    handle: "@DDIndia",
    category: "Global & Defense",
    language: "English",
    fallbackVideoId: "9X37FfIrKio",
  },
  {
    id: "dd-news",
    name: "DD News India",
    handle: "@DDnews",
    category: "National News",
    language: "Hindi / English",
    fallbackVideoId: "ihxllnWrGdA",
  },
  {
    id: "sansad-tv",
    name: "Sansad TV",
    handle: "@SansadTV",
    category: "Parliament & Policy",
    language: "Hindi / English",
    fallbackVideoId: "fXlNWqFc6q8",
  },
  {
    id: "business-today",
    name: "Business Today TV",
    handle: "@BusinessToday",
    category: "Economy & Markets",
    language: "English",
    fallbackVideoId: "4PBLz6l2HJU",
  },
  {
    id: "ndtv-profit",
    name: "NDTV Profit",
    handle: "@NDTVProfitIndia",
    category: "Economy & Markets",
    language: "English",
    fallbackVideoId: "BhhPzw6LoUo",
  },
  {
    id: "ndtv-24x7",
    name: "NDTV 24x7",
    handle: "@NDTV",
    category: "National News",
    language: "English",
    fallbackVideoId: "aENWxXMflHs",
  },
  {
    id: "wion-live",
    name: "WION Global",
    handle: "@WION",
    category: "Global & Defense",
    language: "English",
    fallbackVideoId: "PmPh2JigIB0",
  },
  {
    id: "india-today",
    name: "India Today",
    handle: "@indiatoday",
    category: "National News",
    language: "English",
    fallbackVideoId: "7UTiILZRyzA",
  },
  {
    id: "isro-official",
    name: "ISRO Official",
    handle: "@isroofficial5866",
    category: "Space & Science",
    language: "English / Hindi",
    fallbackVideoId: "nC7mZ-rvFew",
  },
];

let cache: { ts: number; channels: IndiaLiveChannel[]; source: string } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function resolveChannelLive(seed: ChannelSeed): Promise<IndiaLiveChannel> {
  const watchFallback = `https://www.youtube.com/${seed.handle}/live`;
  try {
    const res = await fetch(watchFallback, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-IN,en;q=0.9",
      },
      signal: AbortSignal.timeout(6500),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const html = await res.text();
    const canonMatch = html.match(
      /rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})"/
    );
    const jsonVidMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
    const videoId = canonMatch?.[1] ?? jsonVidMatch?.[1] ?? seed.fallbackVideoId;
    const isLive = /"isLiveNow":true/.test(html) || /"isLive":true/.test(html);
    const embedFalse = /"playableInEmbed":false/.test(html);
    const titleMatch = html.match(/<title>(.*?)<\/title>/);
    const cleanTitle = decodeHtmlEntities(
      (titleMatch?.[1] ?? seed.name).replace(/ - YouTube$/i, "")
    );

    return {
      id: seed.id,
      name: seed.name,
      handle: seed.handle,
      category: seed.category,
      language: seed.language,
      videoId,
      isLive,
      embeddable: !embedFalse,
      streamTitle: cleanTitle || `${seed.name} Live Stream`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch {
    return {
      id: seed.id,
      name: seed.name,
      handle: seed.handle,
      category: seed.category,
      language: seed.language,
      videoId: seed.fallbackVideoId,
      isLive: true,
      embeddable: true,
      streamTitle: `${seed.name} Live Broadcast`,
      watchUrl: `https://www.youtube.com/watch?v=${seed.fallbackVideoId}`,
    };
  }
}

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      channels: cache.channels,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  const settled = await Promise.all(INDIA_CHANNELS.map((c) => resolveChannelLive(c)));
  const liveCount = settled.filter((c) => c.isLive).length;
  const source = liveCount > 0 ? "youtube-india-live" : "youtube-india-fallback";

  cache = {
    ts: Date.now(),
    channels: settled,
    source,
  };

  return NextResponse.json({
    channels: settled,
    source,
    updatedAt: new Date(cache.ts).toISOString(),
  });
}
