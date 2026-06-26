import React, { useRef, useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { RootState, AppDispatch } from '../../store'
import { setCurrentStep } from '../../store/executionSlice'

/* ─── helpers ─────────────────────────────────────────────────── */
function getType(val: string) {
  const s = val?.trim() ?? ''
  if (s.startsWith('[') && s.endsWith(']')) return 'list'
  if (s.startsWith("'") || s.startsWith('"')) return 'string'
  if (s === 'True' || s === 'False') return 'bool'
  if (!isNaN(Number(s)) && s !== '') return 'number'
  return 'other'
}

/* ─── Build a human explanation sentence ───────────────────────── */
function buildExplanation(step: any, prevStep: any): string {
  const event = step.event
  const cond  = step.condition
  const vars  = step.variables ?? {}
  const prevVars = prevStep?.variables ?? {}

  // Condition lines get the richest explanation
  if (cond) {
    const cmp = cond.comparisons?.[0]
    if (cmp) {
      const verb = cond.result_bool === true ? 'is True' : cond.result_bool === false ? 'is False' : ''
      const action = cond.type === 'while'
        ? (cond.result_bool ? ', continue loop' : ', exit loop')
        : cond.type === 'for'
        ? ''
        : (cond.result_bool ? ', enter block' : ', skip block')
      return `${cmp.left_val} ${cmp.op} ${cmp.right_val} ${verb}${action}`
    }
    return cond.evaluated || cond.expression
  }

  // Function call
  if (event === 'call') {
    const argStr = Object.entries(vars).slice(0, 3).map(([k,v]) => `${k}=${v}`).join(', ')
    return `Function called${argStr ? ` with ${argStr}` : ''}`
  }

  // Return
  if (event === 'return') {
    const changed = Object.entries(vars).find(([k,v]) => prevVars[k] !== v)
    return changed ? `Returns ${changed[1]}` : 'Function returns'
  }

  // Regular assignment — find what changed
  const changedEntries = Object.entries(vars).filter(([k,v]) => prevVars[k] !== v)
  if (changedEntries.length > 0) {
    const [name, value] = changedEntries[0]
    const isNew = !(name in prevVars)
    return isNew ? `${name} initialized to ${value}` : `${name} updated to ${value}`
  }

  return 'Executes line'
}

/* ─── Mini value chip ──────────────────────────────────────────── */
function ValueChip({ value, color }: { value: string; color: string }) {
  const type = getType(value)
  return (
    <span
      className="inline-flex items-center px-1.5 py-0.5 rounded font-mono text-[11px] font-bold"
      style={{ background: `${color}18`, color }}
    >
      {value.length > 18 ? value.slice(0, 18) + '…' : value}
    </span>
  )
}

/* ─── Result pill ──────────────────────────────────────────────── */
function ResultPill({ resultBool }: { resultBool: boolean | null | undefined }) {
  if (resultBool === undefined || resultBool === null) {
    return <span className="text-gray-700 text-xs">—</span>
  }
  return (
    <motion.div
      initial={{ scale: 1.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-black text-[11px]"
      style={{
        background: resultBool ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)',
        color: resultBool ? '#4ade80' : '#f87171',
        border: `1px solid ${resultBool ? '#22c55e40' : '#ef444440'}`,
      }}
    >
      {resultBool ? '✓ True' : '✗ False'}
    </motion.div>
  )
}

/* ─── Single table row ─────────────────────────────────────────── */
interface RowData {
  stepNum: number
  line: number
  event: string
  codeText: string
  condText: string
  resultBool: boolean | null
  explanation: string
  isActive: boolean
  highlightColor: string
}

function StepRow({ row, onClick }: { row: RowData; onClick: () => void }) {
  const EVENT_DOT: Record<string,string> = {
    line: '#6366f1', call: '#10b981', return: '#f59e0b', exception: '#ef4444'
  }
  const dot = EVENT_DOT[row.event] ?? '#6366f1'

  return (
    <motion.tr
      layout
      onClick={onClick}
      initial={{ opacity: 0, y: 6 }}
      animate={{
        opacity: 1, y: 0,
        backgroundColor: row.isActive ? `${row.highlightColor}14` : 'transparent',
      }}
      transition={{ duration: 0.2 }}
      className="cursor-pointer group"
      style={{
        borderLeft: `3px solid ${row.isActive ? row.highlightColor : 'transparent'}`,
      }}
    >
      {/* Step # */}
      <td className="px-2 py-2 align-top">
        <motion.div
          animate={row.isActive ? { scale: [1, 1.15, 1] } : { scale: 1 }}
          transition={{ duration: 0.4 }}
          className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0"
          style={{
            background: row.isActive ? row.highlightColor : `${dot}20`,
            color: row.isActive ? '#fff' : dot,
          }}
        >
          {row.stepNum}
        </motion.div>
      </td>

      {/* Line */}
      <td className="px-2 py-2 align-top">
        <span className="font-mono text-xs text-gray-500 group-hover:text-gray-300 transition-colors">
          {row.line}
        </span>
      </td>

      {/* Code */}
      <td className="px-2 py-2 align-top max-w-[180px]">
        <span className="font-mono text-[11px] text-gray-300 break-words">
          {row.codeText}
        </span>
        {row.event !== 'line' && (
          <span className="ml-1.5 text-[8px] font-black uppercase px-1 rounded"
            style={{ background: `${dot}20`, color: dot }}>
            {row.event}
          </span>
        )}
      </td>

      {/* Condition */}
      <td className="px-2 py-2 align-top max-w-[150px]">
        {row.condText ? (
          <span className="font-mono text-[11px]" style={{
            color: row.resultBool === true ? '#86efac' : row.resultBool === false ? '#fca5a5' : '#9ca3af'
          }}>
            {row.condText}
          </span>
        ) : (
          <span className="text-gray-800">—</span>
        )}
      </td>

      {/* Result */}
      <td className="px-2 py-2 align-top">
        <ResultPill resultBool={row.resultBool} />
      </td>

      {/* Explanation */}
      <td className="px-3 py-2 align-top">
        <span className="text-[11px] text-gray-400 leading-relaxed">
          {row.explanation}
        </span>
      </td>
    </motion.tr>
  )
}

/* ─── Main StepTable component ─────────────────────────────────── */
export default function StepTable() {
  const dispatch = useDispatch<AppDispatch>()
  const { steps, currentStep } = useSelector((s: RootState) => s.execution)
  const { code } = useSelector((s: RootState) => s.editor)
  const containerRef = useRef<HTMLDivElement>(null)
  const activeRowRef  = useRef<HTMLTableRowElement>(null)
  const [filter, setFilter] = useState<'all' | 'conditions' | 'changes'>('all')

  const codeLines = code.split('\n')

  // Scroll so active row stays visible, but never hides previous rows above
  useEffect(() => {
    if (!activeRowRef.current || !containerRef.current) return
    const container = containerRef.current
    const el = activeRowRef.current
    const elBottom = el.offsetTop + el.offsetHeight
    const viewBottom = container.scrollTop + container.clientHeight
    const elTop = el.offsetTop
    const viewTop = container.scrollTop

    if (elBottom > viewBottom) {
      container.scrollTop = elBottom - container.clientHeight + 40
    } else if (elTop < viewTop) {
      container.scrollTop = elTop - 40
    }
  }, [currentStep])

  if (steps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 select-none">
        <div className="text-6xl opacity-10">📊</div>
        <p className="text-gray-500 text-sm font-medium">Run your code to see the step-by-step table</p>
      </div>
    )
  }

  const PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#a78bfa', '#f43f5e', '#06b6d4']

  // Build rows for ALL steps up to current (history never disappears)
  const allRows: RowData[] = []
  for (let i = 0; i <= currentStep && i < steps.length; i++) {
    const s = steps[i] as any
    const prev = i > 0 ? steps[i - 1] as any : s
    const cond = s.condition

    let condText = ''
    if (cond?.comparisons?.[0]) {
      const c = cond.comparisons[0]
      condText = `${c.left_val} ${c.op} ${c.right_val}`
    } else if (cond) {
      condText = cond.evaluated || cond.expression
    }

    allRows.push({
      stepNum: i + 1,
      line: s.line ?? 1,
      event: s.event ?? 'line',
      codeText: codeLines[(s.line ?? 1) - 1]?.trim() ?? '',
      condText,
      resultBool: cond?.result_bool ?? null,
      explanation: buildExplanation(s, prev),
      isActive: i === currentStep,
      highlightColor: PALETTE[(s.call_stack?.length ?? 1) % PALETTE.length],
    })
  }

  // Apply filter
  const filteredRows = allRows.filter(r => {
    if (filter === 'all') return true
    if (filter === 'conditions') return r.condText !== ''
    if (filter === 'changes') return r.isActive || r.event !== 'line' || r.condText !== ''
    return true
  })

  return (
    <div className="h-full flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ scale: [1,1.5,1], opacity: [1,0.4,1] }}
            transition={{ repeat: Infinity, duration: 1.8 }}
            className="w-2 h-2 rounded-full bg-indigo-400"
          />
          <span className="text-xs font-black text-gray-400 uppercase tracking-widest">
            Step Table
          </span>
          <span className="text-xs text-gray-600 font-mono bg-gray-800/60 px-2 py-0.5 rounded-full">
            {currentStep + 1} / {steps.length}
          </span>
        </div>

        {/* Filter buttons */}
        <div className="flex gap-1 bg-gray-800/60 rounded-lg p-0.5">
          {(['all', 'conditions', 'changes'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-2 py-1 rounded-md text-[10px] font-bold capitalize transition-all
                ${filter === f ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:text-gray-300'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto rounded-xl"
        style={{ border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(5,5,12,0.6)' }}
      >
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 z-10">
            <tr style={{ background: 'rgba(15,15,25,0.97)', backdropFilter: 'blur(8px)' }}>
              {['#', 'Line', 'Code', 'Condition', 'Result', 'Explanation'].map((h) => (
                <th key={h}
                  className="px-2 py-2 text-left text-[10px] uppercase tracking-widest font-black text-gray-500"
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <AnimatePresence>
              {filteredRows.map((row) => (
                <StepRow
                  key={row.stepNum}
                  row={row}
                  onClick={() => dispatch(setCurrentStep(row.stepNum - 1))}
                />
              ))}
            </AnimatePresence>
            {/* Attach ref to the actual active row via a wrapper trick */}
          </tbody>
        </table>

        {/* Invisible anchor row tracker — re-render injects ref via key match */}
        <RowRefTracker rows={filteredRows} containerRef={containerRef} activeRowRef={activeRowRef} />
      </div>
    </div>
  )
}

/* ─── Helper component to attach ref to active <tr> after render ── */
function RowRefTracker({ rows, containerRef, activeRowRef }: {
  rows: RowData[]
  containerRef: React.RefObject<HTMLDivElement>
  activeRowRef: React.RefObject<HTMLTableRowElement>
}) {
  useEffect(() => {
    if (!containerRef.current) return
    const activeIdx = rows.findIndex(r => r.isActive)
    if (activeIdx === -1) return
    const trs = containerRef.current.querySelectorAll('tbody tr')
    const el = trs[activeIdx] as HTMLTableRowElement | undefined
    if (el) {
      (activeRowRef as any).current = el
      const elBottom = el.offsetTop + el.offsetHeight
      const viewBottom = containerRef.current.scrollTop + containerRef.current.clientHeight
      if (elBottom > viewBottom) {
        containerRef.current.scrollTop = elBottom - containerRef.current.clientHeight + 60
      }
    }
  }, [rows, containerRef, activeRowRef])
  return null
}
