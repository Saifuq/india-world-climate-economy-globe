import { IndianSatelliteFeed } from "@/types/atlas";

export const INDIAN_SATELLITE_FEEDS: IndianSatelliteFeed[] = [
  {
    id: "insat3d_ir1",
    title: "INSAT-3D Infrared-1 (Asia & India)",
    satellite: "INSAT-3D (ISRO)",
    agency: "IMD / ISRO",
    band: "Thermal IR (10.8 µm)",
    description:
      "24/7 cloud-top brightness & convective storm intensity across the Indian subcontinent, Arabian Sea & Bay of Bengal.",
    imageUrl: "/api/sat-imagery?channel=insat3d_ir1",
    sourcePage: "https://mausam.imd.gov.in/",
  },
  {
    id: "insat3d_vis",
    title: "INSAT-3D Visible Reflectance",
    satellite: "INSAT-3D (ISRO)",
    agency: "IMD / ISRO",
    band: "Visible (0.55–0.75 µm)",
    description:
      "Daytime monsoon cloud decks, Himalayan snowline, Thar dust plumes & coastal haze.",
    imageUrl: "/api/sat-imagery?channel=insat3d_vis",
    sourcePage: "https://mausam.imd.gov.in/",
  },
  {
    id: "insat3d_wv",
    title: "INSAT-3D Water Vapor Channel",
    satellite: "INSAT-3D (ISRO)",
    agency: "IMD / ISRO",
    band: "Water Vapor (6.8 µm)",
    description:
      "Upper & mid-tropospheric moisture plumes, Western Disturbances & monsoon onset surges.",
    imageUrl: "/api/sat-imagery?channel=insat3d_wv",
    sourcePage: "https://mausam.imd.gov.in/",
  },
  {
    id: "insat3d_ctbt",
    title: "INSAT-3D Cloud Top Brightness Temp",
    satellite: "INSAT-3D (ISRO)",
    agency: "IMD / ISRO",
    band: "Color-Enhanced CTBT",
    description:
      "Color-contoured cloud-top thermal alert zones highlighting severe convective rainfall & cyclogenesis.",
    imageUrl: "/api/sat-imagery?channel=insat3d_ctbt",
    sourcePage: "https://mausam.imd.gov.in/",
  },
  {
    id: "insat3dr_ir1",
    title: "INSAT-3DR Rapid Scan IR-1",
    satellite: "INSAT-3DR (ISRO)",
    agency: "IMD / ISRO",
    band: "Rapid Scan IR (15-min)",
    description:
      "High-cadence geostationary thermal tracking of squall lines, cyclones & urban severe weather.",
    imageUrl: "/api/sat-imagery?channel=insat3dr_ir1",
    sourcePage: "https://mausam.imd.gov.in/",
  },
  {
    id: "insat3dr_vis",
    title: "INSAT-3DR Rapid Scan Visible",
    satellite: "INSAT-3DR (ISRO)",
    agency: "IMD / ISRO",
    band: "Rapid Scan VIS (15-min)",
    description:
      "High-frequency daytime visible scan capturing low-level monsoon inflow & river basin clouds.",
    imageUrl: "/api/sat-imagery?channel=insat3dr_vis",
    sourcePage: "https://mausam.imd.gov.in/",
  },
  {
    id: "insat3dr_wv",
    title: "INSAT-3DR Rapid Scan Water Vapor",
    satellite: "INSAT-3DR (ISRO)",
    agency: "IMD / ISRO",
    band: "Rapid Scan WV",
    description:
      "Rapid-cadence humidity transport from the Indian Ocean across Western Ghats & Gangetic Plains.",
    imageUrl: "/api/sat-imagery?channel=insat3dr_wv",
    sourcePage: "https://mausam.imd.gov.in/",
  },
  {
    id: "viirs_india",
    title: "VIIRS SNPP — India True Color",
    satellite: "Suomi-NPP / VIIRS",
    agency: "NASA EOSDIS GIBS",
    band: "True Color Optical",
    description:
      "Natural-color subcontinental optical mosaic showing terrain, snow cover, delta turbidity & forest canopies.",
    imageUrl: "/api/sat-imagery?channel=viirs_india",
    sourcePage: "https://worldview.earthdata.nasa.gov/",
  },
  {
    id: "modis_india",
    title: "MODIS Terra — India True Color",
    satellite: "Terra / MODIS",
    agency: "NASA EOSDIS GIBS",
    band: "True Color Optical",
    description:
      "Wide-swath daily optical overview of the Indian peninsula, Himalayan arc & Indo-Gangetic airshed.",
    imageUrl: "/api/sat-imagery?channel=modis_india",
    sourcePage: "https://worldview.earthdata.nasa.gov/",
  },
];
