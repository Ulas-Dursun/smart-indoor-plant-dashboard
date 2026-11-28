# smart-indoor-plant-dashboard

**Closed-loop ESP32 plant telemetry, hysteresis irrigation control, and hardware safety guardrails in the browser.**

[![CI](https://github.com/Ulas-Dursun/smart-indoor-plant-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/Ulas-Dursun/smart-indoor-plant-dashboard/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Virtual_ESP32_Sandbox-10b981?style=flat)](https://ulas-dursun.github.io/smart-indoor-plant-dashboard/)
[![React](https://img.shields.io/badge/React-19.2-61dafb?style=flat&logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7.2-646cff?style=flat&logo=vite&logoColor=white)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=flat)](./LICENSE)

![Smart Indoor Plant Dashboard demo](./docs/assets/demo.svg)

---

## Quick Start — Virtual ESP32 Sandbox (No API Keys Required)

Boot the interactive **Virtual ESP32 Hardware Simulator** locally in under 20 seconds. Simulated soil evaporation, root water absorption, hysteresis pump relays, safety timeouts, and live Recharts streams work out of the box with zero cloud credentials:

```bash
git clone https://github.com/Ulas-Dursun/smart-indoor-plant-dashboard.git && cd smart-indoor-plant-dashboard && npm ci && npm run dev
```

Open `http://localhost:5173` — **Demo Sandbox** is enabled by default so you can calibrate moisture bands, trigger closed-loop irrigation cycles, and test emergency isolation immediately.

### Connecting Physical ESP32 & Firebase

To switch from the browser simulator to a live ESP32 node streaming over Firebase Realtime Database WebSockets:

1. Copy the environment template and populate your Firebase project keys:
   ```bash
   cp .env.example .env
   ```
2. Configure `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID`, and sibling keys in `.env`.
3. Deploy the hardened Realtime Database schema and range-validation rules ([`database.rules.json`](./database.rules.json)):
   ```bash
   firebase deploy --only database
   ```
4. Click **Demo Sandbox: ON → Live Hardware: ON** in the top navigation bar to attach to live ESP32 telemetry.

---

## Key Capabilities

- **Closed-Loop Hysteresis Irrigation:** Periodic 1.5s controller energizes the submersible pump relay when soil moisture drops below `minMoisture` and cuts off cleanly at `maxMoisture`, preventing relay chatter and root oversaturation.
- **Client-Side Actuator Guardrails:** Enforces a configurable maximum continuous pump run ceiling (`3s – 60s`) followed by a mandatory substrate soak cooldown (`1m – 60m`), plus a master emergency isolation switch.
- **Dual-Layer Schema & Range Defense:** Runtime **Zod v4** schemas coerce and validate incoming telemetry and threshold updates in the client, backed by server-side Firebase RTDB rules enforcing `maxMoisture > minMoisture` and `auth != null` writes.
- **Multi-Metric Telemetry & Audit Trail:** Responsive **Recharts** area streams overlay dynamic trigger/cutoff reference bands alongside a categorized (`SYSTEM`, `AUTO`, `PUMP`, `SAFETY`, `ENVIRONMENT`) event log.

### Botanical Specimen Presets

Select a pre-calibrated agronomic profile or define custom hysteresis bounds in the dashboard modal:

| Specimen Profile | Category | Trigger (`min`) | Cutoff (`max`) | Max Pump Run | Soak Cooldown | Optimal Climate |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Monstera Deliciosa** | Tropical Foliage | `< 35%` | `>= 50%` | `8s` | `5m` | `18–27°C` · `60–80% RH` |
| **Sansevieria & Cactus** | Arid / Desert | `< 15%` | `>= 25%` | `4s` | `10m` | `16–32°C` · `30–50% RH` |
| **Sweet Basil & Herbs** | Culinary Herb | `< 55%` | `>= 72%` | `10s` | `3m` | `20–28°C` · `50–70% RH` |
| **Fiddle Leaf Fig** | Indoor Tree | `< 30%` | `>= 45%` | `6s` | `6m` | `18–25°C` · `40–60% RH` |
| **Custom Profile** | User Calibration | `5% – 85%` | `15% – 95%` | `3s – 60s` | `1m – 60m` | Configurable (`min < max`) |

### Telemetry Watchdog & Heartbeat States

A 5-second periodic watchdog inspects packet arrival timestamps even if WebSocket frames stall silently:

| Health Badge | Packet Age / Condition | Operational Meaning |
| :--- | :--- | :--- |
| **`SIMULATED`** | Virtual Sandbox active | Built-in 2.5s synthetic ESP32 telemetry & absorption physics engine running locally. |
| **`ONLINE`** | `< 90s` since last sample | Fresh ESP32 telemetry arriving over Firebase RTDB WebSockets. |
| **`STALE`** | `90s – 299s` | Delayed edge transmission or intermittent Wi-Fi link; check microcontroller RSSI. |
| **`OFFLINE`** | `>= 300s` | ESP32 disconnected or powered down; inspect power rail and sensor wiring. |

---

## Architecture & Safety Boundaries

```mermaid
flowchart TD
    subgraph Edge["1. Embedded Layer (ESP32)"]
        S1["Capacitive Soil Moisture"]
        S2["DHT11 / SHT40 Temp & Humidity"]
        S3["LDR Ambient Light Sensor"]
        A1["Relay: Submersible Pump"]
        A2["5V Cooling Fan"]
        A3["Auxiliary Grow Light"]
    end

    subgraph Cloud["2. Synchronization & Guard Layer"]
        RTDB[("Firebase Realtime DB (WebSockets + Range Rules)")]
    end

    subgraph Frontend["3. Browser Control Plane (This Repo)"]
        StateEngine["PlantContext Engine (Zod v4 Validation)"]
        Hysteresis["Closed-Loop Hysteresis Controller (Min/Max Bands)"]
        Safety["Actuator Timeout & Soak Cooldown Guard"]
        VirtualSim["Virtual ESP32 Hardware Simulator"]
        UI["Glassmorphism UI (React 19, Recharts, Tailwind v4)"]
    end

    S1 & S2 & S3 -->|JSON Telemetry| RTDB
    RTDB <-->|Two-Way Sync| StateEngine
    VirtualSim -.->|Sandbox Stream| StateEngine
    StateEngine --> Hysteresis & Safety
    Hysteresis & Safety --> UI
    UI -->|Authenticated Overrides| RTDB
    RTDB -->|Relay Triggers| A1 & A2 & A3
```

> [!WARNING]
> **Physical Hardware Safety Boundary:** Browser-side pump timeouts and soak cooldowns act as interactive UX guardrails and **cannot substitute for on-device microcontroller firmware safety**. If a browser tab closes, crashes, or loses network connectivity while a relay is energized, client timers cannot send a shutoff command. Production ESP32 deployments must enforce independent firmware watchdogs, hardware pulse-duration cutoffs, and fail-safe `LOW` GPIO boot/disconnect defaults.

### Firebase Realtime Database Security (`database.rules.json`)

- **Deny-by-Default Root:** Blocks reads and writes on all unmapped paths.
- **Authenticated Actuation (`auth != null`):** Restricts writes on `actuators/*`, `status/*`, `sensors/*`, `history/moisture/*`, and `system/*` to authenticated clients/devices.
- **Database-Level Range & Hysteresis Guards:** Enforces numeric bounds (`moisture: 0–100`, `humidity: 0–100`, `temperature: -40–85°C`, `maxPumpDurationSec: 3–60`, `cooldownMinutes: 1–60`) and rejects threshold writes where `maxMoisture <= minMoisture`.

---

## Tech Stack & Scripts

| Layer | Stack |
| :--- | :--- |
| **Runtime & Build** | React 19.2, Vite 7.2 (vendor chunk splitting for React, Firebase, Recharts, UI) |
| **Styling & Icons** | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React, dark-slate glassmorphism |
| **Validation & Sync** | Zod v4 runtime schemas, Firebase 12 Realtime Database |
| **Visualization & Lint** | Recharts 3 area charts with reference bands, ESLint 9 flat config |

```bash
npm run dev      # Start local Vite dev server (default '/' base)
npm run lint     # Run ESLint 9 across all JS/JSX modules
npm run build    # Build production bundle into dist/
npm run preview  # Preview production build locally
```

---

## Academic Context, Citation & License

Originally engineered as the **B.Sc. Software Engineering Capstone Project** at **Bahçeşehir University (BAU)** by **Ulaş Dursun**, exploring resilient IoT telemetry visualization, closed-loop agronomic automation, and fault-tolerant browser control planes.

- **License:** Released under the [MIT License](./LICENSE).
- **Citation:** For academic or technical references, cite [`CITATION.cff`](./CITATION.cff) (`v1.0.0`).

---

<sub>Built by <a href="https://github.com/Ulas-Dursun"><strong>Ulaş Dursun</strong></a> (<a href="https://www.linkedin.com/in/ulas-dursun">LinkedIn</a>) · Support open-source work via <a href="https://github.com/sponsors/Ulas-Dursun">GitHub Sponsors</a> or <a href="https://www.buymeacoffee.com/ulasdursun">Buy Me a Coffee</a>.</sub>
