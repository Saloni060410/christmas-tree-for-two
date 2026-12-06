const url = (name: string) => `${import.meta.env.BASE_URL}models/${name}.glb`

export const MODEL_URL = {
  tree: url('tree'),
  ornaments: url('ornaments'),
  room: url('room'),
  gifts: url('foot-gifts'),
  train: url('foot-train'),
  cottage: url('foot-cottage'),
  snowman: url('foot-snowman'),
} as const
