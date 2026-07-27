import { useState, useEffect, useMemo } from 'react'
import './App.css'

const WMO_CODES = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Depositing rime fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
  55: 'Dense drizzle', 56: 'Light freezing drizzle', 57: 'Dense freezing drizzle',
  61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
  66: 'Light freezing rain', 67: 'Heavy freezing rain',
  71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
  77: 'Snow grains', 80: 'Slight rain showers', 81: 'Moderate rain showers',
  82: 'Violent rain showers', 85: 'Slight snow showers', 86: 'Heavy snow showers',
  95: 'Thunderstorm', 96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail',
}

const WEATHER_ICONS = {
  0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
  45: '🌫️', 48: '🌫️', 51: '🌦️', 53: '🌦️', 55: '🌦️',
  56: '🌧️', 57: '🌧️', 61: '🌧️', 63: '🌧️', 65: '🌧️',
  66: '🌧️', 67: '🌧️', 71: '🌨️', 73: '🌨️', 75: '🌨️', 77: '❄️',
  80: '🌦️', 81: '🌦️', 82: '🌦️', 85: '🌨️', 86: '🌨️',
  95: '⛈️', 96: '⛈️', 99: '⛈️',
}

const WX_BG_DARK = {
  clear: ['#1a1a3e', '#0f172a'],
  clearDay: ['#1e3a5f', '#0f172a'],
  cloudy: ['#1e293b', '#0f172a'],
  rain: ['#0c1e3a', '#0f172a'],
  snow: ['#1e293b', '#1a1a2e'],
  thunder: ['#1a0a2e', '#0f172a'],
  fog: ['#1e293b', '#1a1a2e'],
  night: ['#0a0a1a', '#0f172a'],
}

const WX_BG_LIGHT = {
  clear: ['#fef3c7', '#fde68a'],
  clearDay: ['#fef9c3', '#fde68a'],
  cloudy: ['#e2e8f0', '#cbd5e1'],
  rain: ['#dbeafe', '#bfdbfe'],
  snow: ['#f1f5f9', '#e2e8f0'],
  thunder: ['#e4e4e7', '#d4d4d8'],
  fog: ['#f1f5f9', '#e2e8f0'],
  night: ['#1e293b', '#0f172a'],
}

function getWeatherTheme(code, isDay) {
  if (code === 0 || code === 1) return isDay ? 'clearDay' : 'clear'
  if (code === 2 || code === 3) return 'cloudy'
  if (code >= 45 && code < 51) return 'fog'
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return 'snow'
  if (code >= 95) return 'thunder'
  return 'cloudy'
}

function getWindDirection(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

function getUVLevel(uvi) {
  if (uvi <= 2) return { label: 'Low', color: '#34d399' }
  if (uvi <= 5) return { label: 'Moderate', color: '#fbbf24' }
  if (uvi <= 7) return { label: 'High', color: '#f97316' }
  if (uvi <= 10) return { label: 'Very High', color: '#f87171' }
  return { label: 'Extreme', color: '#a78bfa' }
}

function getPressureTrend(pressure) {
  if (pressure > 1025) return 'High - stable weather'
  if (pressure > 1013) return 'Normal - fair conditions'
  if (pressure > 1000) return 'Slightly low - possible change'
  return 'Low - unsettled weather likely'
}

function formatTime(timeStr) {
  const d = new Date(timeStr)
  return d.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', hour12: false })
}

function getDayName(dateStr) {
  return new Date(dateStr).toLocaleDateString('en', { weekday: 'short' })
}

function getMonthDay(dateStr) {
  return new Date(dateStr).toLocaleDateString('en', { month: 'short', day: 'numeric' })
}

async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat, longitude: lon,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,uv_index,cloud_cover',
    hourly: 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m,relative_humidity_2m,apparent_temperature,uv_index',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max,sunrise,sunset,precipitation_hours',
    timezone: 'auto',
    forecast_days: '7',
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!res.ok) throw new Error('Failed to fetch weather')
  return res.json()
}

async function searchCity(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to search city')
  return res.json()
}

