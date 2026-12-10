import { NewsItem } from "@/types/atlas";

interface GeoAnchor {
  keywords: string[];
  locationName: string;
  coords: [number, number];
}

const INDIA_GEO_ANCHORS: GeoAnchor[] = [
  { keywords: ["mumbai", "maharashtra", "jnpt", "vadhavan", "pune", "nagpur", "konkan"], locationName: "Mumbai / Maharashtra", coords: [72.88, 19.07] },
  { keywords: ["delhi", "ncr", "new delhi", "yamuna", "noida", "gurugram", "rbi governor", "ministry of finance"], locationName: "New Delhi NCR", coords: [77.21, 28.61] },
  { keywords: ["gujarat", "ahmedabad", "surat", "kutch", "khavda", "mundra", "kandla", "dholera", "gift city"], locationName: "Gujarat", coords: [72.57, 23.02] },
  { keywords: ["tamil nadu", "chennai", "tuticorin", "coimbatore", "hosur", "ennore", "cauvery"], locationName: "Chennai / Tamil Nadu", coords: [80.27, 13.08] },
  { keywords: ["karnataka", "bengaluru", "bangalore", "mangalore", "pavagada", "tumakuru"], locationName: "Bengaluru / Karnataka", coords: [77.59, 12.97] },
  { keywords: ["kerala", "kochi", "vizhinjam", "thiruvananthapuram", "wayanad", "idukki"], locationName: "Kerala", coords: [76.27, 9.93] },
  { keywords: ["odisha", "bhubaneswar", "paradip", "puri", "hirakud", "cuttack", "chilika"], locationName: "Odisha Coast", coords: [85.83, 20.29] },
  { keywords: ["west bengal", "kolkata", "sundarbans", "haldia", "digha", "darjeeling"], locationName: "Kolkata / West Bengal", coords: [88.36, 22.57] },
  { keywords: ["andhra", "visakhapatnam", "vizag", "amaravati", "kakinada", "godavari", "tirupati"], locationName: "Andhra Pradesh", coords: [83.22, 17.69] },
  { keywords: ["telangana", "hyderabad", "warangal", "kaleshwaram"], locationName: "Hyderabad / Telangana", coords: [78.48, 17.38] },
  { keywords: ["assam", "guwahati", "brahmaputra", "northeast", "manipur", "arunachal", "sikkim", "meghalaya"], locationName: "Assam / Northeast", coords: [91.74, 26.14] },
  { keywords: ["uttarakhand", "joshimath", "dehradun", "tehri", "himalaya", "glacier", "himachal", "shimla"], locationName: "Himalayan Belt", coords: [79.02, 30.07] },
  { keywords: ["ladakh", "leh", "kashmir", "srinagar", "chenab"], locationName: "Jammu, Kashmir & Ladakh", coords: [76.5, 34.1] },
  { keywords: ["rajasthan", "jaipur", "bhadla", "jaisalmer", "jodhpur", "thar"], locationName: "Rajasthan", coords: [74.22, 27.02] },
  { keywords: ["uttar pradesh", "lucknow", "varanasi", "kanpur", "prayagraj", "jewar", "ayodhya"], locationName: "Uttar Pradesh", coords: [80.95, 26.85] },
  { keywords: ["bihar", "patna", "kosi", "gandak"], locationName: "Bihar", coords: [85.14, 25.59] },
  { keywords: ["madhya pradesh", "bhopal", "indore", "rewa", "narmada", "omkareshwar"], locationName: "Madhya Pradesh", coords: [77.41, 23.26] },
  { keywords: ["punjab", "chandigarh", "ludhiana", "amritsar", "sutlej", "haryana"], locationName: "Punjab & Haryana", coords: [76.09, 30.73] },
  { keywords: ["jharkhand", "ranchi", "jamshedpur", "chhattisgarh", "raipur"], locationName: "Eastern Mineral Belt", coords: [84.3, 22.8] },
  { keywords: ["bay of bengal", "cyclone", "andaman", "nicobar"], locationName: "Bay of Bengal / Andaman", coords: [89.5, 13.5] },
  { keywords: ["arabian sea", "lakshadweep", "goa", "konkan"], locationName: "Arabian Sea Coast", coords: [71.5, 15.5] },
];

export function classifyNewsCategory(text: string): NewsItem["category"] {
  const lower = text.toLowerCase();
  if (
    /(solar|wind|hydrogen|power|grid|renewable|nuclear|battery|ev |electric vehicle|coal|electricity|gw|mw)/.test(
      lower
    )
  ) {
    return "ENERGY";
  }
  if (
    /(monsoon|rain|flood|cyclone|heatwave|climate|emission|aqi|pollution|drought|glacier|earthquake|imd|river|reservoir|landslide)/.test(
      lower
    )
  ) {
    return "CLIMATE";
  }
  if (
    /(port|highway|railway|freight|corridor|airport|cable|metro|logistics|sagarmala|gati shakti|bridge|tunnel|waterway)/.test(
      lower
    )
  ) {
    return "INFRASTRUCTURE";
  }
  return "ECONOMY";
}

export function geoparseIndiaHeadline(text: string): {
  locationName: string;
  coords: [number, number];
} {
  const lower = text.toLowerCase();
  for (const anchor of INDIA_GEO_ANCHORS) {
    if (anchor.keywords.some((kw) => lower.includes(kw))) {
      return {
        locationName: anchor.locationName,
        coords: anchor.coords,
      };
    }
  }
  return {
    locationName: "Pan-India Macro",
    coords: [78.96, 21.59],
  };
}
