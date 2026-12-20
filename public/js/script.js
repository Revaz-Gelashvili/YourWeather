// ---------- State ----------
const state = {
  data: null,
  unit: localStorage.getItem("unit") === "f" ? "f" : "c",
};

const $ = (id) => document.getElementById(id);
const root = document.documentElement;

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- Theme ----------
const themeMeta = document.querySelector('meta[name="theme-color"]');

function syncThemeUi() {
  const dark = root.classList.contains("dark");
  document.querySelectorAll(".theme-toggle").forEach((btn) => btn.setAttribute("aria-pressed", String(dark)));
  document.querySelectorAll(".theme-label").forEach((el) => (el.textContent = dark ? "Light mode" : "Dark mode"));
  themeMeta.setAttribute("content", dark ? "#0d1222" : "#f3f6fd");
}

document.querySelectorAll(".theme-toggle").forEach((btn) =>
  btn.addEventListener("click", () => {
    const dark = root.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
    syncThemeUi();
  })
);
syncThemeUi();

// ---------- Mobile drawer ----------
const drawer = $("drawer");
const backdrop = $("drawer-backdrop");
const menuBtn = $("menu");

function setDrawer(open) {
  drawer.classList.toggle("is-open", open);
  drawer.setAttribute("aria-hidden", String(!open));
  menuBtn.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("no-scroll", open);
  if (open) {
    backdrop.hidden = false;
    requestAnimationFrame(() => backdrop.classList.add("is-open"));
    $("close").focus();
  } else {
    backdrop.classList.remove("is-open");
    setTimeout(() => (backdrop.hidden = true), 300);
  }
}

menuBtn.addEventListener("click", () => setDrawer(true));
$("close").addEventListener("click", () => setDrawer(false));
backdrop.addEventListener("click", () => setDrawer(false));
drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setDrawer(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && drawer.classList.contains("is-open")) setDrawer(false);
});

// ---------- Units ----------
function syncUnitUi() {
  document.querySelectorAll(".units__btn").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.unit === state.unit));
  });
}

document.querySelectorAll(".units__btn").forEach((btn) =>
  btn.addEventListener("click", () => {
    state.unit = btn.dataset.unit;
    localStorage.setItem("unit", state.unit);
    syncUnitUi();
    if (state.data) render(state.data);
  })
);
syncUnitUi();

const temp = (obj, key) => `${Math.round(obj[`${key}_${state.unit}`])}°`;

// ---------- Helpers ----------
// WeatherAPI gives "2026-12-20 9:05" in the city's local time; parse it without timezone shifts.
function parseLocal(str) {
  const [d, t] = str.split(" ");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  return { date: new Date(y, m - 1, day, hh, mm), minutes: hh * 60 + mm };
}

function parseAstro(str) {
  const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(str || "");
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") h += 12;
  return h * 60 + Number(m[2]);
}

const fmtClock = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

function uvLevel(uv) {
  if (uv < 3) return "Low";
  if (uv < 6) return "Moderate";
  if (uv < 8) return "High";
  if (uv < 11) return "Very high";
  return "Extreme";
}

function visHint(km) {
  if (km >= 10) return "Crystal clear";
  if (km >= 5) return "Good";
  if (km >= 2) return "Hazy";
  return "Poor";
}

const WIND_DIRS = {
  N: "North", NNE: "North-northeast", NE: "Northeast", ENE: "East-northeast",
  E: "East", ESE: "East-southeast", SE: "Southeast", SSE: "South-southeast",
  S: "South", SSW: "South-southwest", SW: "Southwest", WSW: "West-southwest",
  W: "West", WNW: "West-northwest", NW: "Northwest", NNW: "North-northwest",
};

function dayLabel(dateStr, index) {
  if (index === 0) return "Today";
  if (index === 1) return "Tomorrow";
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long" });
}

function shortDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ---------- Rendering ----------
function renderNow(data) {
  const { location, current } = data;
  const today = data.forecast.forecastday[0];
  const local = parseLocal(location.localtime);

  $("now-place").textContent = `${location.name}, ${location.country}`;
  $("now-time").textContent = `${local.date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })} · ${fmtClock(local.minutes)}`;
  $("now-badge").textContent = data.sample ? "Sample" : "Live";
  $("now-badge").classList.toggle("badge--sample", !!data.sample);

  $("now-icon").innerHTML = weatherIcon(current.condition, current.is_day, {
    animated: true,
    label: current.condition.text,
  });
  $("now-temp").textContent = temp(current, "temp");
  $("now-cond").textContent = current.condition.text;
  $("now-feels").textContent = temp(current, "feelslike");
  $("now-high").textContent = temp(today.day, "maxtemp");
  $("now-low").textContent = temp(today.day, "mintemp");

  $("weather-image").style.backgroundImage = `url('${weatherBackground(current.condition, current.is_day)}')`;
}

function renderHighlights(data) {
  const { current } = data;
  const today = data.forecast.forecastday[0];
  const metric = state.unit === "c";

  $("hl-humidity").textContent = `${current.humidity}%`;
  $("hl-humidity-bar").style.width = `${current.humidity}%`;

  $("hl-wind").textContent = metric ? `${Math.round(current.wind_kph)} km/h` : `${Math.round(current.wind_mph)} mph`;
  $("hl-wind-dir").textContent = WIND_DIRS[current.wind_dir] || current.wind_dir || "—";

  const rain = Math.max(today.day.daily_chance_of_rain || 0, today.day.daily_chance_of_snow || 0);
  $("hl-rain").textContent = `${rain}%`;
  $("hl-rain-bar").style.width = `${rain}%`;

  $("hl-uv").textContent = Math.round(current.uv);
  $("hl-uv-level").textContent = uvLevel(current.uv);

  $("hl-vis").textContent = metric ? `${current.vis_km} km` : `${current.vis_miles} mi`;
  $("hl-vis-hint").textContent = visHint(current.vis_km);

  $("hl-pressure").textContent = Math.round(current.pressure_mb);

  // Sunrise / sunset arc
  const rise = parseAstro(today.astro.sunrise);
  const set = parseAstro(today.astro.sunset);
  $("hl-sunrise").textContent = rise != null ? fmtClock(rise) : "—";
  $("hl-sunset").textContent = set != null ? fmtClock(set) : "—";

  const nowMin = parseLocal(data.location.localtime).minutes;
  let p = rise != null && set != null && set > rise ? (nowMin - rise) / (set - rise) : 0;
  p = Math.min(1, Math.max(0, p));
  const angle = Math.PI * p;
  const dot = $("sun-arc-dot");
  dot.setAttribute("cx", (60 - 52 * Math.cos(angle)).toFixed(2));
  dot.setAttribute("cy", (46 - 52 * Math.sin(angle)).toFixed(2));
  dot.classList.toggle("is-night", p <= 0 || p >= 1);
  $("sun-arc-done").style.strokeDasharray = `${(p * 100).toFixed(1)} 100`;
}

function renderHourly(data) {
  const nowEpoch = data.location.localtime_epoch;
  const hours = data.forecast.forecastday
    .flatMap((d) => d.hour)
    .filter((h) => h.time_epoch > nowEpoch - 3600)
    .slice(0, 24);

  $("hourly").innerHTML = hours
    .map((h, i) => {
      const label = i === 0 ? "Now" : h.time.split(" ")[1];
      const rain = h.chance_of_rain || 0;
      return `
        <div class="hour${i === 0 ? " hour--now" : ""}">
          <span class="hour__time">${label}</span>
          ${weatherIcon(h.condition, h.is_day, { label: h.condition.text })}
          <span class="hour__temp">${temp(h, "temp")}</span>
          <span class="hour__rain${rain >= 30 ? " is-wet" : ""}">
            <svg class="icon"><use href="#i-droplet"/></svg>${rain}%
          </span>
        </div>`;
    })
    .join("");
}

