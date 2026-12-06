import { create } from 'zustand'

const SRC = '/audio/song.mp3'
const KEY = 'tree-music-muted'
const VOLUME = 0.35

interface MusicStore {
  muted: boolean
  missing: boolean
  start(): void
  toggle(): void
}

let audio: HTMLAudioElement | null = null
let fade: number | undefined

function fadeTo(target: number, then?: () => void) {
  window.clearInterval(fade)
  fade = window.setInterval(() => {
    if (!audio) return
    const next = audio.volume + Math.sign(target - audio.volume) * 0.03
    audio.volume = Math.min(1, Math.max(0, next))
    if (Math.abs(audio.volume - target) < 0.03) {
      audio.volume = target
      window.clearInterval(fade)
      then?.()
    }
  }, 60)
}

/** Browsers only allow sound after a tap, so start() is called from the intro button. */
export const useMusic = create<MusicStore>((set, get) => ({
  muted: localStorage.getItem(KEY) === '1',
  missing: false,

  start() {
    if (audio) return
    audio = new Audio()
    // The track is long. Do not fetch any of it until it is played, so it never competes with the models.
    audio.preload = 'none'
    audio.src = SRC
    audio.loop = true
    audio.volume = 0
    audio.addEventListener('error', () => set({ missing: true }))
    if (get().muted) return
    audio.play().then(() => fadeTo(VOLUME)).catch(() => set({ missing: true }))
  },

  toggle() {
    const muted = !get().muted
    localStorage.setItem(KEY, muted ? '1' : '0')
    set({ muted })
    if (!audio) return
    if (muted) fadeTo(0, () => audio?.pause())
    else audio.play().then(() => fadeTo(VOLUME)).catch(() => set({ missing: true }))
  },
}))
