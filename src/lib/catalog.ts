export const SLOT_COUNT = 50
export const WISH_MAX = 280
export const LETTER_MAX = 2000
export const LETTER_KIND = 'letter'

export const KINDS = [
  { id: 'ball', label: 'Bauble' },
  { id: 'star', label: 'Star' },
  { id: 'bell', label: 'Bell' },
  { id: 'candy', label: 'Candy cane' },
  { id: 'heart', label: 'Heart' },
  { id: 'gingerbread', label: 'Gingerbread' },
  { id: 'snowflake', label: 'Snowflake' },
  { id: 'sock', label: 'Stocking' },
] as const

export const PALETTE = [
  '#c1272d',
  '#e9b44c',
  '#2f8f5b',
  '#3b6ea8',
  '#e58aa0',
  '#f4ecdc',
  '#c9772b',
] as const

export const DEFAULT_COLOR = PALETTE[0]

export function kindLabel(id: string): string {
  if (id === LETTER_KIND) return 'Letter'
  return KINDS.find((k) => k.id === id)?.label ?? 'Ornament'
}
