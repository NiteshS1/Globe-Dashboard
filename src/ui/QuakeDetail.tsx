import { motion } from 'motion/react'
import type { Quake } from '../data'
import { energyKt, formatCoord, magColor, timeAgo } from '../geo'
import { IconClose, IconExternal } from './icons'

export function QuakeDetail({ q, onClose, now }: { q: Quake; onClose: () => void; now: number }) {
  const kt = energyKt([q.mag])
  return (
    <motion.section
      className="detail glass"
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.98 }}
      transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
      aria-label="Selected earthquake"
    >
      <div className="detail-mag" style={{ '--c': magColor(q.mag) } as React.CSSProperties}>
        <strong>{q.mag.toFixed(1)}</strong>
        <span>magnitude</span>
      </div>
      <div className="detail-body">
        <h3>{q.place}</h3>
        <dl>
          <div><dt>When</dt><dd>{timeAgo(q.time, now)}</dd></div>
          <div><dt>Depth</dt><dd>{q.depth.toFixed(0)} km</dd></div>
          <div><dt>Energy</dt><dd>{kt >= 1 ? `${kt.toFixed(1)} kt` : `${(kt * 1000).toFixed(1)} t`} TNT</dd></div>
          <div><dt>Felt reports</dt><dd>{q.felt ?? 0}</dd></div>
        </dl>
        <p className="detail-meta">
          {formatCoord(q.lat, q.lon)} · {new Date(q.time).toLocaleString()}
          {q.tsunami && <em className="flag">Tsunami alert</em>}
        </p>
      </div>
      <div className="detail-actions">
        <button className="icon-btn" onClick={onClose} aria-label="Close details"><IconClose /></button>
        <a className="btn" href={q.url} target="_blank" rel="noreferrer">USGS report <IconExternal /></a>
      </div>
    </motion.section>
  )
}
