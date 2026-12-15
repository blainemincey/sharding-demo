interface Props {
  data: unknown
}

function renderValue(value: unknown, indent: number): JSX.Element[] {
  const pad = '  '.repeat(indent)
  const elements: JSX.Element[] = []

  if (value === null || value === undefined) {
    elements.push(<span key="null" className="text-off-white/40">null</span>)
  } else if (typeof value === 'number') {
    elements.push(<span key="num" className="text-chartreuse">{value}</span>)
  } else if (typeof value === 'string') {
    elements.push(<span key="str" className="text-off-white">"{value}"</span>)
  } else if (typeof value === 'boolean') {
    elements.push(<span key="bool" className="text-purple">{value.toString()}</span>)
  } else if (Array.isArray(value)) {
    if (value.length === 0) {
      elements.push(<span key="empty">[]</span>)
    } else {
      elements.push(<span key="open">[</span>)
      value.forEach((item, i) => {
        elements.push(
          <div key={`item-${i}`} className="ml-4">
            {renderValue(item, indent + 1)}
            {i < value.length - 1 ? ',' : ''}
          </div>
        )
      })
      elements.push(<span key="close">{pad}]</span>)
    }
  } else if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) {
      elements.push(<span key="empty">{'{}'}</span>)
    } else {
      elements.push(<span key="open">{'{'}</span>)
      entries.forEach(([k, v], i) => {
        elements.push(
          <div key={k} className="ml-4">
            <span className="text-spring-green">{k}</span>: {renderValue(v, indent + 1)}
            {i < entries.length - 1 ? ',' : ''}
          </div>
        )
      })
      elements.push(<span key="close">{pad}{'}'}</span>)
    }
  }

  return elements
}

export function JsonPanel({ data }: Props) {
  return (
    <pre className="text-[10px] font-mono leading-4 overflow-x-auto text-off-white/70">
      {renderValue(data, 0)}
    </pre>
  )
}
