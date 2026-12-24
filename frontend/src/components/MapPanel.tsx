import { useEffect, useState, type FormEvent } from 'react'
import 'leaflet/dist/leaflet.css'
import '../styles/forecast.css'
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, Sun, Wind, Droplets, RefreshCw, MapPin, Clock3, CloudSun, Search, X, ArrowUpRight } from 'lucide-react'
import { MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet'

type CurrentWeather = {
  time: string
  temperature_2m: number
  apparent_temperature: number
  relative_humidity_2m: number
  precipitation: number
  weather_code: number
  wind_speed_10m: number
  is_day: number
}
type HourlyWeather = {
  time: string[]
  temperature_2m: number[]
  precipitation_probability: number[]
  precipitation: number[]
  weather_code: number[]
}
type WeatherResponse = { current: CurrentWeather; hourly: HourlyWeather }
type PlaceFeature = {
  geometry: { coordinates: [number, number] }
  properties: {
    name?: string
    street?: string
    district?: string
    city?: string
    state?: string
    country?: string
  }
}
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=24.8607&longitude=67.0011&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&forecast_days=1&timezone=Asia%2FKarachi'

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

function WeatherIcon({ code, isDay, size = 25 }: { code: number; isDay: number; size?: number }) {
  if (code === 0 || code === 1) return <Sun size={size} />
  if ([2, 3].includes(code)) return <Cloud size={size} />
  if ([45, 48].includes(code)) return <CloudFog size={size} />
  if ([51, 53, 55, 56, 57].includes(code)) return <CloudDrizzle size={size} />
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return <CloudRain size={size} />
  if ([71, 73, 75, 77, 85, 86].includes(code)) return <CloudSnow size={size} />
  if ([95, 96, 99].includes(code)) return <CloudLightning size={size} />
  return isDay ? <Sun size={size} /> : <Cloud size={size} />
}

function formatHour(value: string) {
  return new Intl.DateTimeFormat('en-PK', { hour: 'numeric', timeZone: 'Asia/Karachi' }).format(new Date(value))
}

function MapSearchControl() {
  const map = useMap()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PlaceFeature[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function searchPlaces(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    if (!term || loading) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const url = new URL('https://photon.komoot.io/api/')
      url.searchParams.set('q', term)
      url.searchParams.set('limit', '5')
      url.searchParams.set('lang', 'en')
      const response = await fetch(url)
      if (!response.ok) throw new Error('Place search is temporarily unavailable.')
      const data = await response.json() as { features?: PlaceFeature[] }
      const places = data.features ?? []
      if (!places.length) {
        setError('No matching places found. Try a nearby landmark or area.')
      } else {
        setResults(places)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not search places.')
    } finally {
      setLoading(false)
    }
  }

  function selectPlace(place: PlaceFeature) {
    const [longitude, latitude] = place.geometry.coordinates
    map.flyTo([latitude, longitude], 15, { duration: 1.1 })
    const p = place.properties
    setQuery([p.name, p.district || p.city, p.state].filter((part, index, all) => part && all.indexOf(part) === index).join(', '))
    setResults([])
    setError('')
  }

  return (
    <div className="map-search-control">
      <form className="map-search-form" onSubmit={searchPlaces}>
        <Search size={15} />
        <input aria-label="Search places on the map" placeholder="Find a place or area…" value={query} onChange={(event) => { setQuery(event.target.value); setResults([]); setError('') }} />
        {query && <button type="button" className="map-search-clear" aria-label="Clear search" onClick={() => { setQuery(''); setResults([]); setError('') }}><X size={14} /></button>}
        <button type="submit" aria-label="Search map" disabled={loading || !query.trim()}>{loading ? <span className="search-spinner" /> : <ArrowUpRight size={15} />}</button>
      </form>
      {error && <div className="map-search-message">{error}</div>}
      {results.length > 0 && <div className="map-search-results">{results.map((place, index) => {
        const p = place.properties
        const title = p.name || p.street || 'Unnamed place'
        const detail = [p.district || p.city, p.state, p.country].filter(Boolean).join(', ')
        return <button type="button" key={`${title}-${index}`} onClick={() => selectPlace(place)}><MapPin size={14} /><span><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight size={13} /></button>
      })}</div>}
      <span className="map-search-credit">Search by Photon · OpenStreetMap data</span>
    </div>
  )
}

export default function MapPanel() {
  const [weather, setWeather] = useState<CurrentWeather | null>(null)
  const [hourly, setHourly] = useState<Array<{ time: string; temperature: number; rainChance: number; code: number }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)

  async function loadWeather(signal?: AbortSignal) {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(WEATHER_URL, { signal })
      if (!response.ok) throw new Error('Weather service is temporarily unavailable.')
      const data = await response.json() as WeatherResponse
      const currentIndex = data.hourly.time.findIndex((time) => time >= data.current.time)
      const start = Math.max(0, currentIndex)
      const nextHours = data.hourly.time.slice(start, start + 6).map((time, index) => ({
        time,
        temperature: data.hourly.temperature_2m[start + index],
        rainChance: data.hourly.precipitation_probability[start + index],
        code: data.hourly.weather_code[start + index],
      }))
      setWeather(data.current)
      setHourly(nextHours)
      setUpdatedAt(new Date())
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

  const maxRainChance = Math.max(20, ...hourly.map((hour) => hour.rainChance))

  return (
    <section className="map-workspace">
      <div className="map-intro">
        <div><span className="section-kicker">GEOSPATIAL FOUNDATION</span><h2>Explore the city.</h2><p>Search the map, explore places, and check current conditions with a six-hour outlook. No API key required.</p></div>
        <div className="map-source"><span /> OPEN DATA SOURCES</div>
      </div>
      <div className="map-layout">
        <div className="map-frame">
          <div className="map-overlay-label"><MapPin size={13} /><span>KARACHI, PAKISTAN</span><small>DEFAULT VIEW</small></div>
          <MapContainer center={[24.8607, 67.0011]} zoom={11} scrollWheelZoom zoomControl={false} className="leaflet-map">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <ZoomControl position="bottomright" />
            <MapSearchControl />
          </MapContainer>
        </div>
        <aside className="map-weather-card">
          <div className="map-panel-kicker"><span className="api-live-dot" /> CURRENT CITY CONDITIONS</div>
          <div className="weather-place">Karachi <span>PK</span></div>
          {loading && !weather && <div className="weather-loading"><span className="loading-orbit" />Fetching current conditions…</div>}
          {error && <div className="weather-error"><p>{error}</p><button onClick={() => void loadWeather()}><RefreshCw size={13} /> Try again</button></div>}
          {weather && <>
            <div className="weather-main"><WeatherIcon code={weather.weather_code} isDay={weather.is_day} /><div className="weather-temperature">{Math.round(weather.temperature_2m)}°<small>C</small></div></div>
            <div className="weather-state">{weatherDescription(weather.weather_code)}</div>
            <div className="weather-feels">Feels like {Math.round(weather.apparent_temperature)}°C</div>
            <div className="weather-details">
              <div><Droplets size={15} /><span><small>HUMIDITY</small><strong>{weather.relative_humidity_2m}%</strong></span></div>
              <div><Wind size={15} /><span><small>WIND</small><strong>{Math.round(weather.wind_speed_10m)} km/h</strong></span></div>
              <div><CloudRain size={15} /><span><small>PRECIPITATION</small><strong>{weather.precipitation} mm</strong></span></div>
            </div>
            <div className="forecast-heading"><span><Clock3 size={13} /> NEXT 6 HOURS</span><span>RAIN CHANCE</span></div>
            <div className="hourly-forecast">
              {hourly.map((hour) => (
                <div className="hourly-item" key={hour.time}>
                  <span className="hourly-time">{formatHour(hour.time)}</span>
                  <WeatherIcon code={hour.code} isDay={1} size={17} />
                  <strong>{Math.round(hour.temperature)}°</strong>
                  <span className="rain-track"><i style={{ width: `${Math.min(100, (hour.rainChance / maxRainChance) * 100)}%` }} /></span>
                  <small>{hour.rainChance}%</small>
                </div>
              ))}
            </div>
            <button className="weather-refresh" onClick={() => void loadWeather()} disabled={loading}><RefreshCw size={13} className={loading ? 'refresh-spinning' : ''} /> {loading ? 'Updating…' : 'Refresh conditions'}</button>
          </>}
          {updatedAt && <div className="weather-updated"><CloudSun size={12} /> Updated {updatedAt.toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })} PKT</div>}
          <a className="weather-credit" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo ↗</a>
        </aside>
      </div>
      <p className="map-disclaimer">Map tiles and place search use OpenStreetMap ecosystem data. Weather values are forecast model data, not emergency or safety alerts. Map opens centred on Karachi as a neutral demo location; no device location is collected.</p>
    </section>
  )
}
