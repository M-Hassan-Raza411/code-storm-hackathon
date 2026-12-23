import { useEffect, useState } from 'react'
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, Sun, Wind, Droplets, RefreshCw, MapPin } from 'lucide-react'
import { MapContainer, TileLayer, ZoomControl } from 'react-leaflet'

type CurrentWeather = {
  temperature_2m: number
  apparent_temperature: number
  relative_humidity_2m: number
  precipitation: number
  weather_code: number
  wind_speed_10m: number
  is_day: number
}

type WeatherResponse = { current: CurrentWeather }

const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=24.8607&longitude=67.0011&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day&timezone=Asia%2FKarachi'

function weatherDescription(code: number) {
  if (code === 0) return 'Clear sky'
  if ([1, 2].includes(code)) return 'Mainly clear'
  if (code === 3) return 'Overcast'
  if ([45, 48].includes(code)) return 'Fog'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow'
  if ([95, 96, 99].includes(code)) return 'Thunderstorm'
  return 'Weather conditions'
}

function WeatherIcon({ code, isDay }: { code: number; isDay: number }) {
  if (code === 0 || code === 1) return <Sun size={25} />
  if (code === 2 || code === 3) return <Cloud size={25} />
  if ([45, 48].includes(code)) return <CloudFog size={25} />
  if ([51, 53, 55, 56, 57].includes(code)) return <CloudDrizzle size={25} />
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return <CloudRain size={25} />
  if ([71, 73, 75, 77, 85, 86].includes(code)) return <CloudSnow size={25} />
  if ([95, 96, 99].includes(code)) return <CloudLightning size={25} />
  return isDay ? <Sun size={25} /> : <Cloud size={25} />
}

export default function MapPanel() {
  const [weather, setWeather] = useState<CurrentWeather | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadWeather(signal?: AbortSignal) {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(WEATHER_URL, { signal })
      if (!response.ok) throw new Error('Weather service is temporarily unavailable.')
      const data = await response.json() as WeatherResponse
      setWeather(data.current)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'Could not load current weather.')
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    void loadWeather(controller.signal)
    return () => controller.abort()
  }, [])

  return (
    <section className="map-workspace">
      <div className="map-intro">
        <div>
          <span className="section-kicker">GEOSPATIAL FOUNDATION</span>
          <h2>Explore the city.</h2>
          <p>An interactive OpenStreetMap view with live conditions from Open-Meteo. No API key required.</p>
        </div>
        <div className="map-source"><span /> OPEN DATA SOURCES</div>
      </div>
      <div className="map-layout">
        <div className="map-frame">
          <div className="map-overlay-label"><MapPin size={13} /><span>KARACHI, PAKISTAN</span><small>DEFAULT VIEW</small></div>
          <MapContainer center={[24.8607, 67.0011]} zoom={11} scrollWheelZoom zoomControl={false} className="leaflet-map">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ZoomControl position="bottomright" />
          </MapContainer>
        </div>
        <aside className="map-weather-card">
          <div className="map-panel-kicker"><span className="api-live-dot" /> LIVE CITY CONDITIONS</div>
          <div className="weather-place">Karachi <span>PK</span></div>
          {loading && <div className="weather-loading"><span className="loading-orbit" />Fetching current conditions…</div>}
          {error && <div className="weather-error"><p>{error}</p><button onClick={() => void loadWeather()}><RefreshCw size={13} /> Try again</button></div>}
          {weather && !loading && <>
            <div className="weather-main"><WeatherIcon code={weather.weather_code} isDay={weather.is_day} /><div className="weather-temperature">{Math.round(weather.temperature_2m)}°<small>C</small></div></div>
            <div className="weather-state">{weatherDescription(weather.weather_code)}</div>
            <div className="weather-feels">Feels like {Math.round(weather.apparent_temperature)}°C</div>
            <div className="weather-details">
              <div><Droplets size={15} /><span><small>HUMIDITY</small><strong>{weather.relative_humidity_2m}%</strong></span></div>
              <div><Wind size={15} /><span><small>WIND</small><strong>{Math.round(weather.wind_speed_10m)} km/h</strong></span></div>
              <div><CloudRain size={15} /><span><small>PRECIPITATION</small><strong>{weather.precipitation} mm</strong></span></div>
            </div>
            <button className="weather-refresh" onClick={() => void loadWeather()}><RefreshCw size={13} /> Refresh conditions</button>
          </>}
          <a className="weather-credit" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo ↗</a>
        </aside>
      </div>
      <p className="map-disclaimer">Map tiles © OpenStreetMap contributors. Weather values are current model data, not emergency or safety alerts. Map opens centred on Karachi as a neutral demo location; no device location is collected.</p>
    </section>
  )
}
