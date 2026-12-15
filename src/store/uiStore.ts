import { create } from 'zustand'

export type AppMode = 'sandbox' | 'scenario' | 'compare' | 'presenter'
export type Theme = 'dark' | 'light'

interface UIState {
  mode: AppMode
  theme: Theme
  playbackSpeed: number
  isPlaying: boolean
  toggleTheme: () => void
  setMode: (mode: AppMode) => void
  setSpeed: (speed: number) => void
  togglePlay: () => void
}

export const useUIStore = create<UIState>((set) => ({
  mode: 'sandbox',
  theme: 'dark',
  playbackSpeed: 1,
  isPlaying: false,
  toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
  setMode: (mode) => set({ mode }),
  setSpeed: (speed) => set({ playbackSpeed: speed }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
}))
