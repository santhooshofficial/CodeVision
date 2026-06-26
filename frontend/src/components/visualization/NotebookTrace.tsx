import React, { useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { RootState } from '../../store'

/* ─── helpers ─────────────────────────────────────────────────── */
function getType(val: string) {
  const s = val?.trim() ?? ''
  if (s.startsWith('[') && s.endsWith(']')) return 'list'
  if (s.startsWith("'") || s.startsWith('"')) return 'string'
  if (s === 'True' || s === 'False') return 'bool'
  if (!isNaN(Number(s)) && s !== '') return 'number'
  return 'other'
}

function parseListItems(val: string): string[] {
  try {
    const inner = val.slice(1, -1)
    const items: string[] = []
    let depth = 0, cur = '', inStr = false, strChar = ''
    for (const ch of inner) {
      if (!inStr && '([{'.includes(ch)) { depth++; cur += ch }
      else if (!inStr && ')]}'.includes(ch)) { depth--; cur += ch }
      else if (!inStr && (ch === '"' || ch === "'")) { inStr = true; strChar = ch; cur += ch }
      else if (inStr && ch === strChar) { inStr = false; cur += ch }
      else if (!inStr && ch === ',' && depth === 0) { items.push(cur.trim()); cur = '' }
      else cur += ch
    }
    if (cur.trim()) items.push(cur.trim())
    return items
  } catch { return [] }
}

/* ─── Notebook line component ──────────────────────────────────── */
function NotebookLine({ children, indent = 0, delay = 0 }: {
  children: React.ReactNode
  indent?: number
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, delay }}
      className="flex items-start gap-2 py-0.5"
      style={{ paddingLeft: indent * 20 }}
    >
      {children}
    </motion.div>
  )
}

/* ─── Boxed value (like the boxes in your notebook) ───────────── */
function Box({ value, color = '#6366f1', label, changed }: {
  value: string
  color?: string
  label?: string
  changed?: boolean
}) {
  return (
    <div className="inline-flex flex-col items-center gap-0.5">
      {label && (
        <span className="text-[9px] text-gray-500 font-mono">{label}</span>
      )}
      <motion.div
        key={value}
        initial={changed ? { scale: 1.3, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 400 }}
        className="inline-flex items-center justify-center font-mono font-bold text-sm px-2 py-0.5 rounded"
        style={{
          border: `2px solid ${color}`,
          color,
          background: `${color}12`,
          minWidth: 32,
          boxShadow: changed ? `0 0 10px ${color}60` : 'none',
        }}
      >
        {value}
      </motion.div>
    </div>
  )
}

