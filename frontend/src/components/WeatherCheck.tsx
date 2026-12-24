import { useEffect, useState } from 'react'
import { ArrowRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSun, Droplets, RefreshCw, Sun, Wind, Waves } from 'lucide-react'

type CurrentWeather = { time: string; temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; precipitation: number; weather_code: number; wind_speed_10m: number; is_day: number }
type WeatherResponse = { current: CurrentWeather; hourly: { time: string[]; temperature_2m: number[]; precipitation_probability: number[]; precipitation: number[]; weather_code: number[] } }
const URL = 'https://api.open-meteo.com/v1/forecast?latitude=24.8607&longitude=67.0011&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&forecast_days=1&timezone=Asia%2FKarachi'
function description(code: number) { if (code === 0) return 'Clear sky'; if ([1,2].includes(code)) return 'Mainly clear'; if (code === 3) return 'Overcast'; if ([45,48].includes(code)) return 'Fog'; if ([51,53,55,56,57].includes(code)) return 'Drizzle'; if ([61,63,65,66,67,80,81,82].includes(code)) return 'Rain'; if ([95,96,99].includes(code)) return 'Thunderstorm'; return 'Weather conditions' }
function Icon({ code, size = 22 }: { code: number; size?: number }) { if (code <= 1) return <Sun size={size}/>; if ([2,3].includes(code)) return <Cloud size={size}/>; if ([45,48].includes(code)) return <CloudFog size={size}/>; if ([51,53,55,56,57].includes(code)) return <CloudDrizzle size={size}/>; if ([61,63,65,66,67,80,81,82].includes(code)) return <CloudRain size={size}/>; if ([95,96,99].includes(code)) return <CloudLightning size={size}/>; return <CloudSun size={size}/> }
function hour(value: string) { return new Intl.DateTimeFormat('en-PK', { hour: 'numeric', timeZone: 'Asia/Karachi' }).format(new Date(value)) }

export default function WeatherCheck({ onReportIssue }: { onReportIssue: () => void }) {
  const [current, setCurrent] = useState<CurrentWeather | null>(null)
  const [hours, setHours] = useState<Array<{time:string;temp:number;chance:number;code:number}>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updated, setUpdated] = useState<Date | null>(null)
  async function refresh() {
    setLoading(true); setError('')
    try {
      const response = await fetch(URL)
      if (!response.ok) throw new Error('Weather service is temporarily unavailable.')
      const data = await response.json() as WeatherResponse
      const index = Math.max(0, data.hourly.time.findIndex(t => t >= data.current.time))
      setHours(data.hourly.time.slice(index,index+6).map((time,i)=>({time,temp:data.hourly.temperature_2m[index+i],chance:data.hourly.precipitation_probability[index+i],code:data.hourly.weather_code[index+i]})))
      setCurrent(data.current); setUpdated(new Date())
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load Karachi weather.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void refresh() }, [])
  const maxChance = Math.max(20, ...hours.map(h=>h.chance))
  return <section className="weather-page">
    <div className="weather-page-hero">
      <div><span className="civic-eyebrow"><i/> WEATHER DESK · KARACHI</span><h1>Look up.<br/><em>Plan ahead.</em></h1><p>Current conditions and a short forecast for Karachi. Weather context is separate from community incident reports.</p><button onClick={onReportIssue}>Report a water problem <ArrowRight size={16}/></button></div>
      <div className="weather-illustration" aria-label="Illustration of rain clouds over a Karachi skyline">
        <svg viewBox="0 0 520 300" role="img"><circle cx="414" cy="66" r="43"/><path d="M54 214V130h55v84m15 0V91h83v123m17 0v-61h58v61m16 0V111h73v103m17 0v-77h64v77"/><path d="M48 214h432v17H48z"/><path d="M0 237q52-17 104 0t104 0 104 0 104 0 104 0v63H0z"/><path d="M0 253q52-17 104 0t104 0 104 0 104 0 104 0"/><path d="M87 67c0-20 16-35 36-35 8-24 31-38 57-34 20 3 35 18 39 38 19 1 33 16 33 34 0 20-16 36-36 36H123c-20 0-36-16-36-39z"/><path d="M132 123l-7 20m48-20-7 20m48-20-7 20"/><path d="M316 53c0-14 11-25 25-25 5-17 22-28 41-25 14 3 25 14 28 28 13 1 24 12 24 25 0 15-12 27-27 27h-65c-15 0-27-12-27-30z"/><path d="M344 113l-6 17m35-17-6 17m35-17-6 17"/><path d="M176 255q18-9 36 0t36 0 36 0"/></svg>
        <span className="weather-art-caption"><Waves size={13}/> KARACHI · WEATHER CONTEXT</span>
      </div>
    </div>
    {error && <div className="feed-error">{error}<button onClick={() => void refresh()}>Try again</button></div>}
    <div className="weather-dashboard">
      <article className="weather-current-card"><div className="weather-card-heading"><span className="civic-eyebrow">RIGHT NOW</span><span className="weather-live"><i/> LIVE CONDITIONS</span></div><div className="weather-city">Karachi <small>Pakistan · PKT</small></div>{loading && !current ? <div className="weather-loading"><span className="loading-orbit"/> Loading conditions…</div> : current && <><div className="weather-current-main"><Icon code={current.weather_code} size={46}/><strong>{Math.round(current.temperature_2m)}<small>°C</small></strong><span>{description(current.weather_code)}</span></div><p className="weather-feels-like">Feels like {Math.round(current.apparent_temperature)}°C</p><div className="weather-metrics"><div><Droplets/><small>Humidity</small><b>{current.relative_humidity_2m}%</b></div><div><Wind/><small>Wind</small><b>{Math.round(current.wind_speed_10m)} km/h</b></div><div><CloudRain/><small>Rain now</small><b>{current.precipitation} mm</b></div></div></>}</article>
      <article className="weather-hourly-card"><div className="weather-card-heading"><span className="civic-eyebrow">COMING UP</span><span className="weather-hourly-title">NEXT SIX HOURS</span></div>{loading && !hours.length ? <div className="weather-loading">Loading forecast…</div> : <div className="weather-hourly-grid">{hours.map(item=><div className="weather-hour" key={item.time}><span>{hour(item.time)}</span><Icon code={item.code} size={20}/><b>{Math.round(item.temp)}°</b><div className="weather-chance"><i style={{width:`${Math.min(100,item.chance/maxChance*100)}%`}}/></div><small>{item.chance}% rain</small></div>)}</div>}<p className="weather-forecast-note">Rain probability is forecast guidance, not a street-level flood warning.</p></article>
    </div>
    <div className="weather-page-footer"><span>{updated ? `Updated ${updated.toLocaleTimeString('en-PK',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Karachi'})} PKT` : 'Weather data from Open-Meteo'}</span><button onClick={() => void refresh()} disabled={loading}><RefreshCw size={14}/> {loading ? 'Updating…' : 'Refresh weather'}</button><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Data by Open-Meteo</a></div>
  </section>
}
