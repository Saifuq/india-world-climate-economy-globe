export type LayerId =
  | "maritime"
  | "satellites"
  | "sat_imagery"
  | "cctv"
  | "cctv_previews"
  | "live_news"
  | "earthquakes"
  | "global_incidents"
  | "nuclear_facilities"
  | "live_alerts"
  | "gdelt_events"
  | "transport_network"
  | "day_night"
  | "cables"
  | "sdk_sea"
  | "sdk_air"
  | "sdk_naval"
  | "wind_controls"
  | "rain_controls"
  | "econ_corridors"
  | "state_gdp"
  | "energy_grid"
  | "heat_aqi"
  | "monsoon_basins"
  | "resources_minerals"
  | "agri_forestry";

export interface IndianSatelliteFeed {
  id: string;
  title: string;
  satellite: string;
  agency: string;
  band: string;
  description: string;
  imageUrl: string;
  sourcePage: string;
}

export type LayerCategory =
  | "SURVEILLANCE"
  | "THREATS_INTEL"
  | "ECONOMICS"
  | "RESOURCES"
  | "CLIMATE"
  | "MARITIME";

export type StateChoroplethMetric =
  | "gsdpLakhCr"
  | "growthPct"
  | "perCapitaInr"
  | "renewableGw"
  | "sdgScore";

export interface LayerDefinition {
  id: LayerId;
  label: string;
  shortLabel: string;
  category: LayerCategory;
  accent: string;
  description: string;
  sourceLabel: string;
}

export interface StateMetric {
  id: string;
  name: string;
  geoName?: string;
  code: string;
  region: "North" | "West" | "South" | "East" | "Central" | "Northeast" | "Islands";
  coords: [number, number];
  gsdpLakhCr: number;
  growthPct: number;
  perCapitaInr: number;
  renewableGw: number;
  manufacturingSharePct: number;
  urbanizationPct: number;
  sdgScore: number;
  climateRisk: "Low" | "Moderate" | "Elevated" | "High";
  primaryHazard: string;
  keySectors: string[];
  flagshipProjects: string[];
  summary: string;
}

export interface PortNode {
  id: string;
  name: string;
  state: string;
  coast: "West Coast" | "East Coast" | "Islands";
  coords: [number, number];
  throughputMmt: number;
  teuMillion: number;
  draftMeters: number;
  portType: "Major Port" | "Private / Deepwater" | "Transshipment Hub";
  corridorLink: string;
  sagarmalaProject: string;
}

export interface CorridorLine {
  id: string;
  name: string;
  code: string;
  domain: "econ_corridors" | "sdk_sea" | "sdk_air" | "sdk_naval";
  category: string;
  lengthKm: number;
  status: "Operational" | "Under Construction" | "Strategic Route";
  investmentBnUsd?: number;
  keyNodes: string[];
  description: string;
  coordinates: [number, number][];
}

export interface SubseaCable {
  id: string;
  name: string;
  capacityTbps: number;
  lengthKm: number;
  year: number;
  landingCities: string[];
  description: string;
  coordinates: [number, number][];
}

export interface CableLandingStation {
  id: string;
  city: string;
  state: string;
  coords: [number, number];
  cableCount: number;
  cables: string[];
  dcCapacityMw: number;
}

export interface EnergyAsset {
  id: string;
  name: string;
  state: string;
  type: "Solar Park" | "Wind Cluster" | "Green Hydrogen" | "Hydro" | "Nuclear";
  capacityMw: number;
  coords: [number, number];
  status: "Operational" | "Expanding" | "Commissioning";
  developer: string;
}

export interface RiverBasin {
  id: string;
  name: string;
  river: string;
  damName: string;
  state: string;
  coords: [number, number];
  hydroMw: number;
  irrigationLakhHa: number;
  catchmentSqKm: number;
  monsoonDependency: "High" | "Moderate" | "Glacial + Monsoon";
  path: [number, number][];
}

export interface ObservationNode {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  sensorType:
    | "HYDRO_GAUGE"
    | "PORT_OPS"
    | "SOLAR_GRID"
    | "HIMALAYA_GEO"
    | "URBAN_AIR"
    | "COASTAL_MET";
  coords: [number, number];
  elevationM: number;
  corridor: string;
  focusMetric: string;
}

export interface WeatherStation {
  id: string;
  name: string;
  state: string;
  role: "Metro" | "Port" | "Energy" | "Basin" | "Mountain" | "Ocean";
  coords: [number, number];
  temperatureC: number;
  apparentTempC: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  windGustsKmh: number;
  rainMm: number;
  precipProbPct: number;
  cloudCoverPct: number;
  solarRadiationWm2: number;
  pm25: number;
  usAqi: number;
  hourlyRain: number[];
  hourlyWind: number[];
  hourlyTimes: string[];
}

export interface EarthquakeEvent {
  id: string;
  title: string;
  place: string;
  magnitude: number;
  depthKm: number;
  timeIso: string;
  coords: [number, number];
  url: string;
  seismicZoneHint: string;
}

export interface IncidentEvent {
  id: string;
  title: string;
  category: string;
  dateIso: string;
  coords: [number, number];
  sourceUrl: string;
  severity: "Advisory" | "Watch" | "Alert";
  region: string;
  isLive: boolean;
}

