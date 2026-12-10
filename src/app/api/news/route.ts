import { NextResponse } from "next/server";
import { classifyNewsCategory, geoparseIndiaHeadline } from "@/lib/geoparse";
import { NewsItem } from "@/types/atlas";

let cache: { ts: number; items: NewsItem[]; source: string } | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000;

const RSS_FEEDS: { name: string; url: string }[] = [
  {
    name: "Economic Times Economy",
    url: "https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms",
  },
  {
    name: "Down To Earth Climate",
    url: "https://www.downtoearth.org.in/rss/climate-change",
  },
  {
    name: "ReliefWeb India Disasters",
    url: "https://reliefweb.int/updates/rss.xml?advanced-search=%28C119%29",
  },
  {
    name: "Livemint Economy",
    url: "https://www.livemint.com/rss/economy",
  },
];

const FALLBACK_NEWS: NewsItem[] = [
  {
    id: "fb-news-1",
    title: "Vadhavan Deepwater Port & WDFC Spur Advance Western Maritime Capacity",
    source: "India Infra Monitor",
    publishedAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    link: "https://sagarmala.gov.in/",
    category: "INFRASTRUCTURE",
    locationName: "Mumbai / Maharashtra",
    coords: [72.88, 19.07],
    summary: "Deep-draft 20m terminal and Western Dedicated Freight Corridor rail integration expand container handling.",
  },
  {
    id: "fb-news-2",
    title: "Khavda Hybrid Renewable Park & Gujarat Green Hydrogen Corridor Scale Utility Output",
    source: "MNRE Dispatch",
    publishedAt: new Date(Date.now() - 1000 * 60 * 80).toISOString(),
    link: "https://mnre.gov.in/",
    category: "ENERGY",
    locationName: "Gujarat",
    coords: [69.75, 24.06],
    summary: "Grid transmission corridors evacuate daytime Kutch solar-wind hybrid capacity into Western Industrial Grid.",
  },
  {
    id: "fb-news-3",
    title: "IMD Tracks Bay of Bengal Wind Shear & Coastal Rainfall Surge Over Odisha-Andhra Belt",
    source: "Climate Watch",
    publishedAt: new Date(Date.now() - 1000 * 60 * 125).toISOString(),
    link: "https://mausam.imd.gov.in/",
    category: "CLIMATE",
    locationName: "Odisha Coast",
    coords: [85.83, 20.29],
    summary: "Early warning telemetry active across Paradip, Visakhapatnam and coastal river catchments.",
  },
  {
    id: "fb-news-4",
    title: "Chennai-Bengaluru Industrial Corridor & Hosur EV Cluster Lead Southern Exports",
    source: "Macro Analytics",
    publishedAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    link: "https://www.nicdc.in/",
    category: "ECONOMY",
    locationName: "Chennai / Tamil Nadu",
    coords: [80.27, 13.08],
    summary: "Electronics assembly, EV powertrains and SaaS capability centers propel southern GSDP growth.",
  },
  {
    id: "fb-news-5",
    title: "Brahmaputra NW-2 & Jagiroad Semiconductor Hub Anchor Northeast Development",
    source: "Regional Dev Desk",
    publishedAt: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    link: "https://mdoner.gov.in/",
    category: "ECONOMY",
    locationName: "Assam / Northeast",
    coords: [91.74, 26.14],
    summary: "Multimodal river freight and advanced OSAT electronics assembly drive industrial diversification in Assam.",
  },
];

function stripCdataAndTags(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? stripCdataAndTags(match[1]) : "";
}

function parseRssItems(xml: string, sourceName: string): NewsItem[] {
  const itemBlocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  const parsed: NewsItem[] = [];

  for (let idx = 0; idx < Math.min(itemBlocks.length, 8); idx++) {
    const block = itemBlocks[idx];
    const title = extractTag(block, "title");
    if (!title || title.length < 12) continue;

    const link = extractTag(block, "link") || "#";
    const pubDate = extractTag(block, "pubDate");
    const description = extractTag(block, "description").slice(0, 180);
    const combinedText = `${title} ${description}`;
    const geo = geoparseIndiaHeadline(combinedText);
    const category = classifyNewsCategory(combinedText);

    const parsedDate = pubDate ? new Date(pubDate) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    parsed.push({
      id: `${sourceName}-${idx}-${title.slice(0, 16)}`,
      title,
      source: sourceName,
      publishedAt,
      link,
      category,
      locationName: geo.locationName,
      coords: geo.coords,
      summary: description || `${geo.locationName} regional ${category.toLowerCase()} dispatch.`,
    });
  }
  return parsed;
}

export async function GET() {
  if (cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return NextResponse.json({
      items: cache.items,
      source: cache.source,
      updatedAt: new Date(cache.ts).toISOString(),
    });
  }

  const results = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const res = await fetch(feed.url, {
        signal: AbortSignal.timeout(6500),
        headers: { "User-Agent": "Saif-India-Atlas-Reader/1.0" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      return parseRssItems(xml, feed.name);
    })
  );

  const liveItems: NewsItem[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") {
      liveItems.push(...r.value);
    }
  }

  liveItems.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  const finalItems = liveItems.length >= 4 ? liveItems.slice(0, 24) : [...liveItems, ...FALLBACK_NEWS];
  const source = liveItems.length > 0 ? "rss-live" : "fallback";

  cache = { ts: Date.now(), items: finalItems, source };
  return NextResponse.json({
    items: finalItems,
    source,
    updatedAt: new Date(cache.ts).toISOString(),
  });
}