function TempChart({ daily }) {
  if (!daily || !daily.time) return null
  const days = daily.time.slice(0, 7)
  const highs = daily.temperature_2m_max.slice(0, 7)
  const lows = daily.temperature_2m_min.slice(0, 7)
  const allTemps = [...highs, ...lows]
  const minT = Math.floor(Math.min(...allTemps) - 2)
  const maxT = Math.ceil(Math.max(...allTemps) + 2)
  const range = maxT - minT || 1
  const w = 600, h = 200, pad = { top: 20, right: 16, bottom: 32, left: 40 }
  const chartW = w - pad.left - pad.right
  const chartH = h - pad.top - pad.bottom
  const stepX = chartW / (days.length - 1)

  const toY = (v) => pad.top + chartH - ((v - minT) / range) * chartH
  const toX = (i) => pad.left + i * stepX

  const highPath = highs.map((t, i) => `${i === 0 ? 'M' : 'L'}${toX(i)},${toY(t)}`).join('')
  const lowPath = lows.map((t, i) => `${i === 0 ? 'M' : 'L'}${toX(i)},${toY(t)}`).join('')

  const areaPath = `${highPath} L${toX(days.length - 1)},${toY(lows[lows.length - 1])} ${lows.map((t, i) => {
    const idx = days.length - 1 - i
    return `L${toX(idx)},${toY(lows[idx])}`
  }).reverse().join(' ')} Z`

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="temp-chart-svg" preserveAspectRatio="xMidYMid meet">
      {[0.25, 0.5, 0.75].map((frac) => (
        <line key={frac} x1={pad.left} y1={pad.top + chartH * frac} x2={w - pad.right} y2={pad.top + chartH * frac} stroke="rgba(148,163,184,0.1)" strokeWidth="1" />
      ))}
      <text x={pad.left - 8} y={pad.top + 4} fill="var(--text-muted)" fontSize="10" textAnchor="end">{Math.round(maxT)}°</text>
      <text x={pad.left - 8} y={pad.top + chartH / 2 + 4} fill="var(--text-muted)" fontSize="10" textAnchor="end">{Math.round((maxT + minT) / 2)}°</text>
      <text x={pad.left - 8} y={pad.top + chartH + 4} fill="var(--text-muted)" fontSize="10" textAnchor="end">{Math.round(minT)}°</text>
      <path d={areaPath} fill="url(#tempGrad)" opacity="0.15" />
      <defs>
        <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--danger)" />
          <stop offset="100%" stopColor="var(--accent)" />
        </linearGradient>
      </defs>
      <path d={highPath} fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d={lowPath} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {highs.map((t, i) => (
        <circle key={`h${i}`} cx={toX(i)} cy={toY(t)} r="3" fill="var(--danger)" stroke="var(--bg)" strokeWidth="1.5" />
      ))}
      {lows.map((t, i) => (
        <circle key={`l${i}`} cx={toX(i)} cy={toY(t)} r="3" fill="var(--accent)" stroke="var(--bg)" strokeWidth="1.5" />
      ))}
      {days.map((d, i) => (
        <text key={d} x={toX(i)} y={h - 4} fill="var(--text-muted)" fontSize="10" textAnchor="middle">{getDayName(d)}</text>
      ))}
      <text x={pad.left} y={h - 16} fill="var(--text-muted)" fontSize="9">▴ High</text>
      <text x={pad.left + 50} y={h - 16} fill="var(--text-muted)" fontSize="9">▾ Low</text>
    </svg>
  )
}

function PrecipChart({ daily }) {
  if (!daily || !daily.time) return null
  const days = daily.time.slice(0, 7)
  const precips = daily.precipitation_sum.slice(0, 7)
  const maxP = Math.max(...precips, 1)

  return (
    <div className="precip-chart">
      {days.map((d, i) => (
        <div key={d} className="precip-bar-wrap">
          <div className="precip-bar" style={{ height: `${(precips[i] / maxP) * 80}px`, opacity: precips[i] > 0 ? 1 : 0.2 }}>
            <span className="precip-value">{precips[i].toFixed(1)}</span>
          </div>
          <span className="precip-label">{getDayName(d)}</span>
        </div>
      ))}
    </div>
  )
}

