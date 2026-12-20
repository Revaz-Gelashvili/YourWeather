// Data layer: WeatherAPI.com requests + an offline sample in the same shape.

const API_KEY = "65c713a3180c4ed489b125332232709";
const API_BASE = "https://api.weatherapi.com/v1/forecast.json";

async function fetchForecast(query) {
  const url = `${API_BASE}?key=${API_KEY}&q=${encodeURIComponent(
    query
  )}&days=7&aqi=no&alerts=no`;

  let res;
  try {
    res = await fetch(url);
  } catch (e) {
    const err = new Error("network");
    err.kind = "network";
    throw err;
  }

  if (!res.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const body = await res.json();
      if (body?.error?.code === 1006) message = "We couldn't find that city. Check the spelling?";
      else if (body?.error?.message) message = body.error.message;
    } catch (_) {
      /* ignore */
    }
    const err = new Error(message);
    err.kind = res.status === 400 ? "not-found" : "api";
    throw err;
  }

  return res.json();
}

// ---------- Sample data (used when the API can't be reached) ----------

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const cToF = (c) => Math.round((c * 9) / 5 + 32);

const SAMPLE_DAYS = [
  { code: 1003, text: "Partly cloudy", max: 9, min: 1, rain: 10, wind: 14 },
  { code: 1000, text: "Sunny", max: 11, min: 2, rain: 0, wind: 9 },
  { code: 1063, text: "Patchy rain nearby", max: 8, min: 3, rain: 68, wind: 18 },
  { code: 1009, text: "Overcast", max: 7, min: 2, rain: 25, wind: 12 },
  { code: 1066, text: "Patchy snow nearby", max: 3, min: -2, rain: 40, wind: 16 },
  { code: 1006, text: "Cloudy", max: 6, min: 0, rain: 15, wind: 11 },
  { code: 1000, text: "Sunny", max: 10, min: 1, rain: 0, wind: 8 },
];

function sampleForecast() {
  const now = new Date();
  const days = SAMPLE_DAYS.map((d, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const hours = Array.from({ length: 24 }, (_, h) => {
      const t = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h);
      // Smooth daily curve: coldest at 5am, warmest at 3pm.
      const phase = h >= 5 && h <= 15 ? (h - 5) / 10 : 1 - ((h - 15 + 24) % 24) / 14;
      const shaped = (1 - Math.cos(Math.PI * phase)) / 2;
      const temp = +(d.min + (d.max - d.min) * shaped).toFixed(1);
      const isDay = h >= 8 && h < 17 ? 1 : 0;
      return {
        time_epoch: Math.floor(t.getTime() / 1000),
        time: `${ymd(t)} ${pad(h)}:00`,
        temp_c: temp,
        temp_f: cToF(temp),
        is_day: isDay,
        condition: { text: d.text, code: d.code },
        chance_of_rain: Math.max(0, Math.min(100, d.rain + ((h * 7) % 13) - 6)),
      };
    });
    return {
      date: ymd(date),
      day: {
        maxtemp_c: d.max,
        maxtemp_f: cToF(d.max),
        mintemp_c: d.min,
        mintemp_f: cToF(d.min),
        maxwind_kph: d.wind,
        maxwind_mph: Math.round(d.wind / 1.609),
        daily_chance_of_rain: d.rain,
        daily_chance_of_snow: d.code === 1066 ? d.rain : 0,
        condition: { text: d.text, code: d.code },
        uv: d.code === 1000 ? 3 : 1,
      },
      astro: { sunrise: "08:21 AM", sunset: "05:12 PM" },
      hour: hours,
    };
  });

  const h = now.getHours();
  const currentHour = days[0].hour[h];
  return {
    sample: true,
    location: {
      name: "Tbilisi",
      region: "Tbilisi",
      country: "Georgia",
      localtime_epoch: Math.floor(now.getTime() / 1000),
      localtime: `${ymd(now)} ${h}:${pad(now.getMinutes())}`,
    },
    current: {
      temp_c: currentHour.temp_c,
      temp_f: currentHour.temp_f,
      feelslike_c: +(currentHour.temp_c - 2).toFixed(1),
      feelslike_f: cToF(currentHour.temp_c - 2),
      is_day: currentHour.is_day,
      condition: { text: SAMPLE_DAYS[0].text, code: SAMPLE_DAYS[0].code },
      humidity: 64,
      wind_kph: 13,
      wind_mph: 8.1,
      wind_dir: "NW",
      uv: 2,
      vis_km: 10,
      vis_miles: 6,
      pressure_mb: 1021,
    },
    forecast: { forecastday: days },
  };
}
