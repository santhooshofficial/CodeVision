import React from 'react'
import { useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import { RootState } from '../../store'

export default function OutputPanel() {
  const { output, error, isRunning, steps, currentStep, complexity } =
    useSelector((s: RootState) => s.execution)

  if (isRunning) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-5">
        <div className="relative">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
            className="w-14 h-14 rounded-full border-4 border-indigo-500 border-t-transparent"
          />
          <div className="absolute inset-0 flex items-center justify-center text-xl">⚡</div>
        </div>
        <div className="text-center">
          <p className="text-white font-semibold">Executing code…</p>
          <p className="text-gray-500 text-sm mt-1">Tracing every line</p>
        </div>
      </div>
    )
  }

  if (!output && !error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 select-none">
        <div className="w-20 h-20 rounded-2xl bg-indigo-600/20 border-2 border-indigo-500/30 flex items-center justify-center text-4xl">
          ▶
        </div>
        <div className="text-center">
          <p className="text-white font-semibold">Ready to execute</p>
          <p className="text-gray-500 text-sm mt-1">Click <strong className="text-indigo-400">Run</strong> to visualize your code</p>
        </div>
        <div className="flex gap-3 mt-2 text-xs text-gray-600">
          {['Step-by-step', 'Variables', 'Call Stack', 'Memory'].map((f) => (
            <span key={f} className="bg-gray-800 px-2 py-1 rounded-full">{f}</span>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto pb-4 space-y-4">
      {/* Output */}
      {output && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2.5 h-2.5 bg-green-400 rounded-full" />
            <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">Output</span>
            {steps.length > 0 && (
              <span className="ml-auto text-xs text-gray-600 font-mono">{steps.length} steps traced</span>
            )}
          </div>
          <div className="bg-gray-950 border border-green-500/20 rounded-xl p-4 font-mono text-sm text-green-300 leading-relaxed whitespace-pre-wrap overflow-auto max-h-64">
            {output}
          </div>
        </motion.div>
      )}

      {/* Error */}
      {error && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2.5 h-2.5 bg-red-400 rounded-full animate-pulse" />
            <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">Error</span>
          </div>
          <div className="bg-red-950/50 border border-red-500/30 rounded-xl p-4 font-mono text-sm text-red-300 whitespace-pre-wrap overflow-auto max-h-48">
            {error}
          </div>
        </motion.div>
      )}

      {/* Quick complexity summary */}
      {complexity && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 gap-3"
        >
          <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-3 text-center">
            <div className="text-xs text-gray-500 mb-1">Time Complexity</div>
            <div className="font-mono font-bold text-xl text-blue-400">{complexity.time_complexity}</div>
          </div>
          <div className="bg-green-900/20 border border-green-500/30 rounded-xl p-3 text-center">
            <div className="text-xs text-gray-500 mb-1">Space Complexity</div>
            <div className="font-mono font-bold text-xl text-green-400">{complexity.space_complexity}</div>
          </div>
        </motion.div>
      )}

      {/* Execution stats */}
      {steps.length > 0 && (
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          {[
            { label: 'Lines traced', value: steps.length },
            { label: 'Current step', value: currentStep >= 0 ? currentStep + 1 : '—' },
            { label: 'Variables seen', value: new Set(steps.flatMap((s: any) => Object.keys(s.variables ?? {}))).size },
          ].map((stat) => (
            <div key={stat.label} className="bg-gray-800/50 rounded-xl p-2">
              <div className="font-mono font-bold text-white text-lg">{stat.value}</div>
              <div className="text-gray-600 mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