function renderDays(data) {
  const days = data.forecast.forecastday;
  const key = state.unit;
  const lows = days.map((d) => d.day[`mintemp_${key}`]);
  const highs = days.map((d) => d.day[`maxtemp_${key}`]);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const span = Math.max(1, max - min);

  $("week-title-text").textContent = `${days.length}-day forecast`;

  $("weather-table-body").innerHTML = days
    .map((d, i) => {
      const lo = d.day[`mintemp_${key}`];
      const hi = d.day[`maxtemp_${key}`];
      const left = ((lo - min) / span) * 100;
      const width = Math.max(6, ((hi - lo) / span) * 100);
      const rain = Math.max(d.day.daily_chance_of_rain || 0, d.day.daily_chance_of_snow || 0);
      const cond = escapeHtml(d.day.condition.text);
      return `
        <li class="day${i === 0 ? " day--today" : ""}" style="--i:${i}">
          <div class="day__name">
            <b>${dayLabel(d.date, i)}</b>
            <span>${shortDate(d.date)}</span>
          </div>
          <div class="day__cond">
            ${weatherIcon(d.day.condition, 1, { label: d.day.condition.text })}
            <span>${cond}</span>
          </div>
          <div class="day__rain${rain >= 30 ? " is-wet" : ""}">
            <svg class="icon"><use href="#i-droplet"/></svg>${rain}%
          </div>
          <div class="day__range">
            <span class="day__lo">${Math.round(lo)}°</span>
            <span class="range"><span class="range__fill" style="left:${left}%;width:${Math.min(width, 100 - left)}%"></span></span>
            <span class="day__hi">${Math.round(hi)}°</span>
          </div>
        </li>`;
    })
    .join("");
}

function render(data) {
  renderNow(data);
  renderHighlights(data);
  renderHourly(data);
  renderDays(data);
}

// ---------- Notices & loading ----------
let noticeTimer;
function notify(message, type = "info") {
  const el = $("notice");
  el.textContent = message;
  el.className = `notice notice--${type}`;
  el.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (el.hidden = true), 6000);
}

function setLoading(on) {
  document.body.classList.toggle("is-loading", on);
  $("search-form").querySelectorAll("button, input").forEach((el) => (el.disabled = on));
}

// ---------- Loading weather ----------
async function loadWeather(query, { silent = false } = {}) {
  setLoading(true);
  try {
    const data = await fetchForecast(query);
    state.data = data;
    render(data);
    localStorage.setItem("lastCity", query);
    $("hourly").scrollLeft = 0;
  } catch (err) {
    if (!state.data) {
      state.data = sampleForecast();
      render(state.data);
    }
    if (err.kind === "network") {
      notify("Couldn't reach the weather service — showing sample data for now.", "error");
    } else if (!silent) {
      notify(err.message, "error");
    } else {
      notify("Showing sample data — search for a city to get the live forecast.", "info");
    }
  } finally {
    setLoading(false);
  }
}

const input = $("search-weather");

$("search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const city = input.value.trim();
  if (!city) {
    input.focus();
    return;
  }
  loadWeather(city);
  input.blur();
});

$("chips").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  input.value = chip.textContent;
  loadWeather(chip.textContent);
});

$("locate").addEventListener("click", () => {
  if (!navigator.geolocation) {
    notify("Your browser doesn't support location.", "error");
    return;
  }
  setLoading(true);
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      input.value = "";
      loadWeather(`${latitude.toFixed(3)},${longitude.toFixed(3)}`);
    },
    () => {
      setLoading(false);
      notify("Location access was denied. You can still search by city.", "error");
    },
    { timeout: 10000 }
  );
});

// ---------- Greeting & init ----------
function greet() {
  const h = new Date().getHours();
  const part = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const date = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  $("greeting").textContent = `${part} · ${date}`;
  $("year").textContent = new Date().getFullYear();
}

greet();
state.data = sampleForecast();
render(state.data);
loadWeather(localStorage.getItem("lastCity") || "Tbilisi", { silent: true });
