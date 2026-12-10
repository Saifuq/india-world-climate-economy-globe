# India & World Climate, Economy, Resources & Prediction Globe

An interactive 3D geospatial operations, climate intelligence, and economic forecasting platform built by **Mohammed Saifuddin Farooqui** (Electronics Engineering Graduate · [Portfolio](https://saifuddin.carrd.co/) · [LinkedIn](https://www.linkedin.com/in/mohammed-saifuddin-farooqui) · [X](https://x.com/saifuddin_100)).

Companion Macroeconomic & Financial Implementation Project: **[Saif-Finance-System](https://saifuq.github.io/Saif-Finance-System/)**

---

## Core Capabilities

- **Interactive 3D India & World Globe (`MapLibre GL JS v5`)**: Full-viewport `projection: globe` workspace on a clean white editorial UI with zero-watermark OpenFreeMap Positron vector maps, Esri World Topo Relief, Esri World Imagery, and HiDPI HTML5 wind streamlines (`WindOverlayCanvas`).
- **Surveillance & Live Broadcasts**:
  - **City CCTV Live Server (`/api/cctv`)**: Aggregates `61,684`-node network benchmarks with live London TfL JamCam feeds, Singapore LTA highway cameras, and 10 India Smart City telemetry nodes.
  - **YouTube Live from India (`/api/india-live-tv`)**: Resolves live embeddable broadcasts across DD India, DD News India, Sansad TV, Business Today TV, NDTV Profit, NDTV 24x7, WION Global, India Today, and ISRO Official.
- **Threats, Nuclear & Global Intelligence**:
  - `64` mapped nuclear facilities (`NUCLEAR_FACILITIES`)
  - Up to `600` live geolocated GDELT v2 events (`/api/gdelt`)
  - `47` live alert pins aggregating GDACS RSS, USGS M4.5+ earthquakes, and NASA EONET hazards (`/api/alerts`)
- **Macroeconomics, Resources & Transport Simulation**:
  - All 36 Indian States/UTs matched 1-to-1 with GeoJSON boundaries (GSDP, real growth rate, per-capita income, clean power GW, NITI SDG score) plus global hubs (`/api/world`)
  - `14` deepwater ports (`1,250+` MMT), critical mineral & crop belts (`Reasi Lithium`, `Singhbhum`, `Bailadila`, `KG-D6`), HSR/Expressway corridors, and an interactive **Expressway Truck vs DFC Rail Freight Cost & CO2 Simulator**
  - Macroeconomic theory and financial execution architecture linked to [Saif-Finance-System](https://saifuq.github.io/Saif-Finance-System/)
- **Production Prediction, Scenario Stress Simulator & Executive Reporting**:
  - Live `6h / 12h / 24h` forecasting (`/api/predict`) for solar capacity index, renewable MWh output, monsoon runoff risk, port gust vulnerability, and heat stress
  - Interactive **Scenario Stress Simulator** modeling silicon PV thermal derating (`-0.42%/°C`), monsoon surges, and maritime delays
  - **One-Click Exports**: Export auditable CSV operations sheets, structured JSON briefings, and print-ready PDF briefs

---

## Live API Routes

| Endpoint | Source Feeds | Purpose |
| --- | --- | --- |
| `/api/health` | Internal | Uptime & deployment readiness probe |
| `/api/climate` | Open-Meteo Forecast + Air Quality | 32 Indian hub telemetry & 48h hourly arrays |
| `/api/world` | Open-Meteo + USGS + NASA EONET | 12 global hubs + global seismic/hazard layer |
| `/api/satellites` | CelesTrak OMM + `satellite.js` | Live SGP4 orbital positions (INSAT, EOS, Cartosat, ISS) |
| `/api/sat-imagery` | IMD `mausam.imd.gov.in` + NASA GIBS | INSAT-3D/3DR IR1, VIS, WV, CTBT & VIIRS optical imagery |
| `/api/cctv` | TfL JamCam + Singapore LTA + India nodes | Live traffic snapshots + allowlisted image proxy |
| `/api/india-live-tv` | Official Indian YouTube Live streams | Embeddable live video IDs & broadcast titles |
| `/api/gdelt` | GDELT v2 `lastupdate.txt` ZIP | Live parsed geolocated geopolitical events |
| `/api/alerts` | GDACS + USGS + NASA EONET | Unified live multi-agency alert pins |
| `/api/news` | Indian Economy & Climate RSS feeds | Geoparsed regional headlines |
| `/api/predict` | Quantitative meteorology + state data | Short-term solar, flood, port & heat prediction |

---

## Running Locally

```bash
npm install
cp .env.example .env.local   # Optional: only needed if adding NEXT_PUBLIC_SITE_URL or GEMINI_API_KEY
npm run dev
```

Open `http://localhost:3000` (or jump directly to the 3D Globe view via `http://localhost:3000/india-climate-economy-development-platform`).

---

## Verification & Quality Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

**Built by Mohammed Saifuddin Farooqui** · [Portfolio](https://saifuddin.carrd.co/) · [LinkedIn](https://www.linkedin.com/in/mohammed-saifuddin-farooqui) · [X](https://x.com/saifuddin_100) · [Saif-Finance-System](https://saifuq.github.io/Saif-Finance-System/)
