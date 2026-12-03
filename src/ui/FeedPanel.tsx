import { forwardRef, useMemo, useState } from 'react'
import { RANGES, type Quake, type QuakeRange, type Status } from '../data'
import { magColor, region, timeAgo } from '../geo'
import { Insights } from './Insights'
import { IconClose, IconSearch, IconWave } from './icons'

type Tab = 'feed' | 'insights'
type Sort = 'time' | 'mag'

interface Props {
  quakes: Quake[]
  status: Status
  range: QuakeRange
  onRange: (r: QuakeRange) => void
  minMag: number
  onMinMag: (m: number) => void
  search: string
  onSearch: (s: string) => void
  selected: Quake | null
  hovered: Quake | null
  onSelect: (q: Quake) => void
  onHover: (q: Quake | null) => void
  onRetry: () => void
  now: number
}

export const FeedPanel = forwardRef<HTMLInputElement, Props>(function FeedPanel(p, searchRef) {
  const [tab, setTab] = useState<Tab>('feed')
  const [sort, setSort] = useState<Sort>('time')

  const list = useMemo(() => {
    const q = p.search.trim().toLowerCase()
    const l = q ? p.quakes.filter((x) => x.place.toLowerCase().includes(q)) : p.quakes
    return [...l].sort((a, b) => (sort === 'time' ? b.time - a.time : b.mag - a.mag))
  }, [p.quakes, p.search, sort])

  return (
    <aside className="panel glass feed" aria-label="Earthquakes">
      <header className="panel-head">
        <div className="panel-title">
          <IconWave />
          <h2>Earthquakes</h2>
          {p.status === 'loading' && <span className="spinner" aria-label="Loading" />}
        </div>
        <div className="tabs" role="tablist">
          {(['feed', 'insights'] as Tab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
              {t === 'feed' ? 'Feed' : 'Insights'}
            </button>
          ))}
        </div>
      </header>

      <div className="filters">
        <div className="seg" role="radiogroup" aria-label="Time range">
          {(Object.keys(RANGES) as QuakeRange[]).map((r) => (
            <button key={r} role="radio" aria-checked={p.range === r} onClick={() => p.onRange(r)} title={RANGES[r].label}>
              {RANGES[r].short}
            </button>
          ))}
        </div>
        <p className="range-note">{RANGES[p.range].label}</p>
        <label className="slider-row">
          <span>Minimum magnitude</span>
          <output>M{p.minMag.toFixed(1)}</output>
          <input type="range" min={0} max={7} step={0.5} value={p.minMag} onChange={(e) => p.onMinMag(+e.target.value)} />
        </label>
      </div>

      {p.status === 'error' && (
        <div className="empty">
          <p>Couldn't reach the USGS earthquake feed. Check your connection, then try again.</p>
          <button className="btn" onClick={p.onRetry}>Try again</button>
        </div>
      )}

      {tab === 'feed' ? (
        <>
          <div className="list-tools">
            <label className="search">
              <IconSearch />
              <input
                ref={searchRef}
                value={p.search}
                onChange={(e) => p.onSearch(e.target.value)}
                placeholder="Filter by place"
                aria-label="Filter earthquakes by place"
              />
              {p.search && (
                <button className="icon-btn sm" onClick={() => p.onSearch('')} aria-label="Clear filter"><IconClose /></button>
              )}
            </label>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
              <option value="time">Newest</option>
              <option value="mag">Strongest</option>
            </select>
          </div>
          <p className="count">{list.length} {list.length === 1 ? 'earthquake' : 'earthquakes'}</p>
          {p.status === 'ok' && list.length === 0 && (
            <p className="empty">No matches. Clear the place filter or lower the minimum magnitude.</p>
          )}
          <ol className="quake-list">
            {list.slice(0, 200).map((q) => (
              <li key={q.id}>
                <button
                  className={`${p.selected?.id === q.id ? 'active' : ''}${p.hovered?.id === q.id ? ' hover' : ''}`}
                  onClick={() => p.onSelect(q)}
                  onMouseEnter={() => p.onHover(q)}
                  onMouseLeave={() => p.onHover(null)}
                >
                  <span className="mag" style={{ '--c': magColor(q.mag) } as React.CSSProperties}>{q.mag.toFixed(1)}</span>
                  <span className="where">
                    <strong>{q.place}</strong>
                    <small>
                      {timeAgo(q.time, p.now)} · {Math.round(q.depth)} km deep
                      {q.tsunami && <em className="flag">Tsunami alert</em>}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className="scroll">
          <Insights
            quakes={p.quakes}
            onRegion={(r) => {
              p.onSearch(region(r))
              setTab('feed')
            }}
          />
        </div>
      )}
    </aside>
  )
})
