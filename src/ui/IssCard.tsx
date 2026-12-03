import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Iss, Status } from '../data'
import { formatCoord, haversineKm } from '../geo'
import { IconSatellite, IconTarget } from './icons'

interface Props {
  iss: Iss | null
  status: Status
  follow: boolean
  onFollow: (v: boolean) => void
}

const EARTH_R = 6371

export function IssCard({ iss, status, follow, onFollow }: Props) {
  const [me, setMe] = useState<{ lat: number; lon: number } | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)

  const locate = () => {
    if (!navigator.geolocation) return setGeoError('Your browser does not share location.')
    navigator.geolocation.getCurrentPosition(
      (p) => { setMe({ lat: p.coords.latitude, lon: p.coords.longitude }); setGeoError(null) },
      () => setGeoError('Location permission was denied. Allow it in the address bar to see the distance.'),
    )
  }

  const period = iss ? (2 * Math.PI * (EARTH_R + iss.altitude)) / iss.velocity * 60 : 0
  const dist = iss && me ? haversineKm(me.lat, me.lon, iss.lat, iss.lon) : null

  return (
    <section className="panel glass iss" aria-labelledby="iss-title">
      <header className="panel-head">
        <div className="panel-title">
          <IconSatellite />
          <h2 id="iss-title">Space station</h2>
          {iss && <span className={`live-dot${iss.visibility === 'daylight' ? '' : ' shade'}`} aria-hidden />}
        </div>
        <button className={`chip-btn${follow ? ' on' : ''}`} aria-pressed={follow} onClick={() => onFollow(!follow)} disabled={!iss}>
          <IconTarget /> {follow ? 'Following' : 'Follow'}
        </button>
      </header>

      {iss ? (
        <>
          <div className="iss-hero">
            <strong>{Math.round(iss.velocity).toLocaleString()}</strong>
            <span>km/h</span>
          </div>
          <dl className="facts">
            <div><dt>Over</dt><dd>{formatCoord(iss.lat, iss.lon)}</dd></div>
            <div><dt>Altitude</dt><dd>{Math.round(iss.altitude)} km</dd></div>
            <div><dt>One orbit</dt><dd>{Math.round(period)} min</dd></div>
            <div><dt>Light</dt><dd>{iss.visibility === 'daylight' ? 'In sunlight' : 'In Earth’s shadow'}</dd></div>
            <div>
              <dt>From you</dt>
              <dd>
                {dist != null ? (
                  `${Math.round(dist).toLocaleString()} km`
                ) : (
                  <button className="link" onClick={locate}>Use my location</button>
                )}
              </dd>
            </div>
          </dl>
          <AnimatePresence>
            {geoError && (
              <motion.p className="note" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                {geoError}
              </motion.p>
            )}
          </AnimatePresence>
        </>
      ) : (
        <p className="empty">{status === 'error' ? 'Position unavailable. Retrying every few seconds.' : 'Locating the station…'}</p>
      )}
    </section>
  )
}
