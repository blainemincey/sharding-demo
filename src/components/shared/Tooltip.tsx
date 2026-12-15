import { useState, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  content: React.ReactNode
  children: React.ReactElement
}

export function Tooltip({ content, children }: Props) {
  const [visible, setVisible] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>()

  const handleEnter = useCallback((e: React.MouseEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setPos({ x: rect.left + rect.width / 2, y: rect.top - 8 })
    timeoutRef.current = setTimeout(() => setVisible(true), 300)
  }, [])

  const handleLeave = useCallback(() => {
    clearTimeout(timeoutRef.current)
    setVisible(false)
  }, [])

  return (
    <>
      <div onMouseEnter={handleEnter} onMouseLeave={handleLeave} className="inline-block">
        {children}
      </div>
      {visible &&
        createPortal(
          <div
            className="fixed z-50 px-3 py-2 rounded bg-slate border border-spring-green/40 text-off-white font-mono text-xs max-w-xs pointer-events-none"
            style={{
              left: pos.x,
              top: pos.y,
              transform: 'translate(-50%, -100%)',
            }}
          >
            {content}
          </div>,
          document.body
        )}
    </>
  )
}
