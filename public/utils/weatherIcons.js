// Hand-drawn weather illustrations (64x64). Gradients live in the sprite in index.html.

const CLOUD_PATH =
  "M20 46h26a10 10 0 0 0 0-20 14 14 0 0 0-27-3A11.5 11.5 0 0 0 20 46z";
const MOON_PATH =
  "M30.7 16.05A16 16 0 1 0 47.7 35.15A13 13 0 0 1 30.7 16.05z";

const cloud = (fill, transform = "") =>
  `<path d="${CLOUD_PATH}" fill="url(#${fill})" ${
    transform ? `transform="${transform}"` : ""
  }/>`;

const sunShape = (cx, cy, r, rayIn, rayOut) => {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 4) * i;
    const x1 = (cx + Math.cos(a) * rayIn).toFixed(2);
    const y1 = (cy + Math.sin(a) * rayIn).toFixed(2);
    const x2 = (cx + Math.cos(a) * rayOut).toFixed(2);
    const y2 = (cy + Math.sin(a) * rayOut).toFixed(2);
    return `M${x1} ${y1}L${x2} ${y2}`;
  }).join("");
  return `
    <g class="wi-rays" style="transform-origin:${cx}px ${cy}px">
      <path d="${rays}" stroke="#FFC23D" stroke-width="3.2" stroke-linecap="round"/>
    </g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#g-sun)"/>`;
};

const moonShape = (transform = "") => `
  <g ${transform ? `transform="${transform}"` : ""}>
    <path d="${MOON_PATH}" fill="url(#g-moon)"/>
  </g>`;

const stars = `
  <g class="wi-twinkle" fill="#FFE59A">
    <path d="M50 12l1.2 2.8L54 16l-2.8 1.2L50 20l-1.2-2.8L46 16l2.8-1.2z"/>
    <circle cx="14" cy="20" r="1.6"/>
    <circle cx="54" cy="44" r="1.3"/>
  </g>`;

const drops = (color = "#4C9BFF") => `
  <g class="wi-drops" stroke="${color}" stroke-width="3.4" stroke-linecap="round">
    <path class="wi-drop" d="M23 43l-2.5 7"/>
    <path class="wi-drop" d="M33 45l-2.5 7"/>
    <path class="wi-drop" d="M43 43l-2.5 7"/>
  </g>`;

const flake = (x, y) =>
  `<path class="wi-flake" d="M${x} ${y - 3.5}v7M${x - 3} ${y - 1.75}l6 3.5M${x - 3} ${
    y + 1.75
  }l6-3.5"/>`;

const flakes = `
  <g stroke="#8EC5FF" stroke-width="2.2" stroke-linecap="round">
    ${flake(22, 47)}${flake(33, 53)}${flake(44, 47)}
  </g>`;

const PRECIP_CLOUD = "translate(4 -4) scale(.88)";

const ICONS = {
  sunny: () => sunShape(32, 32, 12, 17, 23),
  clearNight: () => `${stars}${moonShape()}`,
  partlyDay: () =>
    `${sunShape(22, 23, 9, 13, 17.5)}${cloud("g-cloud", "translate(7 8) scale(.85)")}`,
  partlyNight: () =>
    `${moonShape("translate(2 -2) scale(.68)")}${cloud("g-cloud", "translate(7 8) scale(.85)")}`,
  cloudy: () =>
    `${cloud("g-cloud-back", "translate(18 -1) scale(.68)")}${cloud("g-cloud", "translate(-1 6) scale(.9)")}`,
  overcast: () =>
    `${cloud("g-cloud-dark", "translate(17 -2) scale(.7)")}${cloud("g-cloud-back", "translate(-1 6) scale(.9)")}`,
  fog: () => `
    ${cloud("g-cloud-back", "translate(4 -6) scale(.88)")}
    <g stroke="#A9B6CF" stroke-width="3.4" stroke-linecap="round" class="wi-fog">
      <path d="M14 44h34"/><path d="M20 50h30"/><path d="M14 56h26"/>
    </g>`,
  rain: () => `${drops()}${cloud("g-cloud", PRECIP_CLOUD)}`,
  snow: () => `${flakes}${cloud("g-cloud", PRECIP_CLOUD)}`,
  sleet: () => `
    <g stroke="#4C9BFF" stroke-width="3.4" stroke-linecap="round">
      <path class="wi-drop" d="M24 43l-2.5 7"/><path class="wi-drop" d="M42 43l-2.5 7"/>
    </g>
    <g stroke="#8EC5FF" stroke-width="2.2" stroke-linecap="round">${flake(32, 51)}</g>
    ${cloud("g-cloud", PRECIP_CLOUD)}`,
  thunder: () => `
    ${drops("#6FA8FF")}
    ${cloud("g-cloud-dark", PRECIP_CLOUD)}
    <path class="wi-bolt" d="M35 30l-9 13h7l-4 12 12-16h-7l4-9z" fill="url(#g-bolt)"/>`,
};

