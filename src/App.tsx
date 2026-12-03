import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Scene, type FlyTarget, type Layers } from './scene/Scene'
import { RANGES, useIss, useNow, usePersistent, useQuakes, type Quake, type QuakeRange } from './data'
import { ALL_CITIES, DEFAULT_CITIES } from './cities'
import { magColor } from './geo'
import { FeedPanel } from './ui/FeedPanel'
import { IssCard } from './ui/IssCard'
import { Clocks } from './ui/Clocks'
import { Timeline } from './ui/Timeline'
import { QuakeDetail } from './ui/QuakeDetail'
import { IconExpand, IconKeyboard, IconLayers, IconRotate } from './ui/icons'

const REPLAY_MS = 14000

const SHORTCUTS: [string, string][] = [
  ['Space', 'Play or pause the replay'],
  ['F', 'Follow the space station'],
  ['R', 'Reset the view'],
  ['/', 'Filter earthquakes by place'],
  ['← →', 'Step through the timeline (when focused)'],
  ['Esc', 'Close details and menus'],
]

export default function App() {
  const [range, setRange] = usePersistent<QuakeRange>('pw.range', 'day')
  const { quakes, status, updated, retry } = useQuakes(range)
  const { iss, trail, status: issStatus } = useIss()
  const now = useNow(1000)

  const [layers, setLayers] = usePersistent<Layers>('pw.layers', { quakes: true, iss: true, borders: true, cities: true })
  const [autoRotate, setAutoRotate] = usePersistent('pw.rotate', true)
  const [cityNames, setCityNames] = usePersistent<string[]>('pw.cities', DEFAULT_CITIES)
  const [minMag, setMinMag] = useState(0)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Quake | null>(null)
  const [hovered, setHovered] = useState<Quake | null>(null)
  const [fly, setFly] = useState<FlyTarget | null>(null)
  const [follow, setFollow] = useState(false)
  const [cursor, setCursor] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [menu, setMenu] = useState<null | 'layers' | 'keys'>(null)
  const [resetKey, setResetKey] = useState(0)
  const searchRef = useRef<HTMLInputElement>(null)

  const span = RANGES[range].span
  const end = updated ?? now
  const start = end - span

  const cities = useMemo(() => cityNames.map((n) => ALL_CITIES.find((c) => c.name === n)).filter((c): c is NonNullable<typeof c> => !!c), [cityNames])
  const byMag = useMemo(() => quakes.filter((q) => q.mag >= minMag), [quakes, minMag])
  const onGlobe = useMemo(() => (cursor == null ? byMag : byMag.filter((q) => q.time <= cursor)), [byMag, cursor])
  const strongest = useMemo(() => onGlobe.reduce<Quake | null>((m, q) => (!m || q.mag > m.mag ? q : m), null), [onGlobe])

  // Fallback in case the intro animation is throttled (background tab, slow GPU).
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 3200)
    return () => clearTimeout(id)
  }, [])

  // Reset transient state when the data range changes.
  useEffect(() => {
    setCursor(null)
    setPlaying(false)
    setSelected(null)
  }, [range])

  // Replay: sweep the cursor across the period.
  useEffect(() => {
    if (!playing) return
    let raf = 0
    const from = cursor != null && cursor < end - span * 0.02 ? cursor : start
    const t0 = performance.now() - ((from - start) / span) * REPLAY_MS
    const tick = (t: number) => {
      const f = (t - t0) / REPLAY_MS
      if (f >= 1) {
        setCursor(null)
        setPlaying(false)
        return
      }
      setCursor(start + f * span)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing]) // eslint-disable-line react-hooks/exhaustive-deps

  const select = useCallback((q: Quake) => {
    setSelected(q)
    setFollow(false)
    setFly({ lat: q.lat, lon: q.lon, key: Date.now() })
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (e.key === 'Escape') {
        setSelected(null)
        setMenu(null)
        ;(e.target as HTMLElement).blur?.()
        return
      }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return
      if (e.key === ' ' && tag !== 'BUTTON') { e.preventDefault(); setPlaying((p) => !p) }
      else if (e.key === 'f' || e.key === 'F') setFollow((f) => !f)
      else if (e.key === 'r' || e.key === 'R') { setFollow(false); setFly(null); setResetKey((k) => k + 1) }
      else if (e.key === '/') { e.preventDefault(); searchRef.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const enter = (i: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
    transition: { duration: 0.6, delay: 0.08 * i, ease: [0.2, 0.8, 0.2, 1] as [number, number, number, number] },
  })

  return (
    <div className="app">
      <Scene
        quakes={onGlobe}
        iss={iss}
        trail={trail}
        cities={cities}
        layers={layers}
        selected={selected}
        hovered={hovered}
        onHover={setHovered}
        onSelect={select}
        fly={fly}
        follow={follow}
        autoRotate={autoRotate}
        onUserMove={() => { setFollow(false); setFly(null) }}
        onIntroDone={() => setReady(true)}
        resetKey={resetKey}
      />

      <AnimatePresence>
        {!ready && (
          <motion.div className="intro" exit={{ opacity: 0, filter: 'blur(8px)' }} transition={{ duration: 0.8 }}>
            <motion.h1 initial={{ opacity: 0, letterSpacing: '0.4em' }} animate={{ opacity: 1, letterSpacing: '0.02em' }} transition={{ duration: 1.6, ease: [0.2, 0.8, 0.2, 1] }}>
              Planet Watch
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
              Earthquakes and the space station, live
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="hud">
        <motion.header className="topbar" {...enter(0)}>
          <div className="brand">
            <span className="logo" aria-hidden />
            <h1>Planet Watch</h1>
            <span className={`status-pill ${status}`}>{status === 'ok' ? 'Live' : status === 'loading' ? 'Updating' : 'Offline'}</span>
          </div>

          <dl className="readouts">
            <div>
              <dt>UTC</dt>
              <dd>{new Date(now).toISOString().slice(11, 19)}</dd>
            </div>
            <div>
              <dt>On the globe</dt>
              <dd>{onGlobe.length}</dd>
            </div>
            <div>
              <dt>Largest</dt>
              <dd style={{ color: strongest ? magColor(strongest.mag) : undefined }}>
                {strongest ? (
                  <button className="link-plain" onClick={() => select(strongest)} title={strongest.place}>M{strongest.mag.toFixed(1)}</button>
                ) : '–'}
              </dd>
            </div>
            <div>
              <dt>ISS speed</dt>
              <dd>{iss ? `${(iss.velocity / 3600).toFixed(2)} km/s` : '–'}</dd>
            </div>
          </dl>

          <div className="tools">
            <div className="menu-wrap">
              <button className={`icon-btn${menu === 'layers' ? ' on' : ''}`} onClick={() => setMenu(menu === 'layers' ? null : 'layers')} aria-expanded={menu === 'layers'} aria-label="Layers" title="Layers">
                <IconLayers />
              </button>
              <AnimatePresence>
                {menu === 'layers' && (
                  <motion.div className="menu glass" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                    {([
                      ['quakes', 'Earthquakes'],
                      ['iss', 'Space station and orbit'],
                      ['borders', 'Country borders'],
                      ['cities', 'City labels'],
                    ] as [keyof Layers, string][]).map(([k, label]) => (
                      <label key={k} className="switch">
                        <input type="checkbox" checked={layers[k]} onChange={(e) => setLayers({ ...layers, [k]: e.target.checked })} />
                        <span className="track" aria-hidden><span /></span>
                        {label}
                      </label>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button className={`icon-btn${autoRotate ? ' on' : ''}`} onClick={() => setAutoRotate(!autoRotate)} aria-pressed={autoRotate} aria-label="Auto-rotate" title="Auto-rotate">
              <IconRotate />
            </button>
            <div className="menu-wrap">
              <button className={`icon-btn${menu === 'keys' ? ' on' : ''}`} onClick={() => setMenu(menu === 'keys' ? null : 'keys')} aria-expanded={menu === 'keys'} aria-label="Keyboard shortcuts" title="Keyboard shortcuts">
                <IconKeyboard />
              </button>
              <AnimatePresence>
                {menu === 'keys' && (
                  <motion.div className="menu glass keys" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                    {SHORTCUTS.map(([k, d]) => (
                      <div key={k} className="key-row"><kbd>{k}</kbd><span>{d}</span></div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button className="icon-btn" onClick={toggleFullscreen} aria-label="Full screen" title="Full screen">
              <IconExpand />
            </button>
          </div>
        </motion.header>

        <motion.div className="col-left" {...enter(1)}>
          <FeedPanel
            ref={searchRef}
            quakes={byMag}
            status={status}
            range={range}
            onRange={setRange}
            minMag={minMag}
            onMinMag={setMinMag}
            search={search}
            onSearch={setSearch}
            selected={selected}
            hovered={hovered}
            onSelect={select}
            onHover={setHovered}
            onRetry={retry}
            now={now}
          />
        </motion.div>

        <div className="col-center">
          <AnimatePresence mode="wait">
            {selected && <QuakeDetail key={selected.id} q={selected} onClose={() => setSelected(null)} now={now} />}
          </AnimatePresence>
          <motion.div {...enter(3)}>
            <Timeline
              quakes={byMag}
              start={start}
              end={end}
              cursor={cursor}
              playing={playing}
              onCursor={(t) => { setPlaying(false); setCursor(t) }}
              onTogglePlay={() => setPlaying((p) => !p)}
            />
          </motion.div>
        </div>

        <motion.div className="col-right" {...enter(2)}>
          <IssCard iss={iss} status={issStatus} follow={follow} onFollow={(v) => { setFollow(v); if (v) setSelected(null) }} />
          <Clocks cities={cities} names={cityNames} onNames={setCityNames} onFly={(c) => { setFollow(false); setFly({ lat: c.lat, lon: c.lon, key: Date.now() }) }} now={now} />
        </motion.div>
      </div>
    </div>
  )
}
