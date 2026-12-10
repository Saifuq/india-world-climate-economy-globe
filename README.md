# [India & World Climate, Economy, Resources & Prediction Globe](https://india-world-climate-economy-globe.vercel.app/)
**Live Website:** **[https://india-world-climate-economy-globe.vercel.app/](https://india-world-climate-economy-globe.vercel.app/)**  
**Macroeconomic & Finance Companion:** **[Saif-Finance-System](https://saifuq.github.io/Saif-Finance-System/)**
Built by **Mohammed Saifuddin Farooqui** (Electronics Engineering Graduate · [Portfolio](https://saifuddin.carrd.co/) · [LinkedIn](https://www.linkedin.com/in/mohammed-saifuddin-farooqui) · [X](https://x.com/saifuddin_100))
I built this platform to stop jumping across separate tabs for weather radar, Indian satellite frames, freight corridors, threat alerts, and state GDP numbers. Coming from an **Electronics Engineering** background, I structured it like a clean signal chain: acquire live public telemetry, filter noise, run practical forecast math, and display decision-ready answers on one interactive 3D globe.
---
## Core Capabilities
- **3D India & World Globe (`MapLibre GL JS v5`)**: Full-screen `projection: globe` workspace on clean white paper using zero-watermark OpenFreeMap vector maps, Esri Relief & Satellite themes, `SGP4` satellite orbits, and a HiDPI canvas wind streamline layer across `32` Indian hubs and `12` global cities.
- **Surveillance & India Live TV**:
  - **City CCTV Live (`/api/cctv`)**: Combines a `61,684`-node network benchmark with live TfL JamCam (London), Singapore LTA highway snapshots, and `10` India Smart City nodes.
  - **YouTube Live from India (`/api/india-live-tv`)**: Streams live Indian broadcasts across `DD India`, `DD News`, `Sansad TV`, `Business Today`, `NDTV Profit`, `NDTV 24x7`, `WION`, `India Today`, and `ISRO`.
- **Threats, Nuclear & Global Intelligence**:
  - `64` tracked nuclear facilities, up to `600` live `GDELT v2` ZIP-parsed events (`/api/gdelt`), and `47` merged `GDACS`, `USGS` M4.5+, and `NASA EONET` alert pins (`/api/alerts`).
- **Economy, Resources & Transport Simulation**:
  - All `36` Indian States & UTs mapped 1-to-1 (`GSDP`, real growth %, per-capita income, clean GW, SDG), `14` deepwater ports (`1,250+` MMT), critical mineral belts (`Reasi Lithium`, `Singhbhum`, `Bailadila`, `KG-D6`), HSR/Expressways, and a live **Expressway Truck vs DFC Rail Freight Cost & CO2 Simulator**.
  - Economic logic and financial modeling connected to **[Saif-Finance-System](https://saifuq.github.io/Saif-Finance-System/)**.
- **Prediction, Stress Simulator & Industry Reporting**:
  - Live `6h / 12h / 24h` production & hazard forecasting (`/api/predict`), interactive **Scenario Stress Simulator** (modeling silicon PV thermal derating at `-0.42%/°C`), automated threshold alerting, per-API latency diagnostics, and one-click **CSV / JSON / Print PDF** exports.
---
## Live API Routes
| Endpoint | Source Feeds | Purpose |
| --- | --- | --- |
| `/api/health` | Internal | Uptime and deployment readiness check |
| `/api/climate` | Open-Meteo Weather + Air Quality | `32` Indian hub telemetry & `48h` hourly arrays |
| `/api/world` | Open-Meteo + USGS + NASA EONET | `12` global hubs + global seismic/hazard layer |
| `/api/satellites` | CelesTrak OMM + `satellite.js` | Live SGP4 orbital positions (`INSAT`, `EOS-06`, `Cartosat-3`, `ISS`) |
| `/api/sat-imagery` | IMD `mausam.imd.gov.in` + NASA GIBS | `INSAT-3D/3DR` IR1, VIS, WV & VIIRS optical imagery |
| `/api/cctv` | TfL JamCam + Singapore LTA + India nodes | Live traffic snapshots + allowlisted image proxy |
| `/api/india-live-tv` | Official Indian YouTube Live streams | Live embeddable stream video IDs & channel metadata |
| `/api/gdelt` | GDELT v2 `lastupdate.txt` ZIP | Live deduplicated geocoded event stream |
| `/api/alerts` | GDACS + USGS + NASA EONET | Unified live multi-agency alert pins |
| `/api/news` | Indian economy & climate RSS | Geoparsed regional news pins |
| `/api/predict` | Quantitative meteorology + state data | Short-term solar, flood runoff, port & heat forecasts |
---
## Running Locally
```bash
npm install
cp .env.example .env.local   # Optional: runs 100% live with zero API keys required
npm run dev
```
Open `http://localhost:3000` (or `http://localhost:3000/india-climate-economy-development-platform` to jump directly into the 3D Globe).
---
## Verification & Quality Checks
```bash
npm run typecheck
npm run lint
npm test
npm run build
```
---
**Built by Mohammed Saifuddin Farooqui** · [Live Website](https://india-world-climate-economy-globe.vercel.app/) · [Saif-Finance-System](https://saifuq.github.io/Saif-Finance-System/) · [Portfolio](https://saifuddin.carrd.co/) · [LinkedIn](https://www.linkedin.com/in/mohammed-saifuddin-farooqui) · [X](https://x.com/saifuddin_100)
