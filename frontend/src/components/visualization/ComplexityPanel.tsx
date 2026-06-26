import React from 'react'
import { useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import { RootState } from '../../store'

const COMPLEXITY_COLORS: Record<string, string> = {
  'O(1)':       'text-green-400 bg-green-500',
  'O(log n)':   'text-teal-400 bg-teal-500',
  'O(n)':       'text-blue-400 bg-blue-500',
  'O(n log n)': 'text-yellow-400 bg-yellow-500',
  'O(n²)':      'text-orange-400 bg-orange-500',
  'O(n³)':      'text-red-400 bg-red-500',
  'O(2ⁿ)':      'text-red-500 bg-red-600',
}

function ComplexityBadge({ value }: { value: string }) {
  const colorClass = COMPLEXITY_COLORS[value] ?? 'text-gray-400 bg-gray-500'
  const [text, bg] = colorClass.split(' ')
  return (
    <span className={`font-mono font-bold text-2xl ${text}`}>{value}</span>
  )
}

const COMPLEXITY_SCALE = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(n³)', 'O(2ⁿ)']

export default function ComplexityPanel() {
  const complexity = useSelector((s: RootState) => s.execution.complexity)

  if (!complexity) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-500">
        <div className="text-4xl opacity-30">⏱</div>
        <p className="text-sm">Run code to analyze complexity</p>
      </div>
    )
  }

  const timeIndex = COMPLEXITY_SCALE.indexOf(complexity.time_complexity)
  const spaceIndex = COMPLEXITY_SCALE.indexOf(complexity.space_complexity)

  return (
    <div className="space-y-6">
      <div className="section-title">Complexity Analysis</div>

      {/* Big cards */}
      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-5 text-center"
        >
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Time Complexity</p>
          <ComplexityBadge value={complexity.time_complexity} />
          <p className="text-xs text-gray-400 mt-3 leading-relaxed">{complexity.time_explanation}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-panel p-5 text-center"
        >
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Space Complexity</p>
          <ComplexityBadge value={complexity.space_complexity} />
          <p className="text-xs text-gray-400 mt-3 leading-relaxed">{complexity.space_explanation}</p>
        </motion.div>
      </div>

      {/* Visual scale */}
      <div>
        <p className="text-xs text-gray-500 mb-3">Complexity Scale</p>
        <div className="flex gap-1 flex-wrap">
          {COMPLEXITY_SCALE.map((c, i) => {
            const isTime = c === complexity.time_complexity
            const isSpace = c === complexity.space_complexity
            return (
              <div
                key={c}
                className={`
                  px-2 py-1 rounded text-xs font-mono transition-all
                  ${isTime ? 'ring-2 ring-blue-500 bg-blue-500 bg-opacity-20 text-blue-300 font-bold' : ''}
                  ${isSpace && !isTime ? 'ring-2 ring-green-500 bg-green-500 bg-opacity-20 text-green-300 font-bold' : ''}
                  ${!isTime && !isSpace ? 'bg-surface-700 text-gray-500' : ''}
                `}
              >
                {c}
                {isTime && <span className="ml-1 text-blue-400">T</span>}
                {isSpace && <span className="ml-1 text-green-400">S</span>}
              </div>
            )
          })}
        </div>
        <div className="flex justify-between text-xs text-gray-600 mt-1">
          <span>Better ←</span>
          <span>→ Worse</span>
        </div>
      </div>

      {/* Details */}
      <div className="glass-panel p-4 space-y-2 text-sm">
        {complexity.loop_depth !== undefined && (
          <div className="flex justify-between">
            <span className="text-gray-400">Loop depth</span>
            <span className="font-mono text-white">{complexity.loop_depth}</span>
          </div>
        )}
        {complexity.has_recursion !== undefined && (
          <div className="flex justify-between">
            <span className="text-gray-400">Has recursion</span>
            <span className={`font-mono ${complexity.has_recursion ? 'text-yellow-400' : 'text-green-400'}`}>
              {complexity.has_recursion ? 'Yes' : 'No'}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
