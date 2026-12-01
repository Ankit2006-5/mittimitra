import Link from "next/link";

const ESP32_SKETCH = `// MittiMitra ESP32 + RS485 Modbus NPK Soil Sensor Sketch
// VGU TDP 2026 - NPK Sensor Based Nutrient Management System
#include <WiFi.h>
#include <HTTPClient.h>
#include <HardwareSerial.h>

const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
const char* API_URL   = "http://YOUR_SERVER_IP:3000/api/readings";
const char* API_KEY   = "mm_demo_esp32_key_2026";

HardwareSerial rs485(2); // RX=16, TX=17
const int DE_RE_PIN = 4;

// Standard Modbus RTU query for 7-in-1 Soil NPK + pH + Moisture + Temp sensor
const byte queryAll[] = {0x01, 0x03, 0x00, 0x00, 0x00, 0x07, 0x04, 0x08};

void setup() {
  Serial.begin(115200);
  rs485.begin(4800, SERIAL_8N1, 16, 17);
  pinMode(DE_RE_PIN, OUTPUT);
  digitalWrite(DE_RE_PIN, LOW);

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nConnected to WiFi");
}

void loop() {
  byte buf[19];
  digitalWrite(DE_RE_PIN, HIGH);
  delay(10);
  rs485.write(queryAll, sizeof(queryAll));
  rs485.flush();
  digitalWrite(DE_RE_PIN, LOW);
  delay(250);

  int idx = 0;
  while (rs485.available() && idx < 19) {
    buf[idx++] = rs485.read();
  }

  // Parse sensor values (adjust register scaling per your RS485 sensor datasheet)
  float moisture = idx >= 5 ? ((buf[3] << 8) | buf[4]) / 10.0 : 42.0;
  float temp     = idx >= 7 ? ((buf[5] << 8) | buf[6]) / 10.0 : 25.0;
  float ph       = idx >= 11 ? ((buf[9] << 8) | buf[10]) / 10.0 : 6.8;
  float n        = idx >= 13 ? ((buf[11] << 8) | buf[12]) * 1.0 : 210.0;
  float p        = idx >= 15 ? ((buf[13] << 8) | buf[14]) * 1.0 : 15.0;
  float k        = idx >= 17 ? ((buf[15] << 8) | buf[16]) * 1.0 : 168.0;

  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(API_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("x-api-key", API_KEY);

    String payload = String("{\\"nitrogen\\":") + n +
      ",\\"phosphorus\\":" + p +
      ",\\"potassium\\":" + k +
      ",\\"ph\\":" + ph +
      ",\\"moisture\\":" + moisture +
      ",\\"temperature\\":" + temp + "}";

    int code = http.POST(payload);
    Serial.printf("POST /api/readings -> HTTP %d\\n", code);
    http.end();
  }

  delay(3600000); // Send once per hour (or wake from deep sleep)
}`;

export default function DocsPage() {
  return (
    <div className="space-y-5">
      <div className="rounded-3xl border-2 border-emerald-700/30 bg-white p-6 shadow-sm dark:bg-[#132018]">
        <h1 className="text-2xl font-black">IoT Sensor & REST API Docs</h1>
        <p className="mt-1 text-base font-medium">
          Connect any ESP32 + RS485 Modbus Soil NPK Sensor directly to MittiMitra using{" "}
          <code>POST /api/readings</code>.
        </p>
        <Link
          href="/input"
          className="mt-3 inline-flex min-h-[48px] items-center rounded-2xl bg-emerald-700 px-4 font-black text-white"
        >
          ← Back to Data Input
        </Link>
      </div>

      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
        <h2 className="text-xl font-black">1. REST Endpoint: POST /api/readings</h2>
        <pre className="mt-3 overflow-x-auto rounded-2xl bg-slate-950 p-4 text-xs text-emerald-300">
{`curl -X POST http://localhost:3000/api/readings \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: mm_demo_esp32_key_2026" \\
  -d '{
    "nitrogen": 205,
    "phosphorus": 15.4,
    "potassium": 172,
    "ph": 6.8,
    "moisture": 44,
    "temperature": 24.5
  }'`}
        </pre>
      </section>

      <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#132018]">
        <h2 className="text-xl font-black">2. ESP32 + RS485 Arduino Sketch</h2>
        <pre className="mt-3 max-h-96 overflow-auto rounded-2xl bg-slate-950 p-4 text-xs text-sky-300">
          {ESP32_SKETCH}
        </pre>
      </section>
    </div>
  );
}
