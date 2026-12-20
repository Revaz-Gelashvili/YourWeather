// Line weather icons (24x24, stroke = currentColor). Shared shapes and masks live in the sprite in index.html.

const MOON_PATH = "M20.5 14.3A8.5 8.5 0 1 1 9.7 3.5a6.8 6.8 0 0 0 10.8 10.8z";

// Scaled shapes keep the same visual stroke width via --wi-sw (set in CSS).
const keepStroke = (scale) => ` style="stroke-width:calc(var(--wi-sw) / ${scale})"`;

const cloud = (transform = "", scale = 1) =>
  `<use href="#wi-cloud"${transform ? ` transform="${transform}"` : ""}${scale !== 1 ? keepStroke(scale) : ""}/>`;

const rays = (cx, cy, rIn, rOut) =>
  Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 4) * i;
    const f = (r, fn) => (fn === "x" ? cx + Math.cos(a) * r : cy + Math.sin(a) * r).toFixed(2);
    return `M${f(rIn, "x")} ${f(rIn, "y")}L${f(rOut, "x")} ${f(rOut, "y")}`;
  }).join("");

const sun = (cx, cy, r, rIn, rOut) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}"/><path d="${rays(cx, cy, rIn, rOut)}"/>`;

const PRECIP = "translate(0 -3)";
const PARTLY = ["translate(4 5) scale(.82)", 0.82];
const DOT = ' style="stroke-width:calc(var(--wi-sw) * 1.5)"';

const ICONS = {
  sunny: () => sun(12, 12, 4, 7, 9.5),
  clearNight: () => `<path d="${MOON_PATH}"/>`,
  partlyDay: () => `<g mask="url(#m-partly)">${sun(8.5, 8.5, 3.2, 5.5, 7.3)}</g>${cloud(...PARTLY)}`,
  partlyNight: () =>
    `<g mask="url(#m-partly)"><path d="${MOON_PATH}" transform="translate(1 .5) scale(.58)"${keepStroke(0.58)}/></g>${cloud(...PARTLY)}`,
  cloudy: () => cloud(),
  overcast: () =>
    `<g mask="url(#m-overcast)">${cloud("translate(7 -1) scale(.65)", 0.65)}</g>${cloud("translate(-1 4) scale(.9)", 0.9)}`,
  fog: () => `${cloud(PRECIP)}<path d="M5 18.5h14M7 21.5h10"/>`,
  rain: () => `${cloud(PRECIP)}<path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>`,
  snow: () =>
    `${cloud(PRECIP)}<path d="M8 18.5v.01M12 18.5v.01M16 18.5v.01M10 21.5v.01M14 21.5v.01"${DOT}/>`,
  sleet: () =>
    `${cloud(PRECIP)}<path d="M8 18l-1 3M16 18l-1 3"/><path d="M12 19v.01M11.5 22v.01"${DOT}/>`,
  thunder: () => `${cloud(PRECIP)}<path d="M12.5 15.5 10.5 19h3l-2 3.5"/>`,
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

function weatherIcon(condition, isDay = 1, { label = "" } = {}) {
  const kind = weatherKind(condition, isDay);
  const a11y = label
    ? `role="img" aria-label="${label.replace(/"/g, "&quot;")}"`
    : 'aria-hidden="true"';
  return `<svg class="wi wi--${kind}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ${a11y}>${ICONS[kind]()}</svg>`;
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
