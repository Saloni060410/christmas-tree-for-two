export const SLOT_COUNT = 50
export const WISH_MAX = 280
export const LETTER_MAX = 2000
export const LETTER_KIND = 'letter'

/** `node` is the object's name inside public/models/ornaments.glb. Tintable kinds take a colour from
 *  the palette. The rest keep the colours of the model. */
export const KINDS = [
  { id: 'ball', label: 'Bauble', node: 'bauble', tint: true },
  { id: 'star', label: 'Star', node: 'star', tint: true },
  { id: 'heart', label: 'Heart', node: 'heart', tint: true },
  { id: 'bow', label: 'Bow', node: 'bow', tint: true },
  { id: 'snowflake', label: 'Snowflake', node: 'snowflake', tint: true },
  { id: 'mitten', label: 'Mitten', node: 'mitten', tint: true },
  { id: 'bell', label: 'Bell', node: 'bell', tint: false },
  { id: 'candy', label: 'Candy cane', node: 'candy', tint: false },
  { id: 'sock', label: 'Stocking', node: 'stocking', tint: false },
  { id: 'santa', label: 'Santa', node: 'santa', tint: false },
  { id: 'snowman', label: 'Snowman', node: 'snowman', tint: false },
  { id: 'gingerbread', label: 'Gingerbread', node: 'ginger', tint: false },
  { id: 'penguin', label: 'Penguin', node: 'penguin', tint: false },
  { id: 'reindeer', label: 'Reindeer', node: 'reindeer', tint: false },
  { id: 'nutcracker', label: 'Nutcracker', node: 'nutcracker', tint: false },
  { id: 'gift', label: 'Gift', node: 'gift', tint: false },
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

const BY_ID = new Map<string, (typeof KINDS)[number]>(KINDS.map((k) => [k.id, k]))

/** Model node and tint flag for a stored kind. Unknown kinds fall back to the bauble. */
export function kindModel(id: string): { node: string; tint: boolean } {
  if (id === LETTER_KIND) return { node: 'letter', tint: false }
  const k = BY_ID.get(id) ?? KINDS[0]
  return { node: k.node, tint: k.tint }
}

export function isTintable(id: string): boolean {
  return kindModel(id).tint
}

export function kindLabel(id: string): string {
  if (id === LETTER_KIND) return 'Letter'
  return BY_ID.get(id)?.label ?? 'Ornament'
}

/** Preview picture of an ornament, rendered from the model. Recolourable ones are white. */
export function thumbUrl(id: string): string {
  return `${import.meta.env.BASE_URL}ornaments/${id}.webp`
}