const CODE_GROUPS = {
  sunny: [1000],
  partly: [1003],
  cloudy: [1006],
  overcast: [1009],
  fog: [1030, 1135, 1147],
  rain: [
    1063, 1072, 1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195,
    1198, 1201, 1240, 1243, 1246,
  ],
  snow: [1066, 1114, 1117, 1210, 1213, 1216, 1219, 1222, 1225, 1255, 1258],
  sleet: [1069, 1204, 1207, 1237, 1249, 1252, 1261, 1264],
  thunder: [1087, 1273, 1276, 1279, 1282],
};

const CODE_TO_GROUP = Object.entries(CODE_GROUPS).reduce((acc, [group, codes]) => {
  codes.forEach((c) => (acc[c] = group));
  return acc;
}, {});

// Text fallback for when the numeric code is unknown.
function groupFromText(text = "") {
  const t = text.toLowerCase();
  if (/thunder/.test(t)) return "thunder";
  if (/sleet|ice pellets/.test(t)) return "sleet";
  if (/snow|blizzard/.test(t)) return "snow";
  if (/rain|drizzle|shower/.test(t)) return "rain";
  if (/fog|mist|haze/.test(t)) return "fog";
  if (/overcast/.test(t)) return "overcast";
  if (/partly/.test(t)) return "partly";
  if (/cloud/.test(t)) return "cloudy";
  if (/sun|clear/.test(t)) return "sunny";
  return "partly";
}

function weatherGroup(condition) {
  return CODE_TO_GROUP[condition?.code] || groupFromText(condition?.text);
}

function weatherKind(condition, isDay = 1) {
  const group = weatherGroup(condition);
  if (group === "sunny") return isDay ? "sunny" : "clearNight";
  if (group === "partly") return isDay ? "partlyDay" : "partlyNight";
  return group;
}

function weatherIcon(condition, isDay = 1, { animated = false, label = "" } = {}) {
  const kind = weatherKind(condition, isDay);
  const cls = `wi wi--${kind}${animated ? " wi--animated" : ""}`;
  const a11y = label
    ? `role="img" aria-label="${label.replace(/"/g, "&quot;")}"`
    : 'aria-hidden="true"';
  return `<svg class="${cls}" viewBox="0 0 64 64" fill="none" ${a11y}>${ICONS[kind]()}</svg>`;
}

const BACKGROUNDS = {
  sunny: "cloud.jpg",
  clearNight: "sun.jpg",
  partlyDay: "partly.jpg",
  partlyNight: "partly.jpg",
  cloudy: "overcast.jpg",
  overcast: "overcast.jpg",
  fog: "fog.jpg",
  rain: "rain.jpg",
  thunder: "rain.jpg",
  snow: "snow.jpg",
  sleet: "snow.jpg",
};

function weatherBackground(condition, isDay = 1) {
  const file = BACKGROUNDS[weatherKind(condition, isDay)] || "default.jpg";
  return `./public/assets/images/${file}`;
}
