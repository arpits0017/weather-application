# ⛅ weatherllyy

A beautiful, feature-rich weather app built with **React + Vite**. It provides real-time weather conditions, detailed forecasts, and analytical insights with a polished glassmorphism UI.

**Live demo:** https://arpits0017.github.io/weather-application/

---

## ✨ Features

- **Current Weather** — live temperature, feels-like, humidity, wind (speed + direction), UV index, pressure, and cloud cover
- **24-Hour Hourly Forecast** — scrollable hourly breakdown with temperatures and precipitation probability
- **7-Day Forecast** — daily high/low with temperature range bars, precipitation, and day-by-day dates
- **Analysis Dashboard**
  - 📈 Temperature trend chart (highs & lows)
  - 🌧️ Precipitation bar chart with weekly total
  - 💨 Wind analysis (avg speed, max gust, windiest day)
  - 🤖 AI-style weather insights & recommendations
- **Sunrise & Sunset** — daily schedule for the whole week
- **City Search** — autocomplete with region suggestions
- **Geolocation** — automatically detects your location on load
- **Dark & Light Themes** — toggle with one click, saved to your browser
- **Dynamic Backgrounds** — gradient changes based on current weather and time of day
- **Fully Responsive** — optimized for mobile, tablet, and desktop

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| [React 19](https://react.dev) | UI framework |
| [Vite](https://vitejs.dev) | Build tool & dev server |
| [Open-Meteo API](https://open-meteo.com) | Weather & geocoding data |
| [gh-pages](https://www.npmjs.com/package/gh-pages) | GitHub Pages deployment |
| [Oxlint](https://oxc.rs) | Linting |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ (LTS recommended)
- npm (comes with Node.js)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/arpits0017/weather-application.git
cd weather-application

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

Open http://localhost:5173 in your browser.

> **Note:** No API key is required — Open-Meteo is a free, open weather API.

---

## 📦 Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production (outputs to `dist/`) |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint checks |
| `npm run deploy` | Build & publish to GitHub Pages |

---

## 🌍 Deployment (GitHub Pages)

The app is configured to deploy to GitHub Pages using the `gh-pages` package:

```bash
npm run deploy
```

This runs the pre-deploy build and publishes the `dist/` folder to the `gh-pages` branch.

### First-time setup

1. In your repo **Settings → Pages**, set **Source** to `Deploy from a branch` and select the `gh-pages` branch.
2. Update the `homepage` field in `package.json` to match your Pages URL if the repo name changes.

---

## 📁 Project Structure

```
weather-application/
├── public/            # Static assets (favicon, icons)
├── src/
│   ├── assets/        # Images & icons
│   ├── App.jsx        # Main application component
│   ├── App.css        # Component styles
│   ├── index.css      # Global styles & theme variables
│   └── main.jsx       # React entry point
├── index.html         # HTML entry
├── package.json       # Dependencies & scripts
└── vite.config.js     # Vite configuration
```

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you'd like to change.

---
