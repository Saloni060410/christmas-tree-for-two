const url = (name: string) => `${import.meta.env.BASE_URL}models/${name}.glb`

export const MODEL_URL = {
  tree: url('tree'),
  ornaments: url('ornaments'),
  room: url('room'),
} as const