function WindAnalysis({ daily }) {
  if (!daily || !daily.time) return null
  const speeds = daily.wind_speed_10m_max.slice(0, 7)
  const avg = (speeds.reduce((a, b) => a + b, 0) / speeds.length).toFixed(1)
  const max = Math.max(...speeds)
  const maxDay = daily.time[speeds.indexOf(max)]
  const gustHigh = daily.wind_gusts_10m_max ? Math.max(...daily.wind_gusts_10m_max.slice(0, 7)) : 0

  return (
    <div className="analysis-grid">
      <div className="analysis-stat">
        <span className="stat-label">Avg Wind</span>
        <span className="stat-value">{avg} <small>km/h</small></span>
      </div>
      <div className="analysis-stat">
        <span className="stat-label">Max Gust</span>
        <span className="stat-value">{gustHigh.toFixed(0)} <small>km/h</small></span>
      </div>
      <div className="analysis-stat">
        <span className="stat-label">Windiest Day</span>
        <span className="stat-value">{getMonthDay(maxDay)}</span>
      </div>
      <div className="analysis-stat">
        <span className="stat-label">Peak Speed</span>
        <span className="stat-value">{max.toFixed(0)} <small>km/h</small></span>
      </div>
    </div>
  )
}

function WeatherInsights({ daily, current }) {
  if (!daily || !daily.time || !current) return null
  const highs = daily.temperature_2m_max
  const lows = daily.temperature_2m_min
  const codes = daily.weather_code
  const precips = daily.precipitation_sum
  const avgHigh = (highs.reduce((a, b) => a + b, 0) / highs.length).toFixed(1)
  const avgLow = (lows.reduce((a, b) => a + b, 0) / lows.length).toFixed(1)
  const totalRain = precips.reduce((a, b) => a + b, 0).toFixed(1)
  const rainDays = precips.filter((p) => p > 0).length
  const clearDays = codes.filter((c) => c === 0 || c === 1).length
  const feelsLike = current.apparent_temperature
  const actual = current.temperature_2m
  const feelsDiff = feelsLike - actual

  let feelText = ''
  if (Math.abs(feelsDiff) < 2) feelText = 'feels close to the actual temperature'
  else if (feelsDiff > 0) feelText = `feels ${Math.round(Math.abs(feelsDiff))}° warmer than actual`
  else feelText = `feels ${Math.round(Math.abs(feelsDiff))}° cooler than actual`

  return (
    <div className="insights">
      <p>
        <strong>Week Overview:</strong> Average high of {avgHigh}°C and low of {avgLow}°C.
        {clearDays >= 4 ? ' Mostly clear skies expected.' : rainDays >= 4 ? ' Multiple rainy days ahead.' : ' Mixed conditions this week.'}
        {' '}{totalRain > 0 ? `Total precipitation: ${totalRain}mm across ${rainDays} day${rainDays > 1 ? 's' : ''}.` : 'No precipitation expected.'}
      </p>
      <p>
        <strong>Current:</strong> It {feelText}. {current.wind_speed_10m > 30 ? 'Windy conditions today.' : current.wind_speed_10m > 15 ? 'A gentle breeze is blowing.' : 'Calm winds.'}
        {' '}{current.uv_index > 5 ? 'UV index is high — sunscreen recommended.' : current.uv_index > 2 ? 'Moderate UV today.' : 'Low UV levels.'}
      </p>
      <p>
        <strong>Recommendations:</strong>{' '}
        {current.weather_code >= 61 && current.weather_code <= 67 ? 'Bring an umbrella! Rain is expected.' :
         current.weather_code >= 71 && current.weather_code <= 77 ? 'Bundle up — snow is falling.' :
         current.weather_code >= 95 ? 'Stay indoors — thunderstorm warning.' :
         current.temperature_2m > 30 ? 'Stay hydrated and avoid peak sun hours.' :
         current.temperature_2m < 5 ? 'Dress warmly, it\'s cold outside.' :
         current.weather_code <= 1 ? 'Great day to go outside! Enjoy the clear weather.' :
         'A fair day — enjoy moderately.'}
      </p>
    </div>
  )
}

