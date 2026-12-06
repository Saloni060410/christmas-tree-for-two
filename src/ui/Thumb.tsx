import type { CSSProperties } from 'react'
import { isTintable, thumbUrl } from '../lib/catalog'

/** Picture of an ornament. Recolourable ones are rendered white and multiplied with the chosen colour,
 *  so the shelf shows exactly the colour that will hang on the tree. */
export function Thumb({ kind, color }: { kind: string; color?: string | null }) {
  const url = thumbUrl(kind)
  const tinted = !!color && isTintable(kind)
  const style = tinted ? ({ '--tint': color, '--mask': `url(${url})` } as CSSProperties) : undefined
  return (
    <span className="thumb" style={style}>
      {tinted && <span className="thumb-tint" aria-hidden="true" />}
      <img className={tinted ? 'thumb-img thumb-multiply' : 'thumb-img'} src={url} alt="" width={96} height={96} loading="lazy" decoding="async" />
    </span>
  )
}
