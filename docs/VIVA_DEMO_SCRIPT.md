# MittiMitra — 5-Minute University Viva Demo Walkthrough (VGU TDP 2026)

1. **0:00 – 0:45 | Problem & Farmer-First Login**
   - Open `http://localhost:3000` in mobile viewport (`360×640`).
   - Show Hindi-default UI, big `56px+` touch targets, Sunlight vs Dark mode toggle, and the Speaker ("सुनें") voice button.
   - Tap **"डेमो किसान से तुरंत शुरू करें" (Quick Demo Farmer Login)** — lands on the 6-button farmer home screen.

2. **0:45 – 1:45 | Simulated Sensor Data & "My Soil" Dashboard**
   - Tap **"मेरी मिट्टी" (My Soil)**.
   - Point out the Soil Health Score gauge, traffic-light cards (Red/Yellow/Green with icons AND words), and daily delta arrows.
   - Tap **"बारिश सिमुलेट करें" (Simulate Rain)** to demonstrate our research finding: Nitrogen drops sharply from leaching, while Phosphorus stays nearly flat.

3. **1:45 – 2:30 | 90-Day Trends & 7-Day AI Forecast**
   - Tap **"इतिहास / ग्राफ" (History & Trends)** in bottom nav.
   - Toggle 7 / 30 / 90 days. Show the colored Low/OK/High bands, the dashed 7-day Holt-Winters forecast, and the check-frequency cards: **N = Check Daily**, **P = Check Weekly**, **K = Check Every 3-4 Days**.

4. **2:30 – 3:20 | Deterministic Fertilizer Recommendation & Cost Savings**
   - Tap **"क्या डालें" (What to Apply)**.
   - Show exact Urea/DAP/MOP doses in `kg/acre` and `bags`, split doses for Nitrogen, organic alternatives, and adjust "What I usually apply" to show real-time **Money Saved (₹)** and **Yield Boost (%)**.

5. **3:20 – 4:15 | Voice Question in Hindi ("Kisan Sahayak") & Leaf Diagnosis**
   - Tap **"AI से पूछें" (Ask AI)**.
   - Tap the Mic button (or quick Hindi chip) to ask *"आज खेत में कितना यूरिया डालूं?"*.
   - Show that the answer cites the farmer's exact soil N/P/K reading and uses the rule engine's exact bag counts, then tap **"सुनें"** to hear it spoken in Hindi (`hi-IN`).

6. **4:15 – 5:00 | Weather Rain-Delay Alert & One-Tap PDF Report**
   - Open **"मौसम" (Weather)** to show the 5-day Open-Meteo forecast and voice-enabled alerts.
   - Open **"रिपोर्ट" (Reports)** and tap **"PDF रिपोर्ट डाउनलोड करें"** (plus WhatsApp Share) to close the demo.