function HourlyForecast({ hourly }) {
  if (!hourly || !hourly.time) return null
  const now = new Date()
  const currentHour = now.getHours()
  const todayStr = now.toISOString().split('T')[0]
  const startIdx = hourly.time.findIndex((t) => {
    const d = new Date(t)
    return d.toISOString().split('T')[0] === todayStr && d.getHours() >= currentHour
  })
  const slice = hourly.time.slice(startIdx, startIdx + 24)
  if (slice.length === 0) return null

  return (
    <div className="hourly-scroll">
      {slice.map((t, i) => {
        const idx = startIdx + i
        const h = new Date(t).getHours()
        const code = hourly.weather_code[idx]
        const temp = Math.round(hourly.temperature_2m[idx])
        const precip = hourly.precipitation_probability[idx]
        return (
          <div key={t} className={`hourly-cell ${i === 0 ? 'now' : ''}`}>
            <span className="hourly-time">{i === 0 ? 'Now' : `${h}:00`}</span>
            <span className="hourly-icon">{WEATHER_ICONS[code] || '🌡️'}</span>
            <span className="hourly-temp">{temp}°</span>
            {precip > 0 && <span className="hourly-precip">{precip}%</span>}
          </div>
        )
      })}
    </div>
  )
}

function App() {
  const [weather, setWeather] = useState(null)
  const [daily, setDaily] = useState(null)
  const [hourly, setHourly] = useState(null)
  const [city, setCity] = useState('')
  const [country, setCountry] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('today')
  const [theme, setTheme] = useState(() => localStorage.getItem('wv-theme') || 'dark')

  const timeOfDay = useMemo(() => {
    if (daily && daily.sunrise && daily.sunset) {
      const now = new Date()
      const sunrise = new Date(daily.sunrise[0])
      const sunset = new Date(daily.sunset[0])
      return now >= sunrise && now < sunset
    }
    const h = new Date().getHours()
    return h >= 6 && h < 20
  }, [daily])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('wv-theme', theme)
  }, [theme])

  useEffect(() => {
    if (!weather || !weather.weather_code) {
      document.body.style.background = ''
      return
    }
    const wTheme = getWeatherTheme(weather.weather_code, timeOfDay)
    const bg = theme === 'light' ? WX_BG_LIGHT[wTheme] : WX_BG_DARK[wTheme]
    if (bg) document.body.style.background = `linear-gradient(135deg, ${bg[0]}, ${bg[1]})`
    return () => { document.body.style.background = '' }
  }, [weather, theme, timeOfDay])

  useEffect(() => {
    if (!navigator.geolocation) {
      setLoading(false)
      setError('Geolocation is not supported')
      return
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const data = await fetchWeather(latitude, longitude)
          setWeather(data.current)
          setDaily(data.daily)
          setHourly(data.hourly)
          setCity(`${data.daily.time[0]} (current location)`)
        } catch { setError('Could not load weather data') }
        setLoading(false)
      },
      () => {
        setLoading(false)
        setError('Location access denied. Search for a city above.')
      }
    )
  }, [])

  async function handleSearch(e) {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setLoading(true); setError(null); setSuggestions([])
    try {
      const geo = await searchCity(searchQuery)
      if (!geo.results || geo.results.length === 0) {
        setError('City not found'); setLoading(false); return
      }
      const { latitude, longitude, name, country: c } = geo.results[0]
      const data = await fetchWeather(latitude, longitude)
      setWeather(data.current); setDaily(data.daily); setHourly(data.hourly)
      setCity(name); setCountry(c || '')
    } catch { setError('Failed to load weather data') }
    setLoading(false)
  }

  async function handleInputChange(value) {
    setSearchQuery(value)
    if (value.length < 2) { setSuggestions([]); return }
    try {
      const geo = await searchCity(value)
      setSuggestions(geo.results || [])
    } catch { setSuggestions([]) }
  }

  async function selectSuggestion(s) {
    setSearchQuery(s.name); setSuggestions([]); setLoading(true); setError(null)
    try {
      const data = await fetchWeather(s.latitude, s.longitude)
      setWeather(data.current); setDaily(data.daily); setHourly(data.hourly)
      setCity(s.name); setCountry(s.country || '')
    } catch { setError('Failed to load weather data') }
    setLoading(false)
  }

  const uv = weather ? getUVLevel(weather.uv_index) : null

  if (loading) {
    return (
      <div className="app">
        <div className="loading-screen">
          <div className="loader-icon">🌤️</div>
          <div className="loader-text">Loading weather...</div>
          <div className="loader-bar"><div className="loader-fill" /></div>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <div className="brand">
            <span className="brand-icon">⛅</span>
            <span className="brand-name">weatherllyy</span>
          </div>
          <button className="theme-toggle" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme" title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72 1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            )}
          </button>
          <form onSubmit={handleSearch} className="search-form">
            <div className="search-box">
              <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input type="text" placeholder="Search city..." value={searchQuery} onChange={(e) => handleInputChange(e.target.value)} />
              {searchQuery && <button type="button" className="search-clear" onClick={() => { setSearchQuery(''); setSuggestions([]) }}>✕</button>}
            </div>
            {suggestions.length > 0 && (
              <div className="suggestions">
                {suggestions.map((s, i) => (
                  <button key={i} type="button" className="suggestion-item" onClick={() => selectSuggestion(s)}>
                    <span className="suggestion-name">{s.name}</span>
                    <span className="suggestion-region">{s.admin1 ? `${s.admin1}, ` : ''}{s.country}</span>
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>
        {error && <div className="error-banner"><span>⚠️</span> {error}</div>}
      </header>

      {weather && (
        <>
          {/* Current Weather Hero */}
          <section className="hero">
            <div className="hero-city">{city}{country ? `, ${country}` : ''}</div>
            <div className="hero-main">
              <div className="hero-icon-wrap">
                <span className="hero-icon">{WEATHER_ICONS[weather.weather_code] || '🌡️'}</span>
              </div>
              <div className="hero-temp-wrap">
                <span className="hero-temp">{Math.round(weather.temperature_2m)}°</span>
                <span className="hero-desc">{WMO_CODES[weather.weather_code] || 'Unknown'}</span>
              </div>
            </div>

            <div className="hero-stats">
              <div className="hero-stat">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="stat-icon"><path d="M12 3v12m0 0-3-3m3 3 3-3"/><path d="M5 21h14"/></svg>
                <span className="stat-num">{Math.round(weather.apparent_temperature)}°</span>
                <span className="stat-lbl">Feels like</span>
              </div>
              <div className="hero-stat">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="stat-icon"><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
                <span className="stat-num">{weather.relative_humidity_2m}%</span>
                <span className="stat-lbl">Humidity</span>
              </div>
              <div className="hero-stat">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="stat-icon"><path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/></svg>
                <span className="stat-num">{Math.round(weather.wind_speed_10m)}</span>
                <span className="stat-lbl">Wind <small>({getWindDirection(weather.wind_direction_10m)})</small></span>
              </div>
              <div className="hero-stat">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="stat-icon"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
                <span className="stat-num">{weather.uv_index.toFixed(1)}</span>
                <span className="stat-lbl" style={{ color: uv?.color }}>UV {uv?.label}</span>
              </div>
              <div className="hero-stat">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="stat-icon"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span className="stat-num">{Math.round(weather.pressure_msl)}</span>
                <span className="stat-lbl">hPa</span>
              </div>
            </div>
          </section>

          {/* Tabs */}
          <div className="tabs">
            <button className={`tab ${activeTab === 'today' ? 'active' : ''}`} onClick={() => setActiveTab('today')}>Today</button>
            <button className={`tab ${activeTab === 'week' ? 'active' : ''}`} onClick={() => setActiveTab('week')}>Week</button>
            <button className={`tab ${activeTab === 'analysis' ? 'active' : ''}`} onClick={() => setActiveTab('analysis')}>Analysis</button>
          </div>

          {activeTab === 'today' && (
            <>
              {/* Hourly Forecast */}
              <section className="card">
                <div className="card-header">
                  <h3>Hourly Forecast</h3>
                  <span className="card-badge">24h</span>
                </div>
                <HourlyForecast hourly={hourly} />
              </section>

              {/* Additional Metrics */}
              <section className="card">
                <div className="card-header">
                  <h3>Conditions</h3>
                </div>
                <div className="metrics-grid">
                  <div className="metric">
                    <span className="metric-icon">☁️</span>
                    <span className="metric-val">{weather.cloud_cover}%</span>
                    <span className="metric-lbl">Cloud Cover</span>
                  </div>
                  <div className="metric">
                    <span className="metric-icon">💨</span>
                    <span className="metric-val">{Math.round(weather.wind_gusts_10m)} <small>km/h</small></span>
                    <span className="metric-lbl">Wind Gust</span>
                  </div>
                  <div className="metric">
                    <span className="metric-icon">🌡️</span>
                    <span className="metric-val">{Math.round(weather.apparent_temperature - weather.temperature_2m)}°</span>
                    <span className="metric-lbl">Feels Diff</span>
                  </div>
                  <div className="metric">
                    <span className="metric-icon">🛡️</span>
                    <span className="metric-val">{getPressureTrend(weather.pressure_msl).split(' - ')[0]}</span>
                    <span className="metric-lbl">Pressure</span>
                  </div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'week' && (
            <>
              {/* 7-Day Forecast */}
              <section className="card">
                <div className="card-header">
                  <h3>7-Day Forecast</h3>
                </div>
                <div className="week-list">
                  {daily.time.map((date, i) => {
                    const code = daily.weather_code[i]
                    const high = Math.round(daily.temperature_2m_max[i])
                    const low = Math.round(daily.temperature_2m_min[i])
                    const precip = daily.precipitation_sum[i]
                    const pop = daily.precipitation_probability_max[i]
                    const allHighs = daily.temperature_2m_max.slice(0, 7)
                    const allLows = daily.temperature_2m_min.slice(0, 7)
                    const maxOfAll = Math.max(...allHighs)
                    const minOfAll = Math.min(...allLows)
                    const range = maxOfAll - minOfAll || 1
                    const barL = ((low - minOfAll) / range) * 100
                    const barW = ((high - low) / range) * 100
                    return (
                      <div key={date} className="week-day">
                        <span className="week-day-name">{i === 0 ? 'Today' : getDayName(date)}</span>
                        <span className="week-date">{getMonthDay(date)}</span>
                        <span className="week-icon">{WEATHER_ICONS[code] || '🌡️'}</span>
                        <div className="week-temp-bar-wrap">
                          <div className="week-temp-bar" style={{ marginLeft: `${barL}%`, width: `${Math.max(barW, 4)}%` }}>
                            <div className="week-temp-fill" />
                          </div>
                        </div>
                        <span className="week-high">{high}°</span>
                        <span className="week-low">{low}°</span>
                        <span className="week-precip">{precip > 0 ? `${precip}mm` : '—'}</span>
                        {pop > 0 && <span className="week-pop">{pop}%</span>}
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* Sunrise/Sunset */}
              {daily.sunrise && daily.sunset && (
                <section className="card">
                  <div className="card-header"><h3>Sunrise & Sunset</h3></div>
                  <div className="sun-grid">
                    {daily.time.slice(0, 7).map((date, i) => (
                      <div key={date} className="sun-day">
                        <span className="sun-label">{i === 0 ? 'Today' : getDayName(date)}</span>
                        <span className="sun-item">🌅 {formatTime(daily.sunrise[i])}</span>
                        <span className="sun-item">🌇 {formatTime(daily.sunset[i])}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {activeTab === 'analysis' && (
            <>
              {/* Temperature Chart */}
              <section className="card">
                <div className="card-header">
                  <h3>Temperature Trend</h3>
                  <span className="card-badge">Highs & Lows</span>
                </div>
                <TempChart daily={daily} />
              </section>

              {/* Precipitation */}
              <section className="card">
                <div className="card-header">
                  <h3>Precipitation</h3>
                  <span className="card-badge">mm</span>
                </div>
                <div className="precip-section">
                  <PrecipChart daily={daily} />
                  <div className="precip-total">
                    <span className="precip-total-val">{daily.precipitation_sum.slice(0, 7).reduce((a, b) => a + b, 0).toFixed(1)}mm</span>
                    <span className="precip-total-lbl">Total this week</span>
                  </div>
                </div>
              </section>

              {/* Wind Analysis */}
              <section className="card">
                <div className="card-header">
                  <h3>Wind Analysis</h3>
                  <span className="card-badge">Weekly</span>
                </div>
                <WindAnalysis daily={daily} />
              </section>

              {/* Weather Insights */}
              <section className="card insights-card">
                <div className="card-header">
                  <h3>Weather Insights</h3>
                  <span className="card-badge">AI Summary</span>
                </div>
                <WeatherInsights daily={daily} current={weather} />
              </section>
            </>
          )}
        </>
      )}

      <footer className="footer">
        <p>Powered by <a href="https://open-meteo.com" target="_blank" rel="noopener noreferrer">Open-Meteo</a></p>
      </footer>
    </div>
  )
}

export default App
