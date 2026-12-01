# MittiMitra REST API Reference

## IoT Sensor Ingestion (`POST /api/readings`)

Allows an ESP32 + RS485 Soil NPK sensor (or any HTTP client) to push live soil readings.

### Authentication
Pass the device API key in header `x-api-key` (demo seeded key: `mm_demo_esp32_key_2026`).

### Request Body (`application/json`)
```json
{
  "nitrogen": 205,
  "phosphorus": 15.4,
  "potassium": 172,
  "ph": 6.8,
  "moisture": 44,
  "temperature": 24.5
}
```

### Example `curl`
```bash
curl -X POST http://localhost:3000/api/readings \
  -H "Content-Type: application/json" \
  -H "x-api-key: mm_demo_esp32_key_2026" \
  -d '{"nitrogen":205,"phosphorus":15.4,"potassium":172,"ph":6.8,"moisture":44,"temperature":24.5}'
```

### Response (`200 OK`)
Returns `{ ok: true, reading, anomaly }`. If `anomaly.hasAnomaly` is `true` (e.g., stuck probe or impossible jump), an alert is created for the farmer asking them to re-check before applying fertilizer.
