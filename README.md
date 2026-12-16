# Smart Shop Security System V2 — Retail Security Operations Console

> **A dark-first, modular vanilla HTML/CSS/JS Security Operations Console (Frontend V2) simulating an after-hours retail shop security & ESP32 perimeter alarm system.**

---

## Core Security Invariants

1. **Strict Surveillance Isolation**: CCTV cameras (`CAM-01` to `CAM-06`) operate 24/7 for visual monitoring only. CCTV motion **NEVER** triggers the physical perimeter alarm.
2. **Primary Perimeter Trigger**: The magnetic reed door sensor (`GPIO 4`) is the sole intrusion alarm trigger.
3. **Schedule Rules**:
   - **NORMAL (`06:00 – 22:59`)**: Door openings are logged; perimeter alarm stays `INACTIVE`.
   - **AFTER_HOURS (`23:00 – 05:59`)**: Door `OPEN` (or already open at `23:00`) activates the latched perimeter alarm (`GPIO 18` siren + simulated mobile push alert).
   - **Latched Alarm**: Closing the door does **not** clear an active alarm; manual operator reset is required.

> **Simulation Notice**: This phase is frontend-only. All camera feeds (`public/assets/cameras/*.webp` marked `SIMULATED DEMO FEED`), ESP32 GPIO readings, door states, and push notifications are simulated locally in the browser.

---

## 9 Implemented Sections

1. **Overview (`overviewView.js`)**: Security Command Center, posture banner, KPI strip, 2x2 camera preview, hardware health, recent activity.
2. **Camera Network (`camerasView.js`)**: 6 local WebP demo scenes (`CAM-01` to `CAM-06`), `1x1`/`2x2`/`2x3` layouts, search/filter, detail drawer, fullscreen modal, per-camera motion simulation.
3. **Access & Sensors (`accessView.js`)**: Magnetic reed switch visual, door open-duration counter, schedule status, door & alarm controls.
4. **Incident Center (`incidentsView.js`)**: Searchable/filterable/sortable audit log, Incident Detail Drawer, Acknowledge/Assign/Resolve workflow.
5. **Devices & Hardware (`hardwareView.js`)**: System Architecture View, zoomable/pannable Circuit & Breadboard View (`0.6x–1.4x`), 15s Auto Flow Demo, 7-row live status panel, 3-column Component Inspector.
6. **Operations (`operationsView.js`)**: Arming schedule configuration, guarded IF–THEN Rule Builder, rule execution history.
7. **Analytics (`analyticsView.js`)**: Interactive Chart.js visualizations derived from stored events & camera telemetry.
8. **Reports (`reportsView.js`)**: Report templates, print preview, safe RFC-4180 CSV & JSON exports.
9. **System Settings (`settingsView.js`)**: Live browser diagnostics, `localStorage` usage meter, siren mute & clock preferences, confirmed data reset.

---

## Local Development & Testing

```bash
# Install dependencies
npm install

# Start Vite development server (http://localhost:5173)
npm run dev

# Run Vitest unit tests
npm test

# Build production bundle into dist/
npm run build
```

## Technology Stack

- **Core**: HTML5, CSS3 (dark-first SOC design tokens, `IBM Plex Sans` & `IBM Plex Mono`, responsive desktop/tablet/mobile layouts), Vanilla ES Modules
- **Build & Test**: Vite `^8.4.4`, Vitest `^5.1.2`
- **UI & Charts**: Lucide `^1.92.0`, Chart.js `^4.6.3`
- **Persistence**: Versioned, schema-validated `localStorage`
