export interface DailyForecast {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  rainMm: number;
  rainProbPct: number;
  weatherCode: number;
}

export interface WeatherAdvisory {
  locationLabel: string;
  fetchedAt: string;
  isFallback: boolean;
  days: DailyForecast[];
  shouldDelayFertilizer: boolean;
  advisoryEn: string;
  advisoryHi: string;
}

const weatherCache = new Map<string, { expiresAt: number; data: WeatherAdvisory }>();

export const DISTRICT_COORDS: Record<string, { lat: number; lon: number; state: string }> = {
  Jaipur: { lat: 26.9124, lon: 75.7873, state: "Rajasthan" },
  Jodhpur: { lat: 26.2389, lon: 73.0243, state: "Rajasthan" },
  Kota: { lat: 25.2138, lon: 75.8648, state: "Rajasthan" },
  Udaipur: { lat: 24.5854, lon: 73.7125, state: "Rajasthan" },
  Lucknow: { lat: 26.8467, lon: 80.9462, state: "Uttar Pradesh" },
  Varanasi: { lat: 25.3176, lon: 82.9739, state: "Uttar Pradesh" },
  Ludhiana: { lat: 30.901, lon: 75.8573, state: "Punjab" },
  Amritsar: { lat: 31.634, lon: 74.8723, state: "Punjab" },
  Indore: { lat: 22.7196, lon: 75.8577, state: "Madhya Pradesh" },
  Bhopal: { lat: 23.2599, lon: 77.4126, state: "Madhya Pradesh" },
  Pune: { lat: 18.5204, lon: 73.8567, state: "Maharashtra" },
  Nagpur: { lat: 21.1458, lon: 79.0882, state: "Maharashtra" },
  Patna: { lat: 25.5941, lon: 85.1376, state: "Bihar" },
  Karnal: { lat: 29.6857, lon: 76.9905, state: "Haryana" },
  Ahmedabad: { lat: 23.0225, lon: 72.5714, state: "Gujarat" },
};

export async function getWeatherAdvisory(
  lat = 26.9124,
  lon = 75.7873,
  locationLabel = "Jaipur, Rajasthan"
): Promise<WeatherAdvisory> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=5`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const json = await res.json();

    const dates: string[] = json.daily?.time ?? [];
    const days: DailyForecast[] = dates.map((d: string, i: number) => ({
      date: d,
      tempMaxC: Math.round(json.daily.temperature_2m_max?.[i] ?? 28),
      tempMinC: Math.round(json.daily.temperature_2m_min?.[i] ?? 15),
      rainMm: Math.round((json.daily.precipitation_sum?.[i] ?? 0) * 10) / 10,
      rainProbPct: Math.round(json.daily.precipitation_probability_max?.[i] ?? 0),
      weatherCode: json.daily.weather_code?.[i] ?? 0,
    }));

    const rainSoon = days.slice(0, 2).some((d) => d.rainMm >= 5 || d.rainProbPct >= 55);
    const advisory = buildWeatherAdvice(days, rainSoon);

    const result: WeatherAdvisory = {
      locationLabel,
      fetchedAt: new Date().toISOString(),
      isFallback: false,
      days,
      shouldDelayFertilizer: rainSoon,
      ...advisory,
    };

    weatherCache.set(key, { expiresAt: Date.now() + 30 * 60 * 1000, data: result });
    return result;
  } catch {
    // Graceful offline / timeout fallback
    const today = new Date();
    const days: DailyForecast[] = Array.from({ length: 5 }, (_, i) => {
      const d = new Date(today.getTime() + i * 86400000);
      return {
        date: d.toISOString().slice(0, 10),
        tempMaxC: 27 + (i % 3),
        tempMinC: 14 + (i % 2),
        rainMm: i === 1 ? 1.5 : 0,
        rainProbPct: i === 1 ? 25 : 10,
        weatherCode: i === 1 ? 2 : 0,
      };
    });

    return {
      locationLabel,
      fetchedAt: new Date().toISOString(),
      isFallback: true,
      days,
      shouldDelayFertilizer: false,
      advisoryEn:
        "Weather offline fallback: No heavy rain indicated. Check sky before applying Urea — avoid spreading right before rain.",
      advisoryHi:
        "ऑफ़लाइन मौसम अनुमान: भारी बारिश के संकेत नहीं हैं। यूरिया डालने से पहले आसमान जरूर देख लें — बारिश से पहले खाद न डालें।",
    };
  }
}

function buildWeatherAdvice(days: DailyForecast[], rainSoon: boolean) {
  if (rainSoon) {
    const rainyDay = days.slice(0, 2).find((d) => d.rainMm >= 5 || d.rainProbPct >= 55);
    return {
      advisoryEn: `Rain expected (${rainyDay?.rainProbPct ?? 60}% chance, ${rainyDay?.rainMm ?? 6} mm). Do NOT apply Urea today — wait 2 days so Nitrogen does not wash away.`,
      advisoryHi: `बारिश की संभावना है (${rainyDay?.rainProbPct ?? 60}%, ${rainyDay?.rainMm ?? 6} मिमी)। आज यूरिया न डालें — 2 दिन रुकें ताकि नाइट्रोजन बह न जाए।`,
    };
  }
  const hot = days[0]?.tempMaxC >= 36;
  if (hot) {
    return {
      advisoryEn: `Warm day (${days[0].tempMaxC}°C). Apply fertilizer in the cool evening after light irrigation.`,
      advisoryHi: `आज गर्मी ज्यादा है (${days[0].tempMaxC}°C)। हल्की सिंचाई के बाद शाम को ठंडे समय में खाद डालें।`,
    };
  }
  return {
    advisoryEn: "Clear weather for next 48 hours. Good window to apply split fertilizer if soil has light moisture.",
    advisoryHi: "अगले 48 घंटे मौसम साफ है। खेत में हल्की नमी होने पर खाद की किस्त डालना सही रहेगा।",
  };
}
