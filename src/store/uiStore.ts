import { create } from 'zustand'

export type AppMode = 'sandbox' | 'scenario' | 'compare' | 'presenter'
export type Theme = 'dark' | 'light'

interface UIState {
  mode: AppMode
  theme: Theme
  playbackSpeed: number
  isPlaying: boolean
  activeScenarioId: string | null
  scenarioStep: number
  toggleTheme: () => void
  setMode: (mode: AppMode) => void
  setSpeed: (speed: number) => void
  togglePlay: () => void
  setPlaying: (playing: boolean) => void
  setScenario: (id: string | null) => void
  setScenarioStep: (step: number) => void
}

export const useUIStore = create<UIState>((set) => ({
  mode: 'scenario',
  theme: 'dark',
  playbackSpeed: 1,
  isPlaying: false,
  activeScenarioId: null,
  scenarioStep: 0,
  toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
  setMode: (mode) => set({ mode }),
  setSpeed: (speed) => set({ playbackSpeed: speed }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setPlaying: (playing) => set({ isPlaying: playing }),
  setScenario: (id) => set({ activeScenarioId: id, scenarioStep: 0 }),
  setScenarioStep: (step) => set({ scenarioStep: step }),
}))
