import React from 'react'
import { useSelector } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { RootState } from '../../store'

export default function CallStackPanel() {
  const { steps, currentStep } = useSelector((s: RootState) => s.execution)
  const stack     = steps[currentStep]?.call_stack ?? []
  const prevStack = steps[Math.max(0, currentStep - 1)]?.call_stack ?? []

  if (steps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-7xl opacity-10">📚</div>
        <p className="text-gray-500 text-sm">Run your code to see the call stack</p>
      </div>
    )
  }

  // Reversed so top of stack = top of visual
  const reversed = [...stack].reverse()
  const prevLen  = prevStack.length

  return (
    <div className="h-full overflow-auto pb-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
          <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">Call Stack</span>
        </div>
        <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full font-mono">
          depth {stack.length}
        </span>
      </div>

      {/* Stack label */}
      <div className="flex items-center gap-2 mb-2 text-xs text-gray-600">
        <span>TOP (currently executing)</span>
        <div className="flex-1 border-t border-dashed border-gray-700" />
      </div>

      {stack.length === 0 ? (
        <p className="text-gray-600 text-sm italic">Call stack is empty</p>
      ) : (
        <div className="space-y-2 mb-4">
          <AnimatePresence>
            {reversed.map((frame, i) => {
              const isTop   = i === 0
              const isNew   = stack.length > prevLen && i === 0
              const COLORS  = [
                'border-purple-500 bg-purple-900/40',
                'border-blue-500 bg-blue-900/40',
                'border-cyan-500 bg-cyan-900/40',
                'border-teal-500 bg-teal-900/40',
                'border-green-500 bg-green-900/40',
              ]
              const colorClass = COLORS[i % COLORS.length]

              return (
                <motion.div
                  key={`${frame.function}-${i}`}
                  layout
                  initial={{ opacity: 0, x: -20, scaleX: 0.95 }}
                  animate={{ opacity: 1, x: 0, scaleX: 1 }}
                  exit={{ opacity: 0, x: 20, scaleX: 0.95 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30, delay: i * 0.03 }}
                  className={`relative rounded-xl border-2 px-4 py-3 ${colorClass} ${isTop ? 'ring-2 ring-white ring-opacity-20' : 'opacity-80'}`}
                  style={{ marginLeft: `${i * 8}px` }}
                >
                  {/* Frame number badge */}
                  <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-900 border border-gray-600 flex items-center justify-center text-xs font-bold text-gray-400">
                    {stack.length - i}
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-mono font-bold text-white text-base">
                        {frame.function}
                        <span className="text-gray-400">()</span>
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">line {frame.line}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {isTop && (
                        <span className="text-[10px] bg-white/10 text-white px-2 py-0.5 rounded-full font-bold">
                          ← executing
                        </span>
                      )}
                      {isNew && (
                        <motion.span
                          initial={{ scale: 1.3 }}
                          animate={{ scale: 1 }}
                          className="text-[10px] bg-green-500/30 text-green-300 px-2 py-0.5 rounded-full font-bold"
                        >
                          CALLED
                        </motion.span>
                      )}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Bottom label */}
      <div className="flex items-center gap-2 text-xs text-gray-600">
        <div className="flex-1 border-t border-dashed border-gray-700" />
        <span>BOTTOM (global scope)</span>
      </div>

      {/* Explanation */}
      <div className="mt-4 bg-gray-800/50 rounded-xl p-3 text-xs text-gray-500 leading-relaxed">
        <p>Each frame represents a function call. When a function calls another, a new frame is <span className="text-green-400">pushed</span> on top. When it returns, it is <span className="text-red-400">popped</span>.</p>
      </div>
    </div>
  )
}
