import { AnimatePresence, motion } from 'motion/react'
import { ALL_CITIES, type City } from '../cities'
import { isNightAt } from '../geo'
import { IconClock, IconClose, IconMoon, IconSun } from './icons'

interface Props {
  cities: City[]
  names: string[]
  onNames: (n: string[]) => void
  onFly: (c: City) => void
  now: number
}

function offsetLabel(tz: string, now: number) {
  const d = new Date(now)
  const local = new Date(d.toLocaleString('en-US')).getTime()
  const there = new Date(d.toLocaleString('en-US', { timeZone: tz })).getTime()
  const diff = Math.round((there - local) / 60000)
  if (diff === 0) return 'Your time'
  const h = Math.floor(Math.abs(diff) / 60)
  const m = Math.abs(diff) % 60
  return `${diff > 0 ? '+' : '−'}${h}${m ? `:${String(m).padStart(2, '0')}` : ''} h`
}

export function Clocks({ cities, names, onNames, onFly, now }: Props) {
  return (
    <section className="panel glass clocks" aria-labelledby="clocks-title">
      <header className="panel-head">
        <div className="panel-title">
          <IconClock />
          <h2 id="clocks-title">World clocks</h2>
        </div>
        <select
          className="add-city"
          value=""
          onChange={(e) => e.target.value && onNames([...names, e.target.value].slice(-6))}
          aria-label="Add a city"
        >
          <option value="">Add city</option>
          {ALL_CITIES.filter((c) => !names.includes(c.name)).map((c) => (
            <option key={c.name} value={c.name}>{c.name}</option>
          ))}
        </select>
      </header>
      {cities.length === 0 && <p className="empty">Add a city to compare times.</p>}
      <ul className="clock-list">
        <AnimatePresence initial={false}>
          {cities.map((c) => {
            const night = isNightAt(c.lat, c.lon, new Date(now))
            return (
              <motion.li key={c.name} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <button className="clock-row" onClick={() => onFly(c)} title={`Show ${c.name} on the globe`}>
                  <span className={`dn${night ? ' night' : ''}`}>{night ? <IconMoon /> : <IconSun />}</span>
                  <span className="clock-city">
                    <strong>{c.name}</strong>
                    <small>{offsetLabel(c.tz, now)}</small>
                  </span>
                  <time>{new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', timeZone: c.tz }).format(now)}</time>
                </button>
                <button className="icon-btn sm" aria-label={`Remove ${c.name}`} onClick={() => onNames(names.filter((n) => n !== c.name))}>
                  <IconClose />
                </button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </section>
  )
}
