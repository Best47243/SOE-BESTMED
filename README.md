# BestMed Tower – Rooftop PV 3D Simulation (SOE ENGINEERING)

Interactive 3D simulation of the 115.7 kWp elevated PV canopy on BestMed Tower (hospital), Gulan St, Erbil, with two layouts:
**Option A** – 5 rows facing south (161°) and **Option B** – 4 rows facing west (251°), the earlier direction.
Both: 178 × LONGi 650 W, 15° tilt, lowest panel edge 2.50 m, all steel members 40 × 40 × 2 tube, 100 kW inverter – TBC.
Switch options with the buttons at the top (or add `?opt=B` to the address).

* `index.html` – start page: animated SOE ENGINEERING logo, then **Enter** (button or Enter key).
* `simulation.html` – the 3D simulation, six modes:
  * **Sun & power** – real sun path for any day and hour, live AC power by row, panel temperature, day chart.
  * **Shading** – every panel coloured by direct sunlight lost (3D, 144 half-cells per panel, bypass diodes, 3 sun positions per hour, every hour of the year); yearly shading map and loss by row.
  * **Energy & savings** – yearly and monthly electricity, building consumption slider, electricity price 160 IQD/kWh, bill saved, 25-year totals.
  * **Generator & backup** – generator running hours (default 10 h from 08:00), 500 kVA generator, diesel 1,600 IQD/L; PV-generator controller with 30 % minimum generator load; diesel and cost saved.
  * **Structure** – frames only, labels, end frame, under the canopy, side elevation, save image.
  * **Dust & cleaning** – dust build-up by month, cleaning animation, energy and money lost.
  * **Compare A / B** – yearly and monthly electricity, shading, steel for both options.

Works on phones (bottom panel that can be hidden, touch orbit / pinch zoom, full-screen button) and computers.
Everything is static HTML/JavaScript – no build step, no server code, no internet libraries.

## Publish with GitHub Pages (same as Future City Villa)
1. On GitHub (account `best47243`) create a new **public** repository named exactly **`BestMed-Tower`**.
2. Upload **all files and folders of this zip to the root of the repository**
   (`index.html`, `simulation.html`, `README.md`, `.nojekyll`, the `js` and `assets` folders).
3. **Settings → Pages → Build and deployment → Source: Deploy from a branch**, choose **main** and **/ (root)**, **Save**.
4. After about one minute the site is live at **https://best47243.github.io/BestMed-Tower/** – the address in `BestMed_Tower_QR.png`.
   If you use another repository name, the address changes and a new QR code is needed.

Add `?lite` to the address for older phones and computers.

## Basis and open items
* Weather: Erbil typical year, Solargis-based average-day dataset (same as Future City Villa, 6 km away); GHI 1,892 kWh/m²/yr.
* Option A: 186,640 kWh/yr, 1,613 kWh/kWp, PR 78.7 %, shading 2.1 %. Option B: 174,020 kWh/yr, 1,504 kWh/kWp, PR 78.0 %, shading 3.3 %.
* Roof, building and generator-room sizes are estimates from satellite imagery – **TBC by site survey**.
* Inverter make/size, generator rating, outage pattern and building consumption – **TBC**.
* Structure may change after the detailed design and structural check.
* Wind-load / structural check of frames, fixings, foundations and existing roof required before fabrication.
