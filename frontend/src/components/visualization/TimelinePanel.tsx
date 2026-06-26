import React from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { motion } from 'framer-motion'
import { RootState, AppDispatch } from '../../store'
import { setCurrentStep } from '../../store/executionSlice'

const EVENT_META: Record<string, { color: string; dot: string; label: string }> = {
  line:      { color: 'text-gray-300',   dot: 'bg-indigo-500',  label: 'exec' },
  call:      { color: 'text-green-300',  dot: 'bg-green-500',   label: 'call' },
  return:    { color: 'text-yellow-300', dot: 'bg-yellow-500',  label: 'ret'  },
  exception: { color: 'text-red-300',    dot: 'bg-red-500',     label: 'err'  },
}

export default function TimelinePanel() {
  const dispatch = useDispatch<AppDispatch>()
  const { steps, currentStep } = useSelector((s: RootState) => s.execution)

  if (steps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-7xl opacity-10">📅</div>
        <p className="text-gray-500 text-sm">Run code to see the full execution timeline</p>
      </div>
    )
  }

  const lines = [...new Set(steps.map((s: any) => s.line))].sort((a: number, b: number) => a - b)

  return (
    <div className="h-full overflow-auto pb-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
          <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">Timeline</span>
        </div>
        <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full font-mono">
          {steps.length} steps
        </span>
      </div>

      {/* Heat map of line executions */}
      <div className="mb-4">
        <div className="text-xs text-gray-600 mb-2 uppercase tracking-widest">Line Heat Map</div>
        <div className="flex flex-wrap gap-1">
          {lines.map((line: number) => {
            const count = steps.filter((s: any) => s.line === line).length
            const intensity = Math.min(count / 5, 1)
            return (
              <div
                key={line}
                title={`Line ${line}: executed ${count}x`}
                className="flex flex-col items-center"
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold cursor-pointer hover:scale-110 transition-transform"
                  style={{
                    background: `rgba(99, 102, 241, ${0.1 + intensity * 0.8})`,
                    border: `1px solid rgba(99, 102, 241, ${0.2 + intensity * 0.6})`,
                    color: intensity > 0.5 ? 'white' : '#6366f1',
                  }}
                  onClick={() => {
                    const idx = steps.findIndex((s: any) => s.line === line)
                    if (idx >= 0) dispatch(setCurrentStep(idx))
                  }}
                >
                  {line}
                </div>
                <div className="text-[8px] text-gray-700 mt-0.5">{count}x</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Step list */}
      <div className="text-xs text-gray-600 mb-2 uppercase tracking-widest">Step Log</div>
      <div className="relative overflow-auto max-h-80">
        <div className="absolute left-4 top-0 bottom-0 w-px bg-gray-700/50" />
        <div className="space-y-0.5 pl-10">
          {steps.map((step: any, i: number) => {
            const isCurrent = i === currentStep
            const isPast    = i < currentStep
            const meta      = EVENT_META[step.event] ?? EVENT_META.line
            const varCount  = Object.keys(step.variables ?? {}).length

            return (
              <motion.button
                key={i}
                initial={false}
                animate={{ opacity: isPast ? 0.45 : 1 }}
                onClick={() => dispatch(setCurrentStep(i))}
                className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all relative
                  ${isCurrent
                    ? 'bg-indigo-600/30 border border-indigo-500/50 text-white'
                    : 'hover:bg-gray-800/70 text-gray-400'
                  }`}
              >
                {/* Timeline dot */}
                <div className={`absolute -left-6 w-2.5 h-2.5 rounded-full border border-gray-900 z-10 ${isCurrent ? 'bg-white scale-125' : meta.dot}`} />

                <span className="font-mono text-gray-600 w-5 text-right flex-shrink-0">{i + 1}</span>

                <span className={`flex-shrink-0 text-[9px] px-1.5 py-0.5 rounded font-bold font-mono uppercase
                  ${step.event === 'call'   ? 'bg-green-500/20 text-green-400' :
                    step.event === 'return' ? 'bg-yellow-500/20 text-yellow-400' :
                    step.event === 'exception' ? 'bg-red-500/20 text-red-400' :
                    'bg-indigo-500/10 text-indigo-400'
                  }`}
                >
                  {meta.label}
                </span>

                <span className={`font-mono font-medium ${isCurrent ? 'text-white' : 'text-gray-300'}`}>
                  Line {step.line}
                </span>

                {varCount > 0 && (
                  <span className="ml-auto text-[10px] text-gray-600 font-mono truncate max-w-[100px]">
                    {Object.entries(step.variables).slice(0, 2).map(([k, v]) => `${k}=${v}`).join(', ')}
                  </span>
                )}

                {isCurrent && (
                  <span className="flex-shrink-0 ml-1 text-[9px] text-indigo-400 font-bold">◀ NOW</span>
                )}
              </motion.button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
