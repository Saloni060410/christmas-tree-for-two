import type { ReactNode } from 'react'
import { FOOT, LIGHTS, asFoot, asLights } from '../lib/catalog'
import { useTree } from '../state/store'

const STROKE = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Preview of a light string: a drooping wire with bulbs in the colours that option uses. */
function StringIcon({ colours }: { colours: string[] }) {
  const xs = [8, 20, 32, 44, 56]
  return (
    <svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">
      <path d="M2 8 Q16 26 32 12 T62 10" {...STROKE} opacity={0.55} />
      {xs.map((x, i) => {
        const y = [16, 21, 15, 17, 14][i]
        const c = colours[i % colours.length]
        return (
          <g key={x}>
            <circle cx={x} cy={y + 4} r={6.5} fill={c} opacity={0.25} />
            <circle cx={x} cy={y + 4} r={3.6} fill={c} />
          </g>
        )
      })}
    </svg>
  )
}

const LIGHT_ICON: Record<string, ReactNode> = {
  off: (
    <svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">
      <path d="M2 8 Q16 26 32 12 T62 10" {...STROKE} opacity={0.55} />
      {[8, 20, 32, 44, 56].map((x, i) => (
        <circle key={x} cx={x} cy={[20, 25, 19, 21, 18][i]} r={3.4} {...STROKE} opacity={0.5} />
      ))}
    </svg>
  ),
  warm: <StringIcon colours={['#ffb860']} />,
  rainbow: <StringIcon colours={['#ff5f57', '#ffb84a', '#6fd16f', '#4fb4ff', '#b078ff']} />,
  icy: <StringIcon colours={['#cfe8ff', '#8fc7ff']} />,
  rose: <StringIcon colours={['#ff6f9f', '#ffc247']} />,
}

const FOOT_ICON: Record<string, ReactNode> = {
  off: (
    <svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">
      <path d="M8 32h48" {...STROKE} opacity={0.5} />
    </svg>
  ),
  gifts: (
    <svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">
      <rect x="8" y="20" width="22" height="14" rx="2" {...STROKE} />
      <path d="M19 20v14M8 26h22" {...STROKE} />
      <rect x="34" y="12" width="22" height="22" rx="2" {...STROKE} />
      <path d="M45 12v22M34 21h22M45 12c-4-7-9-4-6 0M45 12c4-7 9-4 6 0" {...STROKE} />
    </svg>
  ),
  train: (
    <svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">
      <rect x="6" y="16" width="16" height="12" rx="2" {...STROKE} />
      <rect x="26" y="12" width="30" height="16" rx="3" {...STROKE} />
      <path d="M48 12V6h5v6M26 20h30" {...STROKE} />
      <circle cx="14" cy="31" r="3" {...STROKE} />
      <circle cx="33" cy="31" r="3" {...STROKE} />
      <circle cx="48" cy="31" r="3" {...STROKE} />
      <path d="M2 36h60" {...STROKE} opacity={0.5} />
    </svg>
  ),
  cottage: (
    <svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">
      <path d="M10 20 32 5l22 15M15 17v17h34V17" {...STROKE} />
      <rect x="27" y="22" width="10" height="12" rx="1.5" {...STROKE} />
      <path d="M40 8l4-3 3 5" {...STROKE} opacity={0.7} />
    </svg>
  ),
  snowmen: (
    <svg viewBox="0 0 64 40" width="64" height="40" aria-hidden="true">
      <circle cx="22" cy="29" r="8" {...STROKE} />
      <circle cx="22" cy="16" r="5.5" {...STROKE} />
      <path d="M17 11h10M19 11V6h6v5" {...STROKE} />
      <circle cx="46" cy="31" r="5.5" {...STROKE} />
      <circle cx="46" cy="22" r="4" {...STROKE} />
    </svg>
  ),
}

interface Option {
  id: string
  label: string
  hint: string
}

function Options({ label, items, value, icons, onPick }: {
  label: string
  items: readonly Option[]
  value: string
  icons: Record<string, ReactNode>
  onPick: (id: string) => void
}) {
  return (
    <div className="style-grid" role="group" aria-label={label}>
      {items.map((o) => (
        <button key={o.id} type="button" className="style-card" aria-pressed={value === o.id} onClick={() => onPick(o.id)}>
          <span className="style-icon">{icons[o.id]}</span>
          <strong>{o.label}</strong>
          <small>{o.hint}</small>
        </button>
      ))}
    </div>
  )
}

/** Lights tab: pick the string of lights. Shared with the other person and saved. */
export function LightsPanel() {
  const lights = useTree((s) => asLights(s.style.lights))
  const setStyle = useTree((s) => s.setStyle)
  return (
    <div className="shelf">
      <p className="note-seal">Either of you can change the lights. The tree updates for both.</p>
      <Options label="Tree lights" items={LIGHTS} value={lights} icons={LIGHT_ICON} onPick={(id) => void setStyle({ lights: id })} />
    </div>
  )
}

/** Foot tab: pick what stands under the tree. */
export function FootPanel() {
  const foot = useTree((s) => asFoot(s.style.foot))
  const setStyle = useTree((s) => s.setStyle)
  return (
    <div className="shelf">
      <p className="note-seal">Turn the tree to see it all the way round.</p>
      <Options label="Foot of the tree" items={FOOT} value={foot} icons={FOOT_ICON} onPick={(id) => void setStyle({ foot: id })} />
    </div>
  )
}
