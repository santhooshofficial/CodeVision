import React from 'react'
import { useSelector } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { RootState } from '../../store'

export default function MemoryPanel() {
  const { steps, currentStep } = useSelector((s: RootState) => s.execution)
  const memoryMap = steps[currentStep]?.memory_map ?? []
  const prevMap: Record<string, string> = {}
  ;(steps[Math.max(0, currentStep - 1)]?.memory_map ?? []).forEach((m: any) => {
    prevMap[m.variable] = m.value
  })

  if (steps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-7xl opacity-10">🧠</div>
        <p className="text-gray-500 text-sm">Run your code to visualize memory</p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto pb-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-pink-400 rounded-full animate-pulse" />
          <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">Memory Map</span>
        </div>
        <span className="text-xs text-gray-600 bg-gray-800 px-2 py-0.5 rounded-full font-mono">
          {memoryMap.length} slots
        </span>
      </div>

      {memoryMap.length === 0 ? (
        <p className="text-gray-600 text-sm italic">No allocations yet</p>
      ) : (
        <>
          {/* Visual memory grid */}
          <div className="grid grid-cols-2 gap-2 mb-6">
            <AnimatePresence>
              {memoryMap.map((mem: any, i: number) => {
                const changed = prevMap[mem.variable] !== mem.value
                const isNew   = !(mem.variable in prevMap)
                return (
                  <motion.div
                    key={mem.address}
                    layout
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24, delay: i * 0.04 }}
                    className={`relative rounded-xl border-2 p-3 overflow-hidden
                      ${isNew    ? 'border-green-500 bg-green-900/30' :
                        changed  ? 'border-yellow-500 bg-yellow-900/30' :
                                   'border-gray-600 bg-gray-800/40'}`}
                  >
                    {changed && (
                      <motion.div
                        initial={{ opacity: 0.5 }}
                        animate={{ opacity: 0 }}
                        transition={{ duration: 0.7 }}
                        className="absolute inset-0 bg-yellow-400 pointer-events-none"
                      />
                    )}
                    {/* Address */}
                    <div className="text-[10px] font-mono text-gray-600 mb-1">{mem.address}</div>
                    {/* Variable name */}
                    <div className="font-mono font-bold text-white text-sm">{mem.variable}</div>
                    {/* Value */}
                    <div className={`font-mono text-base font-bold mt-1 truncate
                      ${isNew ? 'text-green-300' : changed ? 'text-yellow-300' : 'text-blue-300'}`}>
                      {mem.value?.length > 20 ? mem.value.slice(0, 20) + '…' : mem.value}
                    </div>
                    {/* Status badge */}
                    {isNew && (
                      <div className="absolute top-2 right-2 text-[9px] bg-green-500/30 text-green-400 px-1.5 rounded font-bold">ALLOC</div>
                    )}
                    {!isNew && changed && (
                      <div className="absolute top-2 right-2 text-[9px] bg-yellow-500/30 text-yellow-400 px-1.5 rounded font-bold">WRITE</div>
                    )}
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>

          {/* Table view */}
          <div className="text-xs text-gray-500 uppercase tracking-widest mb-2 font-bold">Table View</div>
          <div className="rounded-xl overflow-hidden border border-gray-700">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-800 text-gray-400">
                  <th className="text-left px-3 py-2">Address</th>
                  <th className="text-left px-3 py-2">Variable</th>
                  <th className="text-left px-3 py-2">Value</th>
                  <th className="text-left px-3 py-2">Op</th>
                </tr>
              </thead>
              <tbody>
                {memoryMap.map((mem: any) => {
                  const changed = prevMap[mem.variable] !== mem.value
                  const isNew   = !(mem.variable in prevMap)
                  return (
                    <tr key={mem.address} className="border-t border-gray-700/50 hover:bg-gray-800/50">
                      <td className="px-3 py-2 font-mono text-yellow-600">{mem.address}</td>
                      <td className="px-3 py-2 font-mono text-purple-400 font-bold">{mem.variable}</td>
                      <td className="px-3 py-2 font-mono text-blue-300 max-w-[80px] truncate">{mem.value}</td>
                      <td className="px-3 py-2">
                        {isNew    && <span className="bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded text-[10px] font-bold">ALLOC</span>}
                        {!isNew && changed && <span className="bg-yellow-500/20 text-yellow-400 px-1.5 py-0.5 rounded text-[10px] font-bold">WRITE</span>}
                        {!isNew && !changed && <span className="text-gray-700">—</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
