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
  themeMeta.setAttribute("content", dark ? "#0a0a0a" : "#ffffff");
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
    setTimeout(() => (backdrop.hidden = true), 250);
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
  if (uv < 3) return "low";
  if (uv < 6) return "moderate";
  if (uv < 8) return "high";
  if (uv < 11) return "very high";
  return "extreme";
}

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

const precipChance = (day) => Math.max(day.daily_chance_of_rain || 0, day.daily_chance_of_snow || 0);

// ---------- Rendering ----------
function renderNow(data) {
  const { location, current } = data;
  const local = parseLocal(location.localtime);

  $("now-place").textContent = `${location.name}, ${location.country}`;
  $("now-time").textContent = `${local.date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })}, ${fmtClock(local.minutes)} local time`;
  $("now-badge").textContent = data.sample ? "Sample data" : "Live";
  $("now-badge").classList.toggle("badge--sample", !!data.sample);

  $("now-icon").innerHTML = weatherIcon(current.condition, current.is_day);
  $("now-temp").textContent = temp(current, "temp");
  $("now-cond").textContent = current.condition.text;
}

function renderStats(data) {
  const { current } = data;
  const today = data.forecast.forecastday[0];
  const metric = state.unit === "c";
  const rise = parseAstro(today.astro.sunrise);
  const set = parseAstro(today.astro.sunset);

  $("st-feels").textContent = temp(current, "feelslike");
  $("st-hilo").textContent = `${temp(today.day, "maxtemp")} / ${temp(today.day, "mintemp")}`;
  $("st-humidity").textContent = `${current.humidity}%`;
  $("st-wind").textContent = `${metric ? `${Math.round(current.wind_kph)} km/h` : `${Math.round(current.wind_mph)} mph`} ${current.wind_dir || ""}`.trim();
  $("st-precip").textContent = `${precipChance(today.day)}%`;
  $("st-uv").textContent = `${Math.round(current.uv)}, ${uvLevel(current.uv)}`;
  $("st-vis").textContent = metric ? `${current.vis_km} km` : `${current.vis_miles} mi`;
  $("st-pressure").textContent = `${Math.round(current.pressure_mb)} hPa`;
  $("st-sunrise").textContent = rise != null ? fmtClock(rise) : "—";
  $("st-sunset").textContent = set != null ? fmtClock(set) : "—";
}

function renderHourly(data) {
  const nowEpoch = data.location.localtime_epoch;
  const hours = data.forecast.forecastday
    .flatMap((d) => d.hour)
    .filter((h) => h.time_epoch > nowEpoch - 3600)
    .slice(0, 24);

  $("hourly").innerHTML = hours
    .map((h, i) => {
      const rain = h.chance_of_rain || 0;
      return `
        <div class="hour${i === 0 ? " hour--now" : ""}">
          <span class="hour__time">${i === 0 ? "Now" : h.time.split(" ")[1]}</span>
          ${weatherIcon(h.condition, h.is_day, { label: h.condition.text })}
          <span class="hour__temp">${temp(h, "temp")}</span>
          <span class="hour__rain">${rain}%</span>
        </div>`;
    })
    .join("");
}

function renderDays(data) {
  const days = data.forecast.forecastday;
  const key = state.unit;
  const min = Math.min(...days.map((d) => d.day[`mintemp_${key}`]));
  const max = Math.max(...days.map((d) => d.day[`maxtemp_${key}`]));
  const span = Math.max(1, max - min);

  $("week-title-text").textContent = `Next ${days.length} days`;

  $("weather-table-body").innerHTML = days
    .map((d, i) => {
      const lo = d.day[`mintemp_${key}`];
      const hi = d.day[`maxtemp_${key}`];
      const left = ((lo - min) / span) * 100;
      const width = Math.min(Math.max(4, ((hi - lo) / span) * 100), 100 - left);
      const cond = escapeHtml(d.day.condition.text);
      return `
        <tr${i === 0 ? ' class="is-today"' : ""}>
          <th scope="row"><b>${dayLabel(d.date, i)}</b><span>${shortDate(d.date)}</span></th>
          <td class="days__cond">${weatherIcon(d.day.condition, 1, { label: d.day.condition.text })}<span>${cond}</span></td>
          <td class="days__num days__muted">${precipChance(d.day)}%</td>
          <td class="days__num days__muted">${Math.round(lo)}°</td>
          <td class="days__range"><span class="range"><span class="range__fill" style="left:${left}%;width:${width}%"></span></span></td>
          <td class="days__num">${Math.round(hi)}°</td>
        </tr>`;
    })
    .join("");
}

function render(data) {
  renderNow(data);
  renderStats(data);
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
      notify("Weather service unavailable. Showing sample data.", "error");
    } else if (!silent) {
      notify(err.message, "error");
    } else {
      notify("Showing sample data. Search for a city to get the live forecast.", "info");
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
    notify("Geolocation is not supported by this browser.", "error");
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
      notify("Location access denied. Search by city instead.", "error");
    },
    { timeout: 10000 }
  );
});

// ---------- Init ----------
$("greeting").textContent = new Date().toLocaleDateString("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
$("year").textContent = new Date().getFullYear();

state.data = sampleForecast();
render(state.data);
loadWeather(localStorage.getItem("lastCity") || "Tbilisi", { silent: true });
