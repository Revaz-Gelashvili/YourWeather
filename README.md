# YourWeather

Weather forecast: current conditions, highlights, next 24 hours and a multi-day forecast for any city. Data comes from [WeatherAPI.com](https://www.weatherapi.com/); when the service can't be reached the page shows sample data.

## Features

- City search, quick city chips and "use my location"
- Line SVG icon set for UI and weather conditions
- Light / dark theme (follows the system by default) and °C / °F, both remembered
- Responsive layout with a slide-out menu on mobile

## Development

Open `index.html` through any static server, e.g. `python3 -m http.server`.

Styles are written in SCSS (`scss/`) and compiled to `public/css/style.css`:

```bash
npx sass scss/style.scss public/css/style.css --no-source-map --style=compressed
```
