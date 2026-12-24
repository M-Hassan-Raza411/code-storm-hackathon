import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { createReport as createBackendReport, listReports, listTankerRequests, voteForReport, type ApiReport } from '../lib/api'
import { DEMO_REPORTS } from '../lib/demoReports'
import 'leaflet/dist/leaflet.css'
import '../styles/forecast.css'
import { ImagePlus, Trash2, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, Sun, Wind, Droplets, RefreshCw, MapPin, Clock3, CloudSun, Search, X, ArrowUpRight, Plus, LocateFixed, AlertTriangle, Send } from 'lucide-react'
import { Circle, CircleMarker, MapContainer, Popup, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet'

type IssueType = 'Pipe Leak' | 'Flooded Street' | 'Open Manhole' | 'Drainage Blockage' | 'Water Shortage'
type Severity = 'Low' | 'Medium' | 'High'
type Incident = { id: string; type: IssueType; area: string; detail: string; lat: number; lng: number; severity: Severity; time: string; upvoteCount?: number; demo?: boolean; source?: string; status?: string; imagePreview?: string; imageUrl?: string }
type CurrentWeather = { time: string; temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; precipitation: number; weather_code: number; wind_speed_10m: number; is_day: number }
type HourlyWeather = { time: string[]; temperature_2m: number[]; precipitation_probability: number[]; precipitation: number[]; weather_code: number[] }
type WeatherResponse = { current: CurrentWeather; hourly: HourlyWeather }
type PlaceFeature = { geometry: { coordinates: [number, number] }; properties: { name?: string; street?: string; district?: string; city?: string; state?: string; country?: string } }

const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=24.8607&longitude=67.0011&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&forecast_days=1&timezone=Asia%2FKarachi'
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

const OFFLINE_DB = 'paani-alert-offline'
function openOfflineDb(): Promise<IDBDatabase> { return new Promise((resolve,reject)=>{ const req=indexedDB.open(OFFLINE_DB,1); req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('reports'))req.result.createObjectStore('reports')}; req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error) }) }
async function readOfflineQueue(): Promise<any[]> { try { const db=await openOfflineDb(); return await new Promise((resolve,reject)=>{const tx=db.transaction('reports','readonly');const r=tx.objectStore('reports').get('pending');r.onsuccess=()=>resolve(r.result||[]);r.onerror=()=>reject(r.error);tx.oncomplete=()=>db.close()}) } catch { try{return JSON.parse(localStorage.getItem('paani-offline-reports')||'[]')}catch{return[]} } }
async function writeOfflineQueue(queue:any[]) { try { const db=await openOfflineDb(); await new Promise<void>((resolve,reject)=>{const tx=db.transaction('reports','readwrite');tx.objectStore('reports').put(queue,'pending');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)} }) } catch { localStorage.setItem('paani-offline-reports',JSON.stringify(queue)) } }
function mapApiReport(report: ApiReport): Incident {
  const issueLabels: Record<ApiReport['type'], IssueType> = { waterlogging: 'Flooded Street', water_shortage: 'Water Shortage', drain_blockage: 'Drainage Blockage', pipe_leak: 'Pipe Leak', open_manhole: 'Open Manhole' }
  const date = new Date(report.created_at)
  const time = Number.isNaN(date.getTime()) ? 'Recently' : new Intl.DateTimeFormat('en-PK', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }).format(date)
  return {
    id: report.id,
    type: issueLabels[report.type],
    area: report.area,
    detail: report.description,
    lat: report.latitude,
    lng: report.longitude,
    severity: (report.severity.charAt(0).toUpperCase() + report.severity.slice(1)) as Severity,
    time,
    upvoteCount: report.upvote_count || 0,
    demo: report.source === 'demo',
    source: report.source,
    status: report.status,
    imageUrl: report.media?.find(item => item.signed_url)?.signed_url || undefined,
  }
}
async function fileToPhotoPayload(file: File) {
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      const encoded = result.split(',')[1]
      if (!encoded) reject(new Error('Could not read the selected image.'))
      else resolve(encoded)
    }
    reader.onerror = () => reject(new Error('Could not read the selected image.'))
    reader.readAsDataURL(file)
  })
  return { fileName: file.name, mimeType: file.type as 'image/jpeg' | 'image/png' | 'image/webp', base64Data }
}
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
  return <div className="map-search-control"><form className="map-search-form" onSubmit={searchPlaces}><Search size={15}/><input aria-label="Search places on the map" placeholder="Search Karachi neighbourhoods..." value={query} onChange={e => { setQuery(e.target.value); setResults([]); setError('') }}/>{query && <button type="button" className="map-search-clear" aria-label="Clear search" onClick={() => { setQuery(''); setResults([]); setError('') }}><X size={14}/></button>}<button type="submit" aria-label="Search map" disabled={loading || !query.trim()}>{loading ? <span className="search-spinner"/> : <ArrowUpRight size={15}/>}</button></form>{error && <div className="map-search-message">{error}</div>}{results.length > 0 && <div className="map-search-results">{results.map((place, i) => { const p = place.properties; const name = p.name || p.street || 'Unnamed place'; return <button type="button" key={name + i} onClick={() => { const [lng, lat] = place.geometry.coordinates; map.flyTo([lat, lng], 15, { duration: 1 }); setQuery([name, p.district || p.city].filter(Boolean).join(', ')); setResults([]) }}><MapPin size={14}/><span><strong>{name}</strong><small>{[p.district || p.city, p.state].filter(Boolean).join(', ')}</small></span><ArrowUpRight size={13}/></button> })}</div>}<span className="map-search-credit">Photon place search · OpenStreetMap data</span></div>
}
function MapClickCapture({ onPick }: { onPick: (point: { lat: number; lng: number }) => void }) {
  useMapEvents({ click(event) { onPick({ lat: Number(event.latlng.lat.toFixed(5)), lng: Number(event.latlng.lng.toFixed(5)) }) } })
  return null
}

