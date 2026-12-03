import * as THREE from 'three'

/** Latitude/longitude in degrees to a point on (or above) a unit globe. */
export function toVec3(lat: number, lon: number, alt = 0) {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lon + 180) * Math.PI) / 180
  const r = 1 + alt
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta))
}

/** Inverse of toVec3 for a unit vector. */
export function toLatLon(v: THREE.Vector3) {
  const n = v.clone().normalize()
  const lat = (Math.asin(n.y) * 180) / Math.PI
  let lon = (Math.atan2(n.z, -n.x) * 180) / Math.PI - 180
  if (lon < -180) lon += 360
  return { lat, lon }
}

/** Approximate point on Earth where the sun is directly overhead. */
export function subsolar(date = new Date()) {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0)
  const day = (date.getTime() - start) / 86400000
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10))
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600
  let lon = (12 - hours) * 15
  if (lon < -180) lon += 360
  if (lon > 180) lon -= 360
  return { lat: decl, lon }
}

export function isNightAt(lat: number, lon: number, date = new Date()) {
  const s = subsolar(date)
  return toVec3(lat, lon).dot(toVec3(s.lat, s.lon)) < -0.05
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = (d: number) => (d * Math.PI) / 180
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

/** Seismic energy in kilotons of TNT (Gutenberg–Richter energy relation). */
export function energyKt(mags: number[]) {
  return mags.reduce((s, m) => s + Math.pow(10, 1.5 * m + 4.8), 0) / 4.184e12
}

export function region(place: string) {
  const i = place.lastIndexOf(', ')
  return i >= 0 ? place.slice(i + 2) : place.replace(/^.* of /, '')
}

export const MAG_COLORS = ['#ffe08a', '#ffb13d', '#ff7a3d', '#ff3d5a', '#ff2d95']
export function magColor(mag: number) {
  if (mag >= 7) return MAG_COLORS[4]
  if (mag >= 6) return MAG_COLORS[3]
  if (mag >= 5) return MAG_COLORS[2]
  if (mag >= 4) return MAG_COLORS[1]
  return MAG_COLORS[0]
}

export function timeAgo(ms: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ms) / 1000))
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 48) return `${h} h ago`
  return `${Math.round(h / 24)} days ago`
}

export function formatCoord(lat: number, lon: number) {
  return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`
}
