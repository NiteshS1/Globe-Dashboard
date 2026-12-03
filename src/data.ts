import { useEffect, useState } from 'react'

export interface Quake {
  id: string
  mag: number
  place: string
  time: number
  lat: number
  lon: number
  depth: number
  url: string
  tsunami: boolean
  felt: number | null
}

export interface Iss {
  lat: number
  lon: number
  altitude: number
  velocity: number
  visibility: string
  time: number
}

export type QuakeRange = 'hour' | 'day' | 'week' | 'month'

export const RANGES: Record<QuakeRange, { label: string; short: string; feed: string; span: number }> = {
  hour: { label: 'Past hour, all sizes', short: 'Hour', feed: 'all_hour', span: 3600e3 },
  day: { label: 'Past day, M2.5 and up', short: 'Day', feed: '2.5_day', span: 86400e3 },
  week: { label: 'Past week, M4.5 and up', short: 'Week', feed: '4.5_week', span: 7 * 86400e3 },
  month: { label: 'Past month, significant', short: 'Month', feed: 'significant_month', span: 30 * 86400e3 },
}

export type Status = 'loading' | 'ok' | 'error'

export function useQuakes(range: QuakeRange) {
  const [quakes, setQuakes] = useState<Quake[]>([])
  const [status, setStatus] = useState<Status>('loading')
  const [updated, setUpdated] = useState<number | null>(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let alive = true
    setStatus('loading')
    const url = `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${RANGES[range].feed}.geojson`
    const load = () =>
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status))
          return r.json()
        })
        .then((json) => {
          if (!alive) return
          type F = {
            id: string
            properties: { mag: number | null; place: string | null; time: number; url: string; tsunami: number; felt: number | null }
            geometry: { coordinates: [number, number, number] }
          }
          setQuakes(
            (json.features as F[])
              .filter((f) => f.properties.mag != null)
              .map((f) => ({
                id: f.id,
                mag: Math.max(0, f.properties.mag as number),
                place: f.properties.place ?? 'Unknown location',
                time: f.properties.time,
                url: f.properties.url,
                tsunami: f.properties.tsunami === 1,
                felt: f.properties.felt,
                lon: f.geometry.coordinates[0],
                lat: f.geometry.coordinates[1],
                depth: f.geometry.coordinates[2],
              })),
          )
          setUpdated(Date.now())
          setStatus('ok')
        })
        .catch(() => alive && setStatus('error'))
    load()
    const id = setInterval(load, 2 * 60 * 1000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [range, reload])

  return { quakes, status, updated, retry: () => setReload((r) => r + 1) }
}

export function useIss() {
  const [iss, setIss] = useState<Iss | null>(null)
  const [trail, setTrail] = useState<{ lat: number; lon: number }[]>([])
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    let alive = true
    const load = () =>
      fetch('https://api.wheretheiss.at/v1/satellites/25544')
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status))
          return r.json()
        })
        .then((d) => {
          if (!alive) return
          const next: Iss = { lat: d.latitude, lon: d.longitude, altitude: d.altitude, velocity: d.velocity, visibility: d.visibility, time: d.timestamp * 1000 }
          setIss(next)
          setTrail((t) => [...t.slice(-240), { lat: next.lat, lon: next.lon }])
          setStatus('ok')
        })
        .catch(() => alive && setStatus((s) => (s === 'ok' ? 'ok' : 'error')))
    load()
    const id = setInterval(load, 4000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [])

  return { iss, trail, status }
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

export function usePersistent<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* ignore */ }
  }, [key, v])
  return [v, setV] as const
}
