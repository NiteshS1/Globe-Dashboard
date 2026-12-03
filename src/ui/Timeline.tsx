import { useMemo, useRef } from 'react'
import { magColor } from '../geo'
import type { Quake } from '../data'
import { IconPause, IconPlay } from './icons'

const BINS = 72

interface Props {
  quakes: Quake[]
  start: number
  end: number
  cursor: number | null
  playing: boolean
  onCursor: (t: number | null) => void
  onTogglePlay: () => void
}

const fmt = (t: number, span: number) =>
  new Date(t).toLocaleString(undefined, span > 86400e3 * 1.5 ? { month: 'short', day: 'numeric' } : { hour: '2-digit', minute: '2-digit' })

export function Timeline({ quakes, start, end, cursor, playing, onCursor, onTogglePlay }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const span = end - start

  const bins = useMemo(() => {
    const b = Array.from({ length: BINS }, () => ({ n: 0, max: 0 }))
    for (const q of quakes) {
      const i = Math.min(BINS - 1, Math.max(0, Math.floor(((q.time - start) / span) * BINS)))
      b[i].n++
      b[i].max = Math.max(b[i].max, q.mag)
    }
    return b
  }, [quakes, start, span])
  const peak = Math.max(1, ...bins.map((b) => b.n))
  const pos = cursor == null ? 1 : Math.min(1, Math.max(0, (cursor - start) / span))

  const scrub = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect()
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    onCursor(f >= 0.995 ? null : start + f * span)
  }

  return (
    <div className="timeline glass">
      <button className="play" onClick={onTogglePlay} aria-label={playing ? 'Pause replay' : 'Replay this period'}>
        {playing ? <IconPause /> : <IconPlay />}
      </button>
      <div className="tl-body">
        <div className="tl-head">
          <span>{playing ? 'Replaying' : cursor == null ? 'Live' : 'Showing up to'}</span>
          <strong>{cursor == null ? 'Now' : new Date(cursor).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</strong>
          {cursor != null && !playing && (
            <button className="tl-live" onClick={() => onCursor(null)}>Back to live</button>
          )}
        </div>
        <div
          ref={ref}
          className="tl-track"
          role="slider"
          tabIndex={0}
          aria-label="Timeline position"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos * 100)}
          onPointerDown={(e) => {
            ;(e.target as Element).setPointerCapture(e.pointerId)
            scrub(e.clientX)
          }}
          onPointerMove={(e) => e.buttons === 1 && scrub(e.clientX)}
          onKeyDown={(e) => {
            const step = span / BINS
            const cur = cursor ?? end
            if (e.key === 'ArrowLeft') onCursor(Math.max(start, cur - step))
            if (e.key === 'ArrowRight') onCursor(cur + step >= end ? null : cur + step)
          }}
        >
          {bins.map((b, i) => (
            <span
              key={i}
              className="tl-bar"
              style={{
                height: `${b.n ? 12 + (b.n / peak) * 88 : 4}%`,
                background: b.n ? magColor(b.max) : undefined,
                opacity: i / BINS <= pos ? 1 : 0.25,
              }}
            />
          ))}
          <span className="tl-head-line" style={{ left: `${pos * 100}%` }} />
        </div>
        <div className="tl-axis">
          <span>{fmt(start, span)}</span>
          <span>{fmt(start + span / 2, span)}</span>
          <span>Now</span>
        </div>
      </div>
    </div>
  )
}