export default function MapPanel({ initialMode = 'map', language = 'en', isAuthenticated = false, onRequireAuth, showWeather = false }: { initialMode?: 'map' | 'reports'; language?: 'en' | 'ur'; isAuthenticated?: boolean; onRequireAuth?: () => void; showWeather?: boolean }) {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [tankers, setTankers] = useState<Array<{id:string;neighborhood:string;latitude:number|null;longitude:number|null;status:string;queue_position:number|null;truck_number:string|null}>>([])
  const [filter, setFilter] = useState('All')
  const [reportQuery, setReportQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [weather, setWeather] = useState<CurrentWeather | null>(null)
  const [hourly, setHourly] = useState<Array<{ time: string; temperature: number; rainChance: number; code: number }>>([])
  const [weatherLoading, setWeatherLoading] = useState(true)
  const [weatherError, setWeatherError] = useState('')
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [reportOpen, setReportOpen] = useState(initialMode === 'reports' && isAuthenticated)
  const [usingDemo, setUsingDemo] = useState(false)
  const [issueType, setIssueType] = useState<IssueType>('Flooded Street')
  const [severity, setSeverity] = useState<Severity>('Medium')
  const [waterDepth, setWaterDepth] = useState<'ankle' | 'knee' | 'submerged'>('ankle')
  const [statusFilter, setStatusFilter] = useState('All')
  const [queuedCount, setQueuedCount] = useState(0)
  const [showFloodZones, setShowFloodZones] = useState(false)
  const [area, setArea] = useState('')
  const [detail, setDetail] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [submitMessage, setSubmitMessage] = useState('')
  const [reportError, setReportError] = useState('')
  const [reportLoading, setReportLoading] = useState(false)
  const [apiStatus, setApiStatus] = useState<'connecting' | 'online' | 'offline'>('connecting')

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
  useEffect(() => {
    const refreshQueue = async () => { const q = await readOfflineQueue(); setQueuedCount(q.length) }
    const syncQueue = async () => { if (!navigator.onLine || !isAuthenticated) return; let q: any[] = await readOfflineQueue(); const remaining = []; for (const item of q) { try { await createBackendReport(item) } catch { remaining.push(item) } }; await writeOfflineQueue(remaining); await refreshQueue() }
    const online = () => void syncQueue(); window.addEventListener('online', online); void refreshQueue(); void syncQueue()
    let active = true
    const refresh = async () => {
      try {
        const [rows, tankerData] = await Promise.all([listReports(), listTankerRequests()])
        if (active) { setUsingDemo(rows.length === 0); setIncidents((rows.length ? rows : DEMO_REPORTS).map(mapApiReport)); setTankers(tankerData.requests.filter((x:any)=>x.latitude!=null&&x.longitude!=null) as typeof tankers); setApiStatus('online') }
      } catch { if (active) { setApiStatus('offline'); setUsingDemo(true); setIncidents(DEMO_REPORTS.map(mapApiReport)) } }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 45000)
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('online', online) }
  }, [isAuthenticated])
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview) }, [photoPreview])
  const visibleIncidents = useMemo(() => incidents
    .filter(i => (filter === 'All' || i.type === filter) && (statusFilter === 'All' || (statusFilter === 'New' && (i.status || 'submitted') === 'submitted') || (statusFilter === 'In Progress' && ['under_review','verified'].includes(i.status || '')) || (statusFilter === 'Fixed' && i.status === 'resolved')) && (!reportQuery.trim() || `${i.area} ${i.detail} ${i.type}`.toLowerCase().includes(reportQuery.trim().toLowerCase())))
    .sort((a, b) => ({ High: 0, Medium: 1, Low: 2 }[a.severity] - { High: 0, Medium: 1, Low: 2 }[b.severity]) || b.id.localeCompare(a.id)), [incidents, filter, reportQuery, statusFilter])
  const maxRainChance = Math.max(20, ...hourly.map(h => h.rainChance))

  useEffect(() => { if (!point || area.trim()) return; let cancelled=false; fetch(`https://photon.komoot.io/reverse?lat=${point.lat}&lon=${point.lng}`).then(r=>r.json()).then(data=>{if(cancelled)return;const p=data.features?.[0]?.properties;const label=[p?.name,p?.district||p?.city].filter(Boolean).join(', ');if(label)setArea(label)}).catch(()=>{});return()=>{cancelled=true} }, [point])
  function useCurrentLocation() { if (!navigator.geolocation) { setReportError('Location is not supported by this browser.'); return }; navigator.geolocation.getCurrentPosition(pos => setPoint({lat:Number(pos.coords.latitude.toFixed(5)),lng:Number(pos.coords.longitude.toFixed(5))}), () => setReportError('Could not access your location. Choose a point on the map instead.'), {enableHighAccuracy:true,timeout:12000}) }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isAuthenticated) { onRequireAuth?.(); return }
    if (reportLoading) return
    if (!area.trim() || detail.trim().length < 10 || !point) {
      setReportError(!point ? 'Choose the issue location on the map or use your current location.' : !area.trim() ? 'Add the neighbourhood or a nearby landmark.' : 'Add at least 10 characters describing what happened.')
      return
    }
    setReportLoading(true)
    setReportError('')
    setSubmitted(false)
    let offlinePayload: any = null
    try {
      const typeMap: Record<IssueType, ApiReport['type']> = { 'Pipe Leak': 'pipe_leak', 'Flooded Street': 'waterlogging', 'Open Manhole': 'open_manhole', 'Drainage Blockage': 'drain_blockage', 'Water Shortage': 'water_shortage' }
      const payload = {
        type: typeMap[issueType],
        area: area.trim(),
        description: detail.trim(),
        latitude: point.lat,
        longitude: point.lng,
        severity: severity.toLowerCase() as ApiReport['severity'],
        water_depth: waterDepth,
        photo: photo ? await fileToPhotoPayload(photo) : undefined,
      }
      offlinePayload = payload
      if (!navigator.onLine) { const q = await readOfflineQueue(); q.push(payload); await writeOfflineQueue(q); setQueuedCount(q.length); setSubmitMessage('Saved on this device. It will upload when connection returns.'); setSubmitted(true); setArea(''); setDetail(''); setPhoto(null); setPhotoPreview(''); setPoint(null); return }
      const result = await createBackendReport(payload)
      const report = mapApiReport(result.report)
      setIncidents(current => [report, ...current.filter(item => !item.demo && item.id !== report.id)]); setUsingDemo(false)
      setSelected(report.id)
      setFilter('All')
      setArea('')
      setDetail('')
      setPoint(null)
      setPhoto(null)
      setPhotoPreview('')
      setPhotoError('')
      setReportError('')
      setApiStatus('online')
      setSubmitMessage(result.photoUploadError
        ? `Report ${report.id.slice(0, 8).toUpperCase()} saved, but its photo could not be uploaded.`
        : `Report ${report.id.slice(0, 8).toUpperCase()} saved. It is awaiting verification.`)
      setSubmitted(true)
      window.setTimeout(() => setSubmitted(false), 7000)
    } catch (error) {
      if (offlinePayload && (error instanceof TypeError || !navigator.onLine)) { const q = await readOfflineQueue(); q.push(offlinePayload); await writeOfflineQueue(q); setQueuedCount(q.length); setSubmitMessage('Connection lost. Report saved on this device and will sync automatically.'); setSubmitted(true); setArea(''); setDetail(''); setPhoto(null); setPhotoPreview(''); setPoint(null) }
      else setReportError(error instanceof Error ? error.message : 'Could not submit your report. Please try again.')
    } finally {
      setReportLoading(false)
    }
  }

  return <section className="map-workspace">
    <div className={`map-intro ${initialMode === 'reports' ? 'report-page-intro' : ''}`}><div><span className="section-kicker">{initialMode === 'reports' ? 'YOUR NEIGHBOURHOOD / YOUR SIGNAL' : 'LIVE CITY VIEW'}</span><h2>{initialMode === 'reports' ? 'Report a local issue.' : 'The city, in context.'}</h2><p>{initialMode === 'reports' ? 'Share what is happening on your street. Add a location, explain what you see and attach a photo if it helps.' : 'Explore community observations across Karachi. Click the map to pin a location when submitting a report.'}</p>{initialMode === 'reports' && <div className="report-steps"><span><b>01</b> Pin the place</span><span><b>02</b> Describe the issue</span><span><b>03</b> Send for review</span></div>}</div><span className="map-data-badge"><i/> {apiStatus === 'online' ? 'REPORT API CONNECTED' : apiStatus === 'connecting' ? 'CONNECTING TO API' : 'API OFFLINE'}</span>{initialMode === 'reports' && <div className="report-hero-art" aria-hidden="true"><svg viewBox="0 0 260 150" fill="none"><path d="M8 127h244" stroke="currentColor" strokeWidth="2" opacity=".35"/><path d="M22 126V73h36v53m9 0V45h48v81m12 0V82h38v44m12 0V61h46v65" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" opacity=".7"/><path d="M34 87h10m-10 13h10m39-35h12m-12 15h12m-12 15h12m48-4h10m-10 14h10m32-26h12m-12 15h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity=".4"/><path d="M181 24c0-10 8-18 18-18 8 0 15 5 17 13 11 0 19 8 19 18h-62c0-6 3-11 8-13Z" fill="currentColor" opacity=".12"/><path d="M193 58l-6 13m26-13-6 13m26-13-6 13" stroke="#4D9B91" strokeWidth="3" strokeLinecap="round"/><path d="M15 139c18-9 36-9 54 0s36 9 54 0 36-9 54 0 36 9 54 0" stroke="#4D9B91" strokeWidth="3" strokeLinecap="round" opacity=".8"/><circle cx="211" cy="99" r="15" fill="#D68A5D"/><path d="M211 91c-5 0-8 4-8 8 0 6 8 13 8 13s8-7 8-13c0-4-3-8-8-8Z" fill="#FFF8EE"/></svg><span>FIELD NOTE / KARACHI</span></div>}</div>
    {usingDemo && <p className='demo-data-banner map-demo-banner'><span>DEMO DATA</span> Sample Karachi scenarios only — not live incidents.</p>}{queuedCount > 0 && <p className='offline-queue-banner'>{queuedCount} report(s) waiting on this device · will sync when online</p>}<div className="incident-summary"><div><b>{incidents.length.toString().padStart(2, '0')}</b><span>COMMUNITY REPORTS</span></div><div><b>{incidents.filter(i => i.severity === 'High').length.toString().padStart(2, '0')}</b><span>HIGH SEVERITY</span></div><div><b>{incidents.filter(i => i.status === 'verified').length.toString().padStart(2, '0')}</b><span>VERIFIED REPORTS</span></div><button onClick={() => { if (!isAuthenticated) { onRequireAuth?.(); return }; setReportOpen(v => !v) }}><Plus size={15}/> New report</button></div>
    <div className="paani-map-layout">
      <div className="paani-map-column">
        <div className="paani-map-frame">
          <div className="map-corner-label"><MapPin size={13}/> {initialMode === 'reports' ? 'PIN YOUR LOCATION' : 'KARACHI, PAKISTAN'} <span>{initialMode === 'reports' ? 'TAP MAP TO DROP PIN' : 'COMMUNITY VIEW'}</span></div>
          <MapContainer center={[24.895, 67.06]} zoom={11} scrollWheelZoom zoomControl={false} className="leaflet-map">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
            <ZoomControl position="bottomright"/><MapSearchControl/><MapClickCapture onPick={setPoint}/>{showFloodZones && visibleIncidents.filter(i=>i.severity==='High' && i.status!=='resolved').map(i=><Circle key={'risk-'+i.id} center={[i.lat,i.lng]} radius={450} pathOptions={{color:'#c76c55',fillColor:'#e58b70',fillOpacity:.16,weight:1,dashArray:'5 5'}}/>)}
            {tankers.filter(v=>['assigned','en_route'].includes(v.status)).map(v=><CircleMarker key={'tanker-'+v.id} center={[v.latitude as number,v.longitude as number]} radius={10} pathOptions={{color:'#176a9b',fillColor:'#45a7d9',fillOpacity:1,weight:3}}><Popup><strong>Active water tanker</strong><br/>{v.neighborhood}<br/><small>{v.truck_number||'Truck details pending'} · Queue #{v.queue_position||'-'}</small></Popup></CircleMarker>)}{visibleIncidents.map(i => <CircleMarker key={i.id} center={[i.lat, i.lng]} radius={selected === i.id ? 11 : 8} pathOptions={{ color: i.status === 'resolved' ? '#39856d' : i.status === 'under_review' || i.status === 'verified' ? '#c28c4d' : '#bd6653', fillColor: i.status === 'resolved' ? '#79b5a0' : i.status === 'under_review' || i.status === 'verified' ? '#d9a35d' : '#d57b65', fillOpacity: .9, weight: selected === i.id ? 4 : 2 }} eventHandlers={{ click: () => setSelected(i.id) }}><Popup><strong>{i.type}</strong><br/>{i.area}<br/><small>{i.demo ? 'DEMO EXAMPLE · NOT LIVE' : `Community report · ${i.status || 'submitted'}`} · {i.severity}</small><br/>{!i.demo && <button type='button' onClick={async () => { try { const result = await voteForReport(i.id, (() => { let key = localStorage.getItem('paani-voter-key'); if (!key) { key = crypto.randomUUID(); localStorage.setItem('paani-voter-key', key) } return key })()); setIncidents(rows => rows.map(row => row.id === i.id ? { ...row, upvoteCount: result.upvote_count } : row)) } catch { /* already voted or offline */ } }}>Me too · {i.upvoteCount || 0}</button>} <a href={`https://wa.me/?text=${encodeURIComponent('Paani Alert report: '+i.type+' in '+i.area+' · '+location.origin+'/?report='+i.id)}`} target='_blank' rel='noreferrer'>WhatsApp</a> <a href={`sms:?body=${encodeURIComponent('Paani Alert: '+i.type+' in '+i.area+' · '+location.origin+'/?report='+i.id)}`}>SMS</a>{(i.imageUrl || i.imagePreview) && <img src={i.imageUrl || i.imagePreview} alt="Community report attachment" style={{ width: '180px', maxHeight: '120px', objectFit: 'cover', marginTop: '8px', borderRadius: '6px' }}/>}</Popup></CircleMarker>)}
            {point && <CircleMarker center={[point.lat, point.lng]} radius={9} pathOptions={{ color: '#285e54', fillColor: '#9fd2b6', fillOpacity: 1, weight: 3 }}><Popup>New report location selected</Popup></CircleMarker>}
          </MapContainer>
          <button className='flood-zone-toggle' onClick={()=>setShowFloodZones(v=>!v)}>{showFloodZones?'Hide':'Show'} reported flood-risk zones</button><div className="map-legend"><span><i className="high"/> New / urgent</span><span><i className="medium"/> In progress</span><span><i className="low"/> Fixed</span><span><i className="medium"/> Medium</span><span><i className="low"/> Low</span></div>
        </div>
        <div className="map-footnote"><AlertTriangle size={13}/> Sample markers are clearly labelled demo scenarios. Live community reports are loaded from the shared database and remain unverified until reviewed.</div>
        {reportOpen && <form className="report-composer" onSubmit={submitReport}>
          <div className="composer-heading"><div><span className="section-kicker">COMMUNITY CONTRIBUTION</span><h3>{language === 'ur' ? 'تفصیلات شامل کریں' : 'Add the details'}</h3><p>Help your area get seen. Add a location and a clear description.</p></div><div className="composer-illustration" aria-hidden="true"><svg viewBox="0 0 104 64"><path d="M5 51h94"/><path d="M13 50V29h18v21m8 0V15h24v35m9 0V34h17v16"/><path d="M47 15V7m-4 4 4-4 4 4"/><path d="M4 56q12-6 24 0t24 0 24 0 24 0"/><path d="M77 8c0-5 4-8 9-8 4 0 7 3 8 7 5 0 8 3 8 7H75c0-3 1-5 2-6z"/></svg></div><button type="button" aria-label="Close report form" onClick={() => setReportOpen(false)}><X size={17}/></button></div>
          <p className="composer-help">Choose a point on the map or use your current location, then add what you observed.</p><button type='button' className='use-location-button' onClick={useCurrentLocation}><LocateFixed size={14}/> {language === 'ur' ? 'میری موجودہ جگہ استعمال کریں' : 'Use my location'}</button>{point && <p className='selected-location'>Location selected · {point.lat.toFixed(4)}, {point.lng.toFixed(4)}</p>}
          <div className="composer-grid"><label>{language === 'ur' ? 'مسئلے کی قسم' : 'Issue type'}<select aria-label="Issue type" required value={issueType} onChange={e => setIssueType(e.target.value as IssueType)}><option>Pipe Leak</option><option>Flooded Street</option><option>Open Manhole</option><option>Drainage Blockage</option><option>Water Shortage</option></select></label><label>{language === 'ur' ? 'پانی کی گہرائی' : 'Water depth'}<select aria-label="Water depth" required value={waterDepth} onChange={e => setWaterDepth(e.target.value as typeof waterDepth)}><option value='ankle'>Ankle deep</option><option value='knee'>Knee deep</option><option value='submerged'>Car submerged</option></select></label><label>Severity<select aria-label="Severity" required value={severity} onChange={e => setSeverity(e.target.value as Severity)}><option>Low</option><option>Medium</option><option>High</option></select></label></div>
          <label>{language === 'ur' ? 'علاقہ / مقام' : 'Neighbourhood / landmark'}<input required minLength={2} value={area} onChange={e => setArea(e.target.value)} placeholder="e.g. Gulshan-e-Iqbal, Block 7" maxLength={120}/></label>
          <label>{language === 'ur' ? 'آپ نے کیا دیکھا؟' : 'What did you observe?'}<textarea required minLength={10} value={detail} onChange={e => setDetail(e.target.value)} placeholder="Describe the water issue and any useful context..." rows={4} maxLength={2000}/></label>
          <div className="photo-upload-block"><div className="photo-upload-heading"><span><ImagePlus size={17}/> Add a photo <small>Optional · JPG, PNG or WebP · up to 8 MB</small></span>{photo && <button type="button" className="photo-remove" onClick={() => { setPhoto(null); setPhotoPreview(''); setPhotoError('') }}><Trash2 size={13}/> Remove</button>}</div><label className="photo-dropzone">{photoPreview ? <img src={photoPreview} alt="Selected report attachment preview"/> : <><ImagePlus size={22}/><b>Choose an image</b><small>Show the water issue or affected area</small></>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { const file = event.target.files?.[0]; if (!file) return; if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) { setPhotoError('Choose a JPG, PNG or WebP image smaller than 8 MB.'); event.currentTarget.value = ''; return } setPhoto(file); setPhotoPreview(URL.createObjectURL(file)); setPhotoError('') }}/></label>{photoError && <small className="photo-upload-error">{photoError}</small>}{photo && <small className="photo-upload-meta">{photo.name} · {(photo.size / 1024 / 1024).toFixed(1)} MB · will be stored with your report</small>}</div>
          <div className={`location-pick ${point ? 'picked' : ''}`}><LocateFixed size={16}/><span>{point ? `Pinned: ${point.lat}, ${point.lng}` : 'Click anywhere on the map to pin the location'}</span>{point && <button type="button" onClick={() => setPoint(null)}>Clear</button>}</div>
          {reportError && <div className="photo-upload-error submit-error" role="alert">{reportError}</div>}
          {submitted && <div className="submit-success" role="status">{submitMessage}</div>}
          {!submitted && <p className="report-submit-hint">{!point ? 'Pin the location on the map to continue.' : !area.trim() ? 'Add a neighbourhood or landmark.' : detail.trim().length < 10 ? 'Describe the issue in at least 10 characters.' : 'Your report will be submitted for review.'}</p>}
          <button className="submit-report" type="submit" disabled={!area.trim() || detail.trim().length < 10 || !point || reportLoading}><Send size={15}/> {reportLoading ? 'Submitting...' : 'Submit community report'}</button>
        </form>}
      </div>
      <aside className="map-side-column">
        {showWeather && <section className="weather-panel">
          <div className="weather-panel-top"><span className="section-kicker">WEATHER CONTEXT</span><span className="weather-live"><i/> LIVE</span></div>
          <div className="weather-place">Karachi <span>PKT</span></div>
          {weatherLoading && !weather && <div className="weather-loading"><span className="loading-orbit"/> Loading weather...</div>}
          {weatherError && <div className="weather-error"><p>{weatherError}</p><button onClick={() => void loadWeather()}><RefreshCw size={13}/> Retry</button></div>}
          {weather && <><div className="weather-main"><WeatherIcon code={weather.weather_code} isDay={weather.is_day}/><div className="weather-temperature">{Math.round(weather.temperature_2m)}Â°<small>C</small></div></div><div className="weather-state">{weatherDescription(weather.weather_code)}</div><div className="weather-feels">Feels like {Math.round(weather.apparent_temperature)}Â°C</div><div className="weather-details"><div><Droplets size={15}/><span><small>HUMIDITY</small><strong>{weather.relative_humidity_2m}%</strong></span></div><div><Wind size={15}/><span><small>WIND</small><strong>{Math.round(weather.wind_speed_10m)} km/h</strong></span></div><div><CloudRain size={15}/><span><small>RAIN NOW</small><strong>{weather.precipitation} mm</strong></span></div></div><div className="forecast-heading"><span><Clock3 size={13}/> NEXT 6 HOURS</span><span>RAIN CHANCE</span></div><div className="hourly-forecast">{hourly.map(h => <div className="hourly-item" key={h.time}><span className="hourly-time">{formatHour(h.time)}</span><WeatherIcon code={h.code} isDay={1} size={16}/><strong>{Math.round(h.temperature)}Â°</strong><span className="rain-track"><i style={{ width: `${Math.min(100, h.rainChance / maxRainChance * 100)}%` }}/></span><small>{h.rainChance}%</small></div>)}</div></>}
          <button className="weather-refresh" onClick={() => void loadWeather()} disabled={weatherLoading}><RefreshCw size={13} className={weatherLoading ? 'refresh-spinning' : ''}/> {weatherLoading ? 'Updating...' : 'Refresh conditions'}</button>
          {updatedAt && <div className="weather-updated"><CloudSun size={12}/> Updated {updatedAt.toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })} PKT</div>}
          <a className="weather-credit" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data: Open-Meteo</a>
        </section>}
        <section className="incident-list-panel"><div className="incident-list-head"><div><span className="section-kicker">NEARBY SIGNALS</span><h3>Reported issues</h3></div><span className={`demo-pill ${apiStatus}`}>{apiStatus === 'online' ? 'LIVE API' : apiStatus === 'connecting' ? 'CONNECTING' : 'OFFLINE'}</span></div>
          <div className="incident-filters"><select aria-label='Filter report status' value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option>All</option><option>New</option><option>In Progress</option><option>Fixed</option></select><label className="incident-search"><Search size={13}/><input aria-label="Search community reports" placeholder="Search reports" value={reportQuery} onChange={e => setReportQuery(e.target.value)}/></label>{['All', 'Pipe Leak', 'Flooded Street', 'Open Manhole', 'Drainage Blockage', 'Water Shortage'].map(f => <button key={f} className={filter === f ? 'selected' : ''} onClick={() => setFilter(f)}>{f === 'Drainage Blockage' ? 'Drainage' : f}</button>)}</div>
          <div className="incident-items">{visibleIncidents.map(i => <button key={i.id} className={`incident-item ${selected === i.id ? 'is-selected' : ''}`} onClick={() => setSelected(i.id)}><span className={`incident-marker ${i.severity.toLowerCase()}`}/><span className="incident-copy"><b>{i.type}</b><small>{i.area}</small><em>{i.demo ? 'SAMPLE · NOT LIVE' : `Community · ${i.status || 'submitted'}`} · {i.time}{(i.imagePreview || i.imageUrl) ? ' · Photo attached' : ''}</em></span><span className={`incident-severity ${i.severity.toLowerCase()}`}>{i.severity}</span></button>)}
            {!visibleIncidents.length && <p className="no-incidents">No reports in this category yet.</p>}</div>
        </section>
      </aside>
    </div>
    <p className="map-disclaimer">Map data Â© OpenStreetMap contributors. Weather is model-based forecast context from Open-Meteo, not a street-level flood prediction. Public map and search services have usage limits; use a production provider for sustained traffic.</p>
  </section>
}
