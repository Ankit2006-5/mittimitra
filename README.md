# MittiMitra (मिट्टीमित्र) — AI Soil Nutrient Management PWA

**Vivekananda Global University — TDP 2026 Project**  
*NPK Sensor Based Nutrient Management System*

MittiMitra is an offline-first, voice-first, farmer-friendly Progressive Web App (PWA) designed for small Indian farmers using budget Android phones in bright sunlight.

## Quick Start

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000` and tap **Quick Demo Farmer Login** (or use mobile OTP `1234`, or Guest mode).

## Environment Variables (`.env`)

Copy `.env.example` to `.env`:
- `DATABASE_URL="file:./dev.db"` (SQLite local dev; switch Prisma provider to `postgresql` for Supabase/Postgres)
- `GEMINI_API_KEY=""` (optional — when blank, Kisan Sahayak, OCR, and Leaf Diagnosis use deterministic rule-based fallbacks)
- `DEV_MOCK_OTP="1234"`
- `ADMIN_PIN="2026"` (unlocks `/admin` Agri-Expert panel)
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` (optional WhatsApp alerts)

## Connecting a Real ESP32 + RS485 NPK Sensor

1. Flash `docs/esp32_rs485_npk.ino` onto your ESP32 connected to an RS485 Modbus 7-in-1 Soil NPK sensor.
2. Point `API_URL` to your server's `/api/readings` endpoint and set `x-api-key` to your field's device key (`mm_demo_esp32_key_2026` in demo).
3. See [docs/API.md](./docs/API.md) and `/docs` in the running web app.

## Running Tests

```bash
npm test
```

Verifies:
- 90-day simulator physics (`Var(ΔN) > Var(ΔK) > Var(ΔP)`)
- Deterministic ICAR fertilizer recommendations, split doses, and over-application guards
- Sensor anomaly detection (stuck probes & impossible jumps)
- 7-day Holt-Winters NPK trend forecasting

## Viva Demo Script

See [docs/VIVA_DEMO_SCRIPT.md](./docs/VIVA_DEMO_SCRIPT.md) for a 5-minute guided walkthrough.
