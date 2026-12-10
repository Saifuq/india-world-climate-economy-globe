import { LayerDefinition, LayerId } from "@/types/atlas";

export const LAYER_DEFINITIONS: LayerDefinition[] = [
  // SURVEILLANCE
  {
    id: "cctv",
    label: "CCTV Cameras",
    shortLabel: "CCTV",
    category: "SURVEILLANCE",
    accent: "#0e7490",
    description: "Live public city traffic cameras (TfL, Singapore LTA) & Indian smart-city nodes",
    sourceLabel: "61,684 Network",
  },
  {
    id: "cctv_previews",
    label: "Live Previews",
    shortLabel: "Previews",
    category: "SURVEILLANCE",
    accent: "#0369a1",
    description: "Live camera snapshots, Indian satellite frames & ground sensor previews",
    sourceLabel: "Live Stream",
  },
  {
    id: "live_news",
    label: "Live News Feeds",
    shortLabel: "News",
    category: "SURVEILLANCE",
    accent: "#a16207",
    description: "Live Indian economy, climate & infrastructure news mapped by location",
    sourceLabel: "Live RSS",
  },

  // THREATS & INTEL
  {
    id: "nuclear_facilities",
    label: "Nuclear Facilities",
    shortLabel: "Nuclear",
    category: "THREATS_INTEL",
    accent: "#9333ea",
    description: "64 civil nuclear power plants & research reactors in India and worldwide",
    sourceLabel: "64 Facilities",
  },
  {
    id: "global_incidents",
    label: "Global Incidents",
    shortLabel: "Incidents",
    category: "THREATS_INTEL",
    accent: "#c2410c",
    description: "Live NASA EONET storms, wildfires, floods & regional incidents",
    sourceLabel: "NASA EONET",
  },
  {
    id: "live_alerts",
    label: "Live Alert Pins",
    shortLabel: "Alerts",
    category: "THREATS_INTEL",
    accent: "#dc2626",
    description: "Real-time combined GDACS, USGS & severe weather threshold alerts",
    sourceLabel: "GDACS + USGS",
  },
  {
    id: "gdelt_events",
    label: "GDELT Events",
    shortLabel: "GDELT",
    category: "THREATS_INTEL",
    accent: "#b45309",
    description: "Up to 600 real-time geocoded GDELT v2 events updated every 15 minutes",
    sourceLabel: "GDELT v2 Live",
  },
  {
    id: "earthquakes",
    label: "Seismic Earthquakes",
    shortLabel: "Quakes",
    category: "THREATS_INTEL",
    accent: "#b91c1c",
    description: "Live USGS seismic activity across Himalayas, India & world belts",
    sourceLabel: "USGS Live",
  },

  // ECONOMICS & TRANSPORT
  {
    id: "state_gdp",
    label: "State GSDP, Growth & SDG",
    shortLabel: "State GSDP",
    category: "ECONOMICS",
    accent: "#b45309",
    description: "36 Indian states & UTs colored by GSDP, growth, per-capita income or SDG",
    sourceLabel: "MOSPI / NITI",
  },
  {
    id: "econ_corridors",
    label: "Freight & Industrial Corridors",
    shortLabel: "Freight",
    category: "ECONOMICS",
    accent: "#d97706",
    description: "WDFC, EDFC, DMIC, CBIC, VCIC & animated freight rail markers",
    sourceLabel: "NICDC / DFCCIL",
  },
  {
    id: "transport_network",
    label: "Transport: Expressways, HSR & Metros",
    shortLabel: "Transport",
    category: "ECONOMICS",
    accent: "#1d4ed8",
    description: "Mumbai–Ahmedabad HSR, Delhi–Mumbai Expressway, Samruddhi & Metro hubs",
    sourceLabel: "NHAI / Metro",
  },
  {
    id: "energy_grid",
    label: "Solar Parks, Wind & Hydrogen",
    shortLabel: "Energy",
    category: "ECONOMICS",
    accent: "#047857",
    description: "Utility solar parks, wind clusters, Green Hydrogen & live irradiance",
    sourceLabel: "MNRE + Solar",
  },

  // NATURAL RESOURCES
  {
    id: "resources_minerals",
    label: "Critical Minerals, Ore & Oil/Gas",
    shortLabel: "Minerals",
    category: "RESOURCES",
    accent: "#7c2d12",
    description: "Lithium, rare earths, copper, iron ore, bauxite & offshore gas",
    sourceLabel: "GSI / IBM",
  },
  {
    id: "agri_forestry",
    label: "Agricultural & Bio-Resource Belts",
    shortLabel: "Agriculture",
    category: "RESOURCES",
    accent: "#15803d",
    description: "Food-grain granaries, pulses, cotton/ethanol & bamboo bio-economy",
    sourceLabel: "ICAR Zones",
  },

  // CLIMATE & ATMOSPHERE
  {
    id: "wind_controls",
    label: "Wind Streamlines & Monsoon",
    shortLabel: "Wind",
    category: "CLIMATE",
    accent: "#0f766e",
    description: "Live 10m wind streamlines, coastal gusts & monsoon shear vectors",
    sourceLabel: "Open-Meteo",
  },
  {
    id: "rain_controls",
    label: "Rainfall & 24h Forecast",
    shortLabel: "Rain",
    category: "CLIMATE",
    accent: "#0369a1",
    description: "Live precipitation cells & 24-hour forecast scrubber",
    sourceLabel: "Open-Meteo",
  },
  {
    id: "day_night",
    label: "Day / Night Sunlight Boundary",
    shortLabel: "Day/Night",
    category: "CLIMATE",
    accent: "#1d4ed8",
    description: "Real-time astronomical twilight boundary across the globe",
    sourceLabel: "Solar Ephemeris",
  },
  {
    id: "heat_aqi",
    label: "Surface Heat & Air Quality",
    shortLabel: "Heat/AQI",
    category: "CLIMATE",
    accent: "#be123c",
    description: "Live temperature, heat index, PM2.5 & US AQI across stations",
    sourceLabel: "Open-Meteo Air",
  },
  {
    id: "monsoon_basins",
    label: "River Basins & Reservoirs",
    shortLabel: "Basins",
    category: "CLIMATE",
    accent: "#0284c7",
    description: "Major river basins, strategic dams, irrigation & hydro MW",
    sourceLabel: "CWC Mesh",
  },

  // MARITIME, SPACE & SATELLITES
  {
    id: "maritime",
    label: "Indian Ports & Sea Trade",
    shortLabel: "Maritime",
    category: "MARITIME",
    accent: "#0369a1",
    description: "14 major & deepwater ports, cargo throughput & animated sea lanes",
    sourceLabel: "Sagarmala",
  },
  {
    id: "cables",
    label: "Subsea Fiber Cables",
    shortLabel: "Cables",
    category: "MARITIME",
    accent: "#6d28d9",
    description: "Mumbai, Chennai & Kochi subsea cables powering digital trade",
    sourceLabel: "Subsea Grid",
  },
  {
    id: "sdk_sea",
    label: "IMEC & Inland Waterways",
    shortLabel: "Sea Routes",
    category: "MARITIME",
    accent: "#0e7490",
    description: "IMEC sea leg, Chennai-Vladivostok & NW-1/NW-2 waterways",
    sourceLabel: "Trade Lattice",
  },
  {
    id: "sdk_air",
    label: "UDAN & Air Cargo Routes",
    shortLabel: "Air Cargo",
    category: "MARITIME",
    accent: "#4338ca",
    description: "Regional UDAN connectivity, air freight trunks & flight arcs",
    sourceLabel: "AAI Air Grid",
  },
  {
    id: "sdk_naval",
    label: "Offshore Energy & Ocean Buoys",
    shortLabel: "Offshore",
    category: "MARITIME",
    accent: "#0f766e",
    description: "Mumbai High, KG-D6 basin, Gulf of Mannar wind & IOR buoys",
    sourceLabel: "IOR Maritime",
  },
  {
    id: "satellites",
    label: "ISRO & EO Satellites (SGP4)",
    shortLabel: "Satellites",
    category: "MARITIME",
    accent: "#7e22ce",
    description: "Live SGP4 orbits for INSAT, Cartosat, Oceansat & NavIC",
    sourceLabel: "CelesTrak",
  },
  {
    id: "sat_imagery",
    label: "Indian Satellite Earth Overlay",
    shortLabel: "Sat Overlay",
    category: "MARITIME",
    accent: "#0284c7",
    description: "True-color satellite reflectance tiles overlaid across India",
    sourceLabel: "IMD / EOSDIS",
  },
];

