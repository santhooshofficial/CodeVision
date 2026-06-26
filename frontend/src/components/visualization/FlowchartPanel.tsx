import React, { useEffect, useRef, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../store'
import { generateFlowchart } from '../../store/executionSlice'

export default function FlowchartPanel() {
  const dispatch = useDispatch<AppDispatch>()
  const { mermaidChart } = useSelector((s: RootState) => s.execution)
  const { code, language } = useSelector((s: RootState) => s.editor)
  const containerRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [rendered, setRendered] = useState(false)

  useEffect(() => {
    if (!mermaidChart || !containerRef.current) return
    setError('')
    setRendered(false)

    const renderChart = async () => {
      try {
        const mermaid = (await import('mermaid')).default
        mermaid.initialize({
          startOnLoad: false,
          theme: 'dark',
          themeVariables: {
            primaryColor: '#6366f1',
            primaryTextColor: '#e2e8f0',
            primaryBorderColor: '#4f46e5',
            lineColor: '#6b7280',
            sectionBkgColor: '#1e293b',
            altSectionBkgColor: '#0f172a',
            gridColor: '#374151',
            secondaryColor: '#1e293b',
            tertiaryColor: '#0f172a',
            background: '#0f0f17',
            mainBkg: '#1a1a2e',
            nodeBorder: '#6366f1',
            clusterBkg: '#1e293b',
            titleColor: '#e2e8f0',
            edgeLabelBackground: '#1e293b',
          },
          flowchart: { curve: 'basis', padding: 20 },
        })

        const id = 'mermaid-' + Date.now()
        const { svg } = await mermaid.render(id, mermaidChart)
        if (containerRef.current) {
          containerRef.current.innerHTML = svg
          setRendered(true)
        }
      } catch (e: any) {
        setError(e.message || 'Failed to render flowchart')
      }
    }

    renderChart()
  }, [mermaidChart])

  const handleGenerate = () => {
    dispatch(generateFlowchart({ code, language }))
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between">
        <div className="section-title">Flowchart</div>
        <button onClick={handleGenerate} className="btn-primary py-1.5 px-3 text-xs">
          🔀 Generate
        </button>
      </div>

      {!mermaidChart && (
        <div className="flex flex-col items-center justify-center flex-1 gap-4 text-gray-500">
          <div className="text-5xl opacity-30">🔀</div>
          <p className="text-sm">Click Generate to create a flowchart from your code</p>
          <button onClick={handleGenerate} className="btn-primary">Generate Flowchart</button>
        </div>
      )}

      {mermaidChart && (
        <>
          {error ? (
            <div className="bg-red-500 bg-opacity-10 border border-red-500 border-opacity-20 rounded-lg p-4 text-red-400 text-sm">
              <p className="font-semibold mb-1">Render Error</p>
              <pre className="text-xs overflow-auto">{error}</pre>
            </div>
          ) : null}

          <div
            ref={containerRef}
            className="flex-1 overflow-auto bg-surface-800 rounded-xl p-4 flex items-start justify-center"
            style={{ minHeight: 300 }}
          />

          {/* Raw Mermaid code */}
          <details className="mt-2">
            <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-300">
              View Mermaid source
            </summary>
            <pre className="mt-2 text-xs bg-surface-700 rounded-lg p-3 overflow-auto text-gray-400 font-mono">
              {mermaidChart}
            </pre>
          </details>
        </>
      )}
    </div>
  )
}