export interface OmmSatelliteRecord {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  EPHEMERIS_TYPE?: number;
  CLASSIFICATION_TYPE?: string;
  NORAD_CAT_ID: number;
  ELEMENT_SET_NO?: number;
  REV_AT_EPOCH?: number;
  BSTAR: number;
  MEAN_MOTION_DOT: number;
  MEAN_MOTION_DDOT?: number;
  missionRole?: string;
  agency?: string;
}

export interface PropagatedSatellite {
  noradId: number;
  name: string;
  agency: string;
  missionRole: string;
  coords: [number, number];
  altitudeKm: number;
  velocityKmS: number;
  overIndia: boolean;
  trackSegments: [number, number][][];
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  publishedAt: string;
  link: string;
  category: "CLIMATE" | "ECONOMY" | "INFRASTRUCTURE" | "ENERGY";
  locationName: string;
  coords: [number, number];
  summary: string;
}

export type BasemapTheme = "positron" | "relief" | "satellite";

export interface WorldCityMetric {
  id: string;
  city: string;
  country: string;
  coords: [number, number];
  gdpTrillionUsd: number;
  growthPct: number;
  cleanSharePct: number;
  tradeRole: string;
  temperatureC: number;
  windSpeedKmh: number;
  rainMm: number;
}

export interface PredictionReport {
  headline: string;
  horizonHours: number;
  solarCapacityFactorPct: number;
  projectedRenewableMwh24h: number;
  monsoonFloodRiskScore: number;
  portLogisticsRiskScore: number;
  heatStressIndexScore: number;
  stateGrowthOutlook: string;
  climateSummary: string;
  productionImpact: string;
  recommendedAction: string;
  aiNarrative?: string;
  mode: "quantitative-model" | "quantitative-plus-ai";
}

export interface ResourceNode {
  id: string;
  name: string;
  state: string;
  resourceCategory:
    | "Critical Minerals"
    | "Metals & Ore"
    | "Energy Reserves"
    | "Agriculture & Forestry";
  commodity: string;
  estimate: string;
  industrialRole: string;
  coords: [number, number];
  summary: string;
}

export interface NuclearFacility {
  id: string;
  name: string;
  country: string;
  coords: [number, number];
  capacityMw: number;
  status: "Operational" | "Under Construction" | "Research";
  type: string;
}

export interface TransportNode {
  id: string;
  name: string;
  city: string;
  state: string;
  mode: "Metro Rail" | "High-Speed Rail" | "Expressway Hub";
  networkKm: number;
  dailyRidership: string;
  coords: [number, number];
  summary: string;
}

export interface CctvCamera {
  id: string;
  name: string;
  city: string;
  country: string;
  coords: [number, number];
  imageUrl?: string;
  videoUrl?: string;
  source: "TfL JamCam" | "Singapore LTA" | "India Smart City";
  status: "Online" | "Telemetry";
  corridor: string;
}

export interface GdeltEvent {
  id: string;
  place: string;
  countryCode: string;
  coords: [number, number];
  goldstein: number;
  avgTone: number;
  actor1: string;
  actor2: string;
  sourceUrl: string;
  dateStr: string;
}

export interface LiveAlertPin {
  id: string;
  title: string;
  source: "USGS" | "GDACS" | "Open-Meteo" | "EONET";
  severity: "Critical" | "High" | "Moderate";
  coords: [number, number];
  detail: string;
  url?: string;
}

export interface IndiaLiveChannel {
  id: string;
  name: string;
  handle: string;
  category: "National News" | "Parliament & Policy" | "Economy & Markets" | "Global & Defense" | "Space & Science";
  language: string;
  videoId: string;
  isLive: boolean;
  embeddable: boolean;
  streamTitle: string;
  watchUrl: string;
}

export interface IndustryAlertTrigger {
  id: string;
  domain: "SUPPLY_CHAIN" | "CLIMATE_GRID" | "SEISMIC" | "THREAT_INTEL";
  severity: "Critical" | "High" | "Watch";
  title: string;
  location: string;
  metricValue: string;
  actionHint: string;
}

export interface TelemetryLinkStatus {
  id: string;
  label: string;
  status: "LIVE" | "FALLBACK";
  latencyMs: number;
  count: number;
}

export type SelectedEntity =
  | { kind: "state"; data: StateMetric; weather?: WeatherStation }
  | { kind: "port"; data: PortNode; weather?: WeatherStation }
  | { kind: "corridor"; data: CorridorLine }
  | { kind: "cable"; data: SubseaCable }
  | { kind: "energy"; data: EnergyAsset; weather?: WeatherStation }
  | { kind: "basin"; data: RiverBasin; weather?: WeatherStation }
  | { kind: "resource"; data: ResourceNode; weather?: WeatherStation }
  | { kind: "nuclear"; data: NuclearFacility }
  | { kind: "transport"; data: TransportNode; weather?: WeatherStation }
  | { kind: "cctvCam"; data: CctvCamera; weather?: WeatherStation }
  | { kind: "gdelt"; data: GdeltEvent }
  | { kind: "alertPin"; data: LiveAlertPin }
  | { kind: "worldCity"; data: WorldCityMetric }
  | { kind: "observation"; data: ObservationNode; weather?: WeatherStation }
  | { kind: "weather"; data: WeatherStation }
  | { kind: "earthquake"; data: EarthquakeEvent }
  | { kind: "incident"; data: IncidentEvent }
  | { kind: "satellite"; data: PropagatedSatellite }
  | { kind: "news"; data: NewsItem };