/* ─── Array visualization (like your notebook list boxes) ─────── */
function ArrayViz({ items, highlight, label, color = '#6366f1' }: {
  items: string[]
  highlight?: number
  label?: string
  color?: string
}) {
  return (
    <div className="inline-flex flex-col gap-1">
      {label && (
        <span className="text-[10px] font-mono text-gray-500">{label} =</span>
      )}
      <div className="flex items-end gap-0.5">
        {items.map((item, i) => (
          <div key={i} className="flex flex-col items-center">
            <motion.div
              key={`${item}-${i}`}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.04, type: 'spring', stiffness: 300 }}
              className="w-8 h-8 flex items-center justify-center font-mono text-xs font-bold rounded"
              style={{
                border: `2px solid ${i === highlight ? '#f59e0b' : color + '60'}`,
                background: i === highlight ? 'rgba(245,158,11,0.2)' : `${color}0f`,
                color: i === highlight ? '#fbbf24' : color,
                boxShadow: i === highlight ? '0 0 10px rgba(245,158,11,0.4)' : 'none',
                transform: i === highlight ? 'scale(1.1)' : 'scale(1)',
              }}
            >
              {item.length > 4 ? item.slice(0, 4) : item}
            </motion.div>
            <span className="text-[9px] text-gray-700 mt-0.5">{i}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Result badge ─────────────────────────────────────────────── */
function ResultBadge({ value }: { value: string }) {
  const isTrue = value === 'True'
  const isFalse = value === 'False'
  const color = isTrue ? '#22c55e' : isFalse ? '#ef4444' : '#6366f1'
  return (
    <motion.span
      key={value}
      initial={{ scale: 1.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-mono font-black text-sm"
      style={{ background: color, color: '#fff' }}
    >
      {isTrue ? '✓' : isFalse ? '✗' : ''} {value}
    </motion.span>
  )
}

/* ─── Single step card (like one bracket group in your notes) ──── */
interface StepCard {
  stepIndex: number
  line: number
  event: string
  variables: Record<string, string>
  prevVariables: Record<string, string>
  condition: any
  codeText: string
  isActive: boolean
}

function TraceStepCard({ card, codeLines }: { card: StepCard; codeLines: string[] }) {
  const lineSrc = codeLines[card.line - 1]?.trim() ?? ''
  const vars    = card.variables
  const prev    = card.prevVariables
  const cond    = card.condition

  // Find what changed
  const changedVars = Object.entries(vars).filter(([k, v]) => prev[k] !== v)
  const newVars     = Object.entries(vars).filter(([k]) => !(k in prev))

  const isCondLine  = !!cond
  const isCallLine  = card.event === 'call'
  const isRetLine   = card.event === 'return'

  const borderColor = isCondLine
    ? cond?.result_bool === true  ? '#22c55e'
      : cond?.result_bool === false ? '#ef4444'
      : '#f59e0b'
    : isCallLine ? '#10b981'
    : isRetLine  ? '#f59e0b'
    : changedVars.length > 0 ? '#6366f1'
    : 'rgba(255,255,255,0.08)'

  const stepNum = card.stepIndex + 1

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="relative rounded-xl overflow-hidden mb-3"
      style={{
        border: `2px solid ${card.isActive ? borderColor : borderColor + '50'}`,
        background: card.isActive ? 'rgba(10,10,22,0.95)' : 'rgba(8,8,16,0.7)',
        boxShadow: card.isActive
          ? `0 0 20px ${borderColor}30, inset 0 1px 0 rgba(255,255,255,0.04)`
          : 'none',
      }}
    >
      {/* Step header bar */}
      <div
        className="flex items-center gap-2 px-3 py-1.5"
        style={{
          background: card.isActive ? `${borderColor}15` : `${borderColor}08`,
          borderBottom: `1px solid ${borderColor}30`,
        }}
      >
        {/* Step number */}
        <div
          className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0"
          style={{
            background: card.isActive ? borderColor : `${borderColor}30`,
            color: card.isActive ? '#fff' : borderColor,
          }}
        >
          {stepNum}
        </div>

        {/* Line indicator */}
        <span className="text-[10px] font-mono text-gray-600">line {card.line}</span>

        {/* Event badge */}
        <span
          className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded font-mono"
          style={{ background: `${borderColor}20`, color: borderColor }}
        >
          {card.event}
        </span>

        {/* Code snippet */}
        <span className="font-mono text-[11px] text-gray-400 truncate flex-1 ml-1">
          {lineSrc}
        </span>

        {card.isActive && (
          <motion.div
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ repeat: Infinity, duration: 1 }}
            className="text-[9px] font-black px-2 py-0.5 rounded-full flex-shrink-0"
            style={{ background: `${borderColor}25`, color: borderColor }}
          >
            ● NOW
          </motion.div>
        )}
      </div>

      {/* Step body */}
      <div className="px-3 py-2 space-y-2">

        {/* ── Condition display (notebook style) ── */}
        {isCondLine && cond && (
          <div className="space-y-1.5">
            {/* "while left ≤ right:" written out */}
            <NotebookLine delay={0}>
              <span className="text-[11px] font-mono text-gray-400 italic">
                {cond.type}
              </span>
              <span className="font-mono text-white text-xs font-semibold ml-1">
                {cond.expression}
              </span>
            </NotebookLine>

            {/* Substituted values line: "0 ≤ 4 → True" */}
            {cond.comparisons?.map((cmp: any, ci: number) => {
              const isT = cmp.result === true
              const isF = cmp.result === false
              const cc  = isT ? '#22c55e' : isF ? '#ef4444' : '#f59e0b'
              return (
                <NotebookLine key={ci} indent={1} delay={0.08}>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Box value={cmp.left_val  ?? '?'} color={cc} label={cmp.left_expr}  />
                    <span className="font-mono font-black text-base" style={{ color: cc }}>
                      {cmp.op}
                    </span>
                    <Box value={cmp.right_val ?? '?'} color={cc} label={cmp.right_expr} />
                    <span className="text-gray-600 font-mono">→</span>
                    <ResultBadge value={cmp.result_str ?? '?'} />
                  </div>
                </NotebookLine>
              )
            })}

            {/* Path taken */}
            {cond.result !== null && (
              <NotebookLine indent={1} delay={0.15}>
                <motion.div
                  animate={{ x: [0, 3, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="text-xs font-bold px-2 py-0.5 rounded-full"
                  style={{
                    background: cond.result_bool === true
                      ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                    color: cond.result_bool === true ? '#86efac' : '#fca5a5',
                    border: `1px solid ${cond.result_bool === true ? '#22c55e40' : '#ef444440'}`,
                  }}
                >
                  {cond.result_bool === true
                    ? '↓  Entering loop / if block'
                    : '↷  Skipping block'}
                </motion.div>
              </NotebookLine>
            )}
          </div>
        )}

        {/* ── Function call ── */}
        {isCallLine && (
          <NotebookLine delay={0}>
            <span className="text-[11px] font-mono text-green-400 italic">called →</span>
            <span className="font-mono font-bold text-green-300 text-sm ml-1">
              {Object.values(vars).length > 0
                ? `${lineSrc.split('(')[0]?.trim() ?? 'function'}(...)`
                : 'function call'}
            </span>
          </NotebookLine>
        )}

        {/* ── Return ── */}
        {isRetLine && (
          <NotebookLine delay={0}>
            <span className="text-[11px] font-mono text-yellow-400 italic">return ←</span>
            {changedVars.length > 0 && (
              <Box value={changedVars[0][1]} color="#f59e0b" />
            )}
          </NotebookLine>
        )}

        {/* ── Variable assignments — notebook style ── */}
        {(changedVars.length > 0 || newVars.length > 0) && !isCondLine && (
          <div className="space-y-1.5">
            {[...newVars, ...changedVars.filter(([k]) => !(k in Object.fromEntries(newVars)))]
              .map(([name, value], i) => {
                const type  = getType(value)
                const isList = type === 'list'
                const items  = isList ? parseListItems(value) : []
                const prevVal = prev[name]

                // Detect pointer highlight in array (if we have a variable like 'mid', 'left', 'right')
                const pointerVars = ['mid', 'left', 'right', 'low', 'high', 'pivot', 'i', 'j', 'k']
                const highlight   = pointerVars.includes(name) && !isNaN(Number(value))
                  ? Number(value)
                  : undefined

                // Find array variable in scope to show pointer on
                const arrayVar = Object.entries(vars).find(([k, v]) =>
                  getType(v) === 'list' && k !== name
                )
                const arrayItems = arrayVar ? parseListItems(arrayVar[1]) : []

                return (
                  <NotebookLine key={name} indent={0} delay={i * 0.06}>
                    <div className="flex flex-col gap-1.5">
                      {/* Assignment line: name = value */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-black text-sm" style={{
                          color: '#818cf8',
                        }}>
                          {name}
                        </span>
                        <span className="text-gray-500 font-mono">=</span>

                        {isList ? (
                          <ArrayViz items={items} color="#818cf8" />
                        ) : (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Show calculation if prev existed: e.g. mid = (0+4)//2 */}
                            {prevVal !== undefined && prevVal !== value && !isCondLine && (
                              <span className="text-[10px] font-mono text-gray-600 line-through">
                                {prevVal}
                              </span>
                            )}
                            <Box value={value} color="#818cf8" changed={prev[name] !== value} />
                          </div>
                        )}
                      </div>

                      {/* Show pointer on array — e.g. mid=2 pointing to a[2]=4 */}
                      {highlight !== undefined && arrayItems.length > 0 &&
                       highlight >= 0 && highlight < arrayItems.length && (
                        <div className="flex items-center gap-2 pl-2">
                          <span className="text-[10px] text-gray-600 font-mono">
                            {arrayVar?.[0]}[{name}] =
                          </span>
                          <Box
                            value={arrayItems[highlight]}
                            color="#f59e0b"
                            label={`[${highlight}]`}
                          />
                        </div>
                      )}
                    </div>
                  </NotebookLine>
                )
              })}
          </div>
        )}

        {/* ── Snapshot of all current variables ── */}
        {Object.keys(vars).length > 0 && (
          <div className="mt-2 pt-2 border-t border-white/5">
            <div className="text-[9px] uppercase tracking-widest text-gray-700 mb-1.5">
              Current values
            </div>
            <div className="flex flex-wrap gap-3">
              {Object.entries(vars).map(([name, value]) => {
                const type   = getType(value)
                const isList = type === 'list'
                const items  = isList ? parseListItems(value) : []
                const isPtr  = ['mid','left','right','low','high','pivot'].includes(name)

                return (
                  <div key={name} className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-indigo-400">{name}</span>
                    <span className="text-gray-700 text-xs">=</span>
                    {isList ? (
                      <ArrayViz
                        items={items}
                        color="#6366f1"
                        highlight={
                          isPtr ? undefined :
                          (() => {
                            // Find pointer var
                            const ptrName = Object.keys(vars).find(k =>
                              ['mid','i','j'].includes(k) && !isNaN(Number(vars[k]))
                            )
                            return ptrName ? Number(vars[ptrName]) : undefined
                          })()
                        }
                      />
                    ) : (
                      <span
                        className="font-mono font-bold text-sm"
                        style={{
                          color: type === 'number' ? '#fcd34d'
                            : type === 'string'    ? '#6ee7b7'
                            : type === 'bool' && value === 'True'  ? '#86efac'
                            : type === 'bool' && value === 'False' ? '#fca5a5'
                            : '#c7d2fe',
                        }}
                      >
                        {value.length > 30 ? value.slice(0, 30) + '…' : value}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}

/* ─── Main NotebookTrace component ─────────────────────────────── */
export default function NotebookTrace() {
  const { steps, currentStep } = useSelector((s: RootState) => s.execution)
  const { code }               = useSelector((s: RootState) => s.editor)
  const bottomRef              = useRef<HTMLDivElement>(null)
  const activeRef              = useRef<HTMLDivElement>(null)
  const containerRef           = useRef<HTMLDivElement>(null)

  const codeLines = code.split('\n')

  // Scroll so current (bottom of history) is visible, keeping previous cards above
  useEffect(() => {
    if (!activeRef.current || !containerRef.current) return
    const container = containerRef.current
    const el        = activeRef.current
    const elBottom  = el.offsetTop + el.offsetHeight
    const viewBottom = container.scrollTop + container.clientHeight
    if (elBottom > viewBottom) {
      container.scrollTop = el.offsetTop - 60  // show top of card with some room above
    }
  }, [currentStep])

  if (steps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-6 select-none p-8">
        <div className="text-center">
          <div className="text-5xl mb-4 opacity-20">📓</div>
          <p className="text-gray-400 font-semibold text-sm">Run your code</p>
          <p className="text-gray-600 text-xs mt-1">
            Each step will appear here as a trace — like your notebook
          </p>
        </div>
      </div>
    )
  }

  // Build step cards — ALL steps up to current (never disappear)
  const cards: StepCard[] = []
  for (let i = 0; i <= currentStep && i < steps.length; i++) {
    const s    = steps[i] as any
    const prev = i > 0 ? (steps[i - 1] as any) : s
    cards.push({
      stepIndex:    i,
      line:         s.line ?? 1,
      event:        s.event ?? 'line',
      variables:    s.variables ?? {},
      prevVariables: prev.variables ?? {},
      condition:    s.condition ?? null,
      codeText:     codeLines[s.line - 1]?.trim() ?? '',
      isActive:     i === currentStep,
    })
  }

  // Filter: skip pure line events with no changes (too noisy) — keep conditions + changes
  const significantCards = cards.filter(c =>
    c.isActive ||           // always show current
    c.condition !== null || // conditions always shown
    c.event === 'call' ||   // function calls shown
    c.event === 'return' || // returns shown
    Object.entries(c.variables).some(([k, v]) => c.prevVariables[k] !== v) // changes shown
  )

  return (
    <div className="h-full flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ scale: [1,1.5,1], opacity: [1,0.4,1] }}
            transition={{ repeat: Infinity, duration: 1.8 }}
            className="w-2 h-2 rounded-full bg-indigo-400"
          />
          <span className="text-xs font-black text-gray-400 uppercase tracking-widest">
            Notebook Trace
          </span>
          <span className="text-xs text-gray-600 font-mono bg-gray-800/60 px-2 py-0.5 rounded-full">
            step {currentStep + 1} / {steps.length}
          </span>
        </div>
        <span className="text-[10px] text-gray-700">
          {significantCards.length} events shown
        </span>
      </div>

      {/* Scrollable trace — ALL previous steps stay visible */}
      <div ref={containerRef} className="flex-1 overflow-y-auto pr-1">
        <AnimatePresence>
          {significantCards.map((card, i) => (
            <div
              key={card.stepIndex}
              ref={card.isActive ? activeRef : undefined}
            >
              <TraceStepCard
                card={card}
                codeLines={codeLines}
              />
            </div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} className="h-4" />
      </div>
    </div>
  )
}
