import { useEffect, useMemo, useState, type FormEvent } from 'react'
import 'leaflet/dist/leaflet.css'
import '../styles/forecast.css'
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, Sun, Wind, Droplets, RefreshCw, MapPin, Clock3, CloudSun, Search, X, ArrowUpRight, Plus, LocateFixed, AlertTriangle, Waves, Send } from 'lucide-react'
import { CircleMarker, MapContainer, Popup, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet'

type IssueType = 'Waterlogging' | 'Water shortage' | 'Drain blockage'
type Severity = 'Low' | 'Medium' | 'High'
type Incident = { id: string; type: IssueType; area: string; detail: string; lat: number; lng: number; severity: Severity; time: string; demo?: boolean }
type CurrentWeather = { time: string; temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; precipitation: number; weather_code: number; wind_speed_10m: number; is_day: number }
type HourlyWeather = { time: string[]; temperature_2m: number[]; precipitation_probability: number[]; precipitation: number[]; weather_code: number[] }
type WeatherResponse = { current: CurrentWeather; hourly: HourlyWeather }
type PlaceFeature = { geometry: { coordinates: [number, number] }; properties: { name?: string; street?: string; district?: string; city?: string; state?: string; country?: string } }

const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=24.8607&longitude=67.0011&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&forecast_days=1&timezone=Asia%2FKarachi'
const seedIncidents: Incident[] = [
  { id: 'demo-1', type: 'Waterlogging', area: 'Gulshan-e-Iqbal', detail: 'Illustrative report near a main road.', lat: 24.925, lng: 67.09, severity: 'High', time: '12 min ago', demo: true },
  { id: 'demo-2', type: 'Drain blockage', area: 'North Nazimabad', detail: 'Illustrative drainage observation.', lat: 24.944, lng: 67.035, severity: 'Medium', time: '28 min ago', demo: true },
  { id: 'demo-3', type: 'Water shortage', area: 'DHA Phase 2', detail: 'Illustrative water supply report.', lat: 24.82, lng: 67.06, severity: 'Low', time: '46 min ago', demo: true },
]

function weatherDescription(code: number) {
  if (code === 0) return 'Clear sky'
  if ([1, 2].includes(code)) return 'Mainly clear'
  if (code === 3) return 'Overcast'
  if ([45, 48].includes(code)) return 'Fog'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain'
  if ([95, 96, 99].includes(code)) return 'Thunderstorm'
  return 'Weather conditions'
}
function WeatherIcon({ code, isDay, size = 22 }: { code: number; isDay: number; size?: number }) {
  if (code <= 1) return <Sun size={size}/>
  if ([2, 3].includes(code)) return <Cloud size={size}/>
  if ([45, 48].includes(code)) return <CloudFog size={size}/>
  if ([51, 53, 55, 56, 57].includes(code)) return <CloudDrizzle size={size}/>
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return <CloudRain size={size}/>
  if ([95, 96, 99].includes(code)) return <CloudLightning size={size}/>
  if ([71, 73, 75, 77, 85, 86].includes(code)) return <CloudSnow size={size}/>
  return isDay ? <Sun size={size}/> : <Cloud size={size}/>
}
function formatHour(value: string) { return new Intl.DateTimeFormat('en-PK', { hour: 'numeric', timeZone: 'Asia/Karachi' }).format(new Date(value)) }
function MapSearchControl() {
  const map = useMap()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PlaceFeature[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  async function searchPlaces(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!query.trim() || loading) return
    setLoading(true); setError(''); setResults([])
    try {
      const url = new URL('https://photon.komoot.io/api/')
      url.searchParams.set('q', query.trim()); url.searchParams.set('limit', '5'); url.searchParams.set('lang', 'en')
      const response = await fetch(url)
      if (!response.ok) throw new Error('Place search is temporarily unavailable.')
      const data = await response.json() as { features?: PlaceFeature[] }
      if (!data.features?.length) setError('No matching places found. Try a nearby landmark or area.')
      else setResults(data.features)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not search places.') }
    finally { setLoading(false) }
  }
  return <div className="map-search-control"><form className="map-search-form" onSubmit={searchPlaces}><Search size={15}/><input aria-label="Search places on the map" placeholder="Search Karachi neighbourhoods…" value={query} onChange={e => { setQuery(e.target.value); setResults([]); setError('') }}/>{query && <button type="button" className="map-search-clear" aria-label="Clear search" onClick={() => { setQuery(''); setResults([]); setError('') }}><X size={14}/></button>}<button type="submit" aria-label="Search map" disabled={loading || !query.trim()}>{loading ? <span className="search-spinner"/> : <ArrowUpRight size={15}/>}</button></form>{error && <div className="map-search-message">{error}</div>}{results.length > 0 && <div className="map-search-results">{results.map((place, i) => { const p = place.properties; const name = p.name || p.street || 'Unnamed place'; return <button type="button" key={name + i} onClick={() => { const [lng, lat] = place.geometry.coordinates; map.flyTo([lat, lng], 15, { duration: 1 }); setQuery([name, p.district || p.city].filter(Boolean).join(', ')); setResults([]) }}><MapPin size={14}/><span><strong>{name}</strong><small>{[p.district || p.city, p.state].filter(Boolean).join(', ')}</small></span><ArrowUpRight size={13}/></button> })}</div>}<span className="map-search-credit">Photon place search · OpenStreetMap data</span></div>
}
function MapClickCapture({ onPick }: { onPick: (point: { lat: number; lng: number }) => void }) {
  useMapEvents({ click(event) { onPick({ lat: Number(event.latlng.lat.toFixed(5)), lng: Number(event.latlng.lng.toFixed(5)) }) } })
  return null
}

export default function MapPanel({ initialMode = 'map' }: { initialMode?: 'map' | 'reports' }) {
  const [incidents, setIncidents] = useState(seedIncidents)
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState<string | null>(null)
  const [weather, setWeather] = useState<CurrentWeather | null>(null)
  const [hourly, setHourly] = useState<Array<{ time: string; temperature: number; rainChance: number; code: number }>>([])
  const [weatherLoading, setWeatherLoading] = useState(true)
  const [weatherError, setWeatherError] = useState('')
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [reportOpen, setReportOpen] = useState(initialMode === 'reports')
  const [issueType, setIssueType] = useState<IssueType>('Waterlogging')
  const [severity, setSeverity] = useState<Severity>('Medium')
  const [area, setArea] = useState('')
  const [detail, setDetail] = useState('')
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null)
  const [submitted, setSubmitted] = useState(false)

  async function loadWeather(signal?: AbortSignal) {
    setWeatherLoading(true); setWeatherError('')
    try {
      const response = await fetch(WEATHER_URL, { signal })
      if (!response.ok) throw new Error('Weather service is temporarily unavailable.')
      const data = await response.json() as WeatherResponse
      const index = data.hourly.time.findIndex(t => t >= data.current.time)
      const start = Math.max(0, index)
      setHourly(data.hourly.time.slice(start, start + 6).map((time, i) => ({ time, temperature: data.hourly.temperature_2m[start + i], rainChance: data.hourly.precipitation_probability[start + i], code: data.hourly.weather_code[start + i] })))
      setWeather(data.current); setUpdatedAt(new Date())
    } catch (err) { if (!(err instanceof Error && err.name === 'AbortError')) setWeatherError(err instanceof Error ? err.message : 'Could not load weather.') }
    finally { if (!signal?.aborted) setWeatherLoading(false) }
  }
  useEffect(() => { const controller = new AbortController(); void loadWeather(controller.signal); return () => controller.abort() }, [])
  const visibleIncidents = useMemo(() => incidents.filter(i => filter === 'All' || i.type === filter), [incidents, filter])
  const maxRainChance = Math.max(20, ...hourly.map(h => h.rainChance))

  function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!area.trim() || !detail.trim() || !point) return
    const report: Incident = { id: `local-${Date.now()}`, type: issueType, area: area.trim(), detail: detail.trim(), lat: point.lat, lng: point.lng, severity, time: 'Just now' }
    setIncidents(current => [report, ...current]); setSelected(report.id); setFilter('All')
    setArea(''); setDetail(''); setPoint(null); setSubmitted(true)
    window.setTimeout(() => setSubmitted(false), 5000)
  }

  return <section className="map-workspace">
    <div className="map-intro"><div><span className="section-kicker">LIVE CITY VIEW</span><h2>{initialMode === 'reports' ? 'Community reports.' : 'The city, in context.'}</h2><p>Explore neighbourhood observations alongside weather context. Click the map to pin a location for a new report.</p></div><span className="map-data-badge"><i/> MAP & WEATHER ONLINE</span></div>
    <div className="incident-summary"><div><b>{incidents.length.toString().padStart(2, '0')}</b><span>VISIBLE REPORTS</span></div><div><b>{incidents.filter(i => i.severity === 'High').length.toString().padStart(2, '0')}</b><span>HIGH SEVERITY</span></div><div><b>{incidents.filter(i => !i.demo).length.toString().padStart(2, '0')}</b><span>YOUR SESSION REPORTS</span></div><button onClick={() => setReportOpen(v => !v)}><Plus size={15}/> New report</button></div>
    <div className="paani-map-layout">
      <div className="paani-map-column">
        <div className="paani-map-frame">
          <div className="map-corner-label"><MapPin size={13}/> KARACHI, PAKISTAN <span>COMMUNITY VIEW</span></div>
          <MapContainer center={[24.895, 67.06]} zoom={11} scrollWheelZoom zoomControl={false} className="leaflet-map">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
            <ZoomControl position="bottomright"/><MapSearchControl/><MapClickCapture onPick={setPoint}/>
            {visibleIncidents.map(i => <CircleMarker key={i.id} center={[i.lat, i.lng]} radius={selected === i.id ? 11 : 8} pathOptions={{ color: i.severity === 'High' ? '#bd6653' : i.severity === 'Medium' ? '#c28c4d' : '#5b9684', fillColor: i.severity === 'High' ? '#d57b65' : i.severity === 'Medium' ? '#d9a35d' : '#79b5a0', fillOpacity: .9, weight: selected === i.id ? 4 : 2 }} eventHandlers={{ click: () => setSelected(i.id) }}><Popup><strong>{i.type}</strong><br/>{i.area}<br/><small>{i.demo ? 'Illustrative demo report' : 'Local session report'} · {i.severity}</small></Popup></CircleMarker>)}
            {point && <CircleMarker center={[point.lat, point.lng]} radius={9} pathOptions={{ color: '#285e54', fillColor: '#9fd2b6', fillOpacity: 1, weight: 3 }}><Popup>New report location selected</Popup></CircleMarker>}
          </MapContainer>
          <div className="map-legend"><span><i className="high"/> High</span><span><i className="medium"/> Medium</span><span><i className="low"/> Low</span></div>
        </div>
        <div className="map-footnote"><AlertTriangle size={13}/> Demo markers are illustrative, not verified incidents or live emergency alerts. Reports created here stay in this browser session.</div>
        {reportOpen && <form className="report-composer" onSubmit={submitReport}>
          <div className="composer-heading"><div><span className="section-kicker">COMMUNITY CONTRIBUTION</span><h3>Report a water issue</h3></div><button type="button" aria-label="Close report form" onClick={() => setReportOpen(false)}><X size={17}/></button></div>
          <p className="composer-help">Choose a point on the map first, then add what you observed. Avoid sharing personal information.</p>
          <div className="composer-grid"><label>Issue type<select value={issueType} onChange={e => setIssueType(e.target.value as IssueType)}><option>Waterlogging</option><option>Water shortage</option><option>Drain blockage</option></select></label><label>Severity<select value={severity} onChange={e => setSeverity(e.target.value as Severity)}><option>Low</option><option>Medium</option><option>High</option></select></label></div>
          <label>Neighbourhood / landmark<input value={area} onChange={e => setArea(e.target.value)} placeholder="e.g. Gulshan-e-Iqbal, Block 7" maxLength={90}/></label>
          <label>What did you observe?<textarea value={detail} onChange={e => setDetail(e.target.value)} placeholder="Describe the water issue and any useful context…" rows={3} maxLength={500}/></label>
          <div className={`location-pick ${point ? 'picked' : ''}`}><LocateFixed size={16}/><span>{point ? `Pinned: ${point.lat}, ${point.lng}` : 'Click anywhere on the map to pin the location'}</span>{point && <button type="button" onClick={() => setPoint(null)}>Clear</button>}</div>
          {submitted && <div className="submit-success">Report added to this session. Backend persistence will be enabled when the API is connected.</div>}
          <button className="submit-report" type="submit" disabled={!area.trim() || !detail.trim() || !point}><Send size={15}/> Add community report</button>
        </form>}
      </div>
      <aside className="map-side-column">
        <section className="weather-panel">
          <div className="weather-panel-top"><span className="section-kicker">WEATHER CONTEXT</span><span className="weather-live"><i/> LIVE</span></div>
          <div className="weather-place">Karachi <span>PKT</span></div>
          {weatherLoading && !weather && <div className="weather-loading"><span className="loading-orbit"/> Loading weather…</div>}
          {weatherError && <div className="weather-error"><p>{weatherError}</p><button onClick={() => void loadWeather()}><RefreshCw size={13}/> Retry</button></div>}
          {weather && <><div className="weather-main"><WeatherIcon code={weather.weather_code} isDay={weather.is_day}/><div className="weather-temperature">{Math.round(weather.temperature_2m)}°<small>C</small></div></div><div className="weather-state">{weatherDescription(weather.weather_code)}</div><div className="weather-feels">Feels like {Math.round(weather.apparent_temperature)}°C</div><div className="weather-details"><div><Droplets size={15}/><span><small>HUMIDITY</small><strong>{weather.relative_humidity_2m}%</strong></span></div><div><Wind size={15}/><span><small>WIND</small><strong>{Math.round(weather.wind_speed_10m)} km/h</strong></span></div><div><CloudRain size={15}/><span><small>RAIN NOW</small><strong>{weather.precipitation} mm</strong></span></div></div><div className="forecast-heading"><span><Clock3 size={13}/> NEXT 6 HOURS</span><span>RAIN CHANCE</span></div><div className="hourly-forecast">{hourly.map(h => <div className="hourly-item" key={h.time}><span className="hourly-time">{formatHour(h.time)}</span><WeatherIcon code={h.code} isDay={1} size={16}/><strong>{Math.round(h.temperature)}°</strong><span className="rain-track"><i style={{ width: `${Math.min(100, h.rainChance / maxRainChance * 100)}%` }}/></span><small>{h.rainChance}%</small></div>)}</div></>}
          <button className="weather-refresh" onClick={() => void loadWeather()} disabled={weatherLoading}><RefreshCw size={13} className={weatherLoading ? 'refresh-spinning' : ''}/> {weatherLoading ? 'Updating…' : 'Refresh conditions'}</button>
          {updatedAt && <div className="weather-updated"><CloudSun size={12}/> Updated {updatedAt.toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })} PKT</div>}
          <a className="weather-credit" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo ↗</a>
        </section>
        <section className="incident-list-panel"><div className="incident-list-head"><div><span className="section-kicker">NEARBY SIGNALS</span><h3>Reported issues</h3></div><span className="demo-pill">DEMO</span></div>
          <div className="incident-filters">{['All', 'Waterlogging', 'Water shortage', 'Drain blockage'].map(f => <button key={f} className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)}>{f === 'Water shortage' ? 'Shortage' : f === 'Drain blockage' ? 'Drainage' : f}</button>)}</div>
          <div className="incident-items">{visibleIncidents.map(i => <button key={i.id} className={`incident-item ${selected === i.id ? 'is-selected' : ''}`} onClick={() => setSelected(i.id)}><span className={`incident-marker ${i.severity.toLowerCase()}`}/><span className="incident-copy"><b>{i.type}</b><small>{i.area}</small><em>{i.demo ? 'Demo example' : 'Session report'} · {i.time}</em></span><span className={`incident-severity ${i.severity.toLowerCase()}`}>{i.severity}</span></button>)}
            {!visibleIncidents.length && <p className="no-incidents">No reports in this category yet.</p>}</div>
        </section>
      </aside>
    </div>
    <p className="map-disclaimer">Map data © OpenStreetMap contributors. Weather is model-based forecast context from Open-Meteo, not a street-level flood prediction. Public map and search services have usage limits; use a production provider for sustained traffic.</p>
  </section>
}