export const ALL_LAYER_IDS: LayerId[] = LAYER_DEFINITIONS.map((l) => l.id);

export const DEFAULT_ACTIVE_LAYERS: LayerId[] = [
  "state_gdp",
  "econ_corridors",
  "transport_network",
  "energy_grid",
  "resources_minerals",
  "agri_forestry",
  "maritime",
  "satellites",
  "sat_imagery",
  "nuclear_facilities",
  "earthquakes",
  "global_incidents",
  "live_alerts",
  "gdelt_events",
  "day_night",
  "cables",
  "wind_controls",
  "rain_controls",
  "live_news",
  "cctv",
  "cctv_previews",
];

export const PRESET_PROFILES: {
  id: string;
  label: string;
  layers: LayerId[];
}[] = [
  {
    id: "INDIA_OVERVIEW",
    label: "India Overview",
    layers: DEFAULT_ACTIVE_LAYERS,
  },
  {
    id: "CLASSIC_MULTI_LAYER",
    label: "Classic 14-Layer",
    layers: [
      "maritime",
      "satellites",
      "cctv",
      "cctv_previews",
      "live_news",
      "earthquakes",
      "global_incidents",
      "day_night",
      "cables",
      "sdk_sea",
      "sdk_air",
      "sdk_naval",
      "wind_controls",
      "rain_controls",
    ],
  },
  {
    id: "THREATS_SURVEILLANCE",
    label: "Intel & CCTV",
    layers: [
      "cctv",
      "cctv_previews",
      "live_news",
      "nuclear_facilities",
      "global_incidents",
      "live_alerts",
      "gdelt_events",
      "earthquakes",
    ],
  },
  {
    id: "ECONOMICS_TRANSPORT",
    label: "Econ & Transport",
    layers: [
      "state_gdp",
      "econ_corridors",
      "transport_network",
      "energy_grid",
      "maritime",
      "cables",
      "sdk_sea",
      "sdk_air",
      "live_news",
    ],
  },
  {
    id: "RESOURCES_PRODUCTION",
    label: "Resources & Minerals",
    layers: [
      "resources_minerals",
      "agri_forestry",
      "energy_grid",
      "monsoon_basins",
      "state_gdp",
      "transport_network",
    ],
  },
  {
    id: "FULL_SPECTRUM",
    label: "All Layers",
    layers: ALL_LAYER_IDS,
  },
];

export function parseLayersFromQuery(param: string | null): LayerId[] {
  if (!param) return DEFAULT_ACTIVE_LAYERS;
  const validSet = new Set<string>(ALL_LAYER_IDS);
  const parsed = param
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is LayerId => validSet.has(s));
  return parsed.length > 0 ? Array.from(new Set(parsed)) : DEFAULT_ACTIVE_LAYERS;
}

export function serializeLayersToQuery(layers: LayerId[]): string {
  return layers.join(",");
}
