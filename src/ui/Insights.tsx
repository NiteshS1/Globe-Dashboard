import { useMemo } from 'react'
import { motion } from 'motion/react'
import { energyKt, magColor, region } from '../geo'
import type { Quake } from '../data'

const MAG_BINS = [
  { label: '<3', min: -1, max: 3 },
  { label: '3–4', min: 3, max: 4 },
  { label: '4–5', min: 4, max: 5 },
  { label: '5–6', min: 5, max: 6 },
  { label: '6–7', min: 6, max: 7 },
  { label: '7+', min: 7, max: 99 },
]

const DEPTHS = [
  { label: 'Shallow', note: 'under 70 km', max: 70, color: '#ffb13d' },
  { label: 'Intermediate', note: '70–300 km', max: 300, color: '#7df9e8' },
  { label: 'Deep', note: 'over 300 km', max: 1e9, color: '#8a7dff' },
]

function formatEnergy(kt: number) {
  if (kt >= 1000) return { v: (kt / 1000).toFixed(1), u: 'megatons of TNT' }
  if (kt >= 1) return { v: kt.toFixed(1), u: 'kilotons of TNT' }
  return { v: (kt * 1000).toFixed(0), u: 'tons of TNT' }
}

export function Insights({ quakes, onRegion }: { quakes: Quake[]; onRegion: (r: string) => void }) {
  const stats = useMemo(() => {
    const mags = MAG_BINS.map((b) => quakes.filter((q) => q.mag >= b.min && q.mag < b.max).length)
    const depth = DEPTHS.map((d, i) => quakes.filter((q) => q.depth < d.max && (i === 0 || q.depth >= DEPTHS[i - 1].max)).length)
    const regions = new Map<string, number>()
    quakes.forEach((q) => regions.set(region(q.place), (regions.get(region(q.place)) ?? 0) + 1))
    const top = [...regions.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
    const avg = quakes.length ? quakes.reduce((s, q) => s + q.mag, 0) / quakes.length : 0
    const tsunami = quakes.filter((q) => q.tsunami).length
    return { mags, depth, top, avg, tsunami, energy: energyKt(quakes.map((q) => q.mag)) }
  }, [quakes])

  if (!quakes.length) return <p className="empty">Nothing to analyse in this period. Pick a longer range or lower the magnitude filter.</p>

  const maxMag = Math.max(1, ...stats.mags)
  const e = formatEnergy(stats.energy)
  const topMax = stats.top[0]?.[1] ?? 1

  return (
    <div className="insights">
      <div className="kpis">
        <div className="kpi kpi-wide">
          <span>Energy released</span>
          <strong>{e.v}</strong>
          <small>{e.u}</small>
        </div>
        <div className="kpi">
          <span>Average</span>
          <strong>M{stats.avg.toFixed(1)}</strong>
        </div>
        <div className="kpi">
          <span>Tsunami alerts</span>
          <strong className={stats.tsunami ? 'warn' : ''}>{stats.tsunami}</strong>
        </div>
      </div>

      <section>
        <h3>By magnitude</h3>
        <div className="histo">
          {stats.mags.map((n, i) => (
            <div key={MAG_BINS[i].label} className="histo-col">
              <span className="histo-n">{n}</span>
              <div className="histo-bar-wrap">
                <motion.div
                  className="histo-bar"
                  style={{ background: magColor((MAG_BINS[i].min + MAG_BINS[i].max) / 2 || 2) }}
                  initial={{ height: 0 }}
                  animate={{ height: `${(n / maxMag) * 100}%` }}
                  transition={{ duration: 0.6, delay: i * 0.04, ease: [0.2, 0.8, 0.2, 1] }}
                />
              </div>
              <span className="histo-l">{MAG_BINS[i].label}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3>By depth</h3>
        <div className="stack" role="img" aria-label={DEPTHS.map((d, i) => `${d.label}: ${stats.depth[i]}`).join(', ')}>
          {stats.depth.map((n, i) => (
            <motion.span key={i} style={{ background: DEPTHS[i].color }} initial={{ flexGrow: 0 }} animate={{ flexGrow: n }} transition={{ duration: 0.6 }} />
          ))}
        </div>
        <ul className="stack-legend">
          {DEPTHS.map((d, i) => (
            <li key={d.label}>
              <i style={{ background: d.color }} />
              <span>{d.label} <small>{d.note}</small></span>
              <strong>{stats.depth[i]}</strong>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Most active regions</h3>
        <ul className="regions">
          {stats.top.map(([r, n]) => (
            <li key={r}>
              <button onClick={() => onRegion(r)} title={`Show only ${r}`}>
                <span className="r-name">{r}</span>
                <span className="r-bar"><motion.span initial={{ width: 0 }} animate={{ width: `${(n / topMax) * 100}%` }} transition={{ duration: 0.6 }} /></span>
                <strong>{n}</strong>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
