import { Header } from './Header'
import { Console } from './Console'
import { ControlPanel } from '../controls/ControlPanel'
import { useUIStore } from '../../store/uiStore'

interface Props {
  canvas: React.ReactNode
  metrics: React.ReactNode
}

export function AppShell({ canvas, metrics }: Props) {
  const mode = useUIStore((s) => s.mode)
  const isPresenter = mode === 'presenter'

  return (
    <div className="h-screen flex flex-col bg-slate text-off-white">
      <Header />
      <main
        className="flex-1 grid overflow-hidden"
        style={{
          gridTemplateColumns: isPresenter ? '1fr' : '240px 1fr 280px',
          gridTemplateRows: '1fr 120px',
        }}
      >
        {!isPresenter && <ControlPanel />}
        <div className="overflow-hidden" style={{ gridRow: '1 / 2' }}>
          {canvas}
        </div>
        {!isPresenter && (
          <aside className="h-full overflow-y-auto px-3 py-3 bg-slate border-l border-evergreen">
            {metrics}
          </aside>
        )}
        <div
          className="border-t border-evergreen"
          style={{ gridColumn: isPresenter ? '1 / -1' : '1 / -1' }}
        >
          <Console />
        </div>
      </main>
    </div>
  )
}
