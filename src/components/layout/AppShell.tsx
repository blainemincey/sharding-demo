import { Header } from './Header'
import { Console } from './Console'
import { ControlPanel } from '../controls/ControlPanel'
import { useUIStore } from '../../store/uiStore'

interface Props {
  canvas: React.ReactNode
  compareCanvas: React.ReactNode
  presenterCanvas: React.ReactNode
  metrics: React.ReactNode
}

export function AppShell({ canvas, compareCanvas, presenterCanvas, metrics }: Props) {
  const mode = useUIStore((s) => s.mode)
  const collapsed = mode === 'presenter' || mode === 'compare'

  const activeCanvas = mode === 'compare' ? compareCanvas : mode === 'presenter' ? presenterCanvas : canvas

  return (
    <div className="h-screen flex flex-col bg-slate text-off-white">
      <Header />
      <main
        className="flex-1 grid overflow-hidden"
        style={{
          gridTemplateColumns: collapsed ? '1fr' : '200px 1fr 240px',
          gridTemplateRows: '1fr 120px',
        }}
      >
        {!collapsed && (
          <div className="overflow-hidden min-w-0" style={{ gridColumn: 1, gridRow: 1 }}>
            <ControlPanel />
          </div>
        )}
        <div className="overflow-hidden min-w-0" style={{ gridColumn: collapsed ? 1 : 2, gridRow: 1 }}>
          {activeCanvas}
        </div>
        {!collapsed && (
          <aside className="h-full overflow-y-auto min-w-0 px-2 py-2 bg-slate border-l border-evergreen" style={{ gridColumn: 3, gridRow: 1 }}>
            {metrics}
          </aside>
        )}
        <div
          className="border-t border-evergreen"
          style={{ gridColumn: '1 / -1', gridRow: 2 }}
        >
          <Console />
        </div>
      </main>
    </div>
  )
}
