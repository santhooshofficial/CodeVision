import React, { useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { RootState, AppDispatch } from '../../store'
import { setCurrentStep } from '../../store/executionSlice'

/* ─── helpers ──────────────────────────────────────────────────── */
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

function getType(val: string) {
  const s = val?.trim() ?? ''
  if (s.startsWith('[') && s.endsWith(']')) return 'list'
  if (s.startsWith('{') && s.endsWith('}')) return 'dict'
  if (s.startsWith("'") || s.startsWith('"')) return 'string'
  if (s === 'True' || s === 'False') return 'bool'
  if (!isNaN(Number(s)) && s !== '') return 'number'
  if (s.startsWith('(') && s.endsWith(')')) return 'tuple'
  return 'object'
}

const PALETTE = [
  { border:'#6366f1', glow:'rgba(99,102,241,0.25)',  bg:'rgba(99,102,241,0.08)',  dot:'#818cf8' },
  { border:'#10b981', glow:'rgba(16,185,129,0.25)',  bg:'rgba(16,185,129,0.08)',  dot:'#34d399' },
  { border:'#f59e0b', glow:'rgba(245,158,11,0.25)',  bg:'rgba(245,158,11,0.08)',  dot:'#fbbf24' },
  { border:'#a78bfa', glow:'rgba(167,139,250,0.25)', bg:'rgba(167,139,250,0.08)', dot:'#c4b5fd' },
  { border:'#f43f5e', glow:'rgba(244,63,94,0.25)',   bg:'rgba(244,63,94,0.08)',   dot:'#fb7185' },
]

const EC: Record<string,string> = {
  line:'#6366f1', call:'#10b981', return:'#f59e0b', exception:'#ef4444'
}

/* ─── Flow particle ────────────────────────────────────────────── */
function FlowParticle({ color, delay }: { color:string; delay:number }) {
  return (
    <motion.div
      initial={{ x:0, opacity:0, scale:0 }}
      animate={{ x:72, opacity:[0,1,1,0], scale:[0,1,1,0] }}
      transition={{ duration:1.1, delay, repeat:Infinity, repeatDelay:0.3, ease:'easeInOut' }}
      className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full pointer-events-none"
      style={{ background:color, boxShadow:`0 0 8px ${color}` }}
    />
  )
}

/* ─── Arrow connector ──────────────────────────────────────────── */
function AnimatedArrow({ color, active }: { color:string; active:boolean }) {
  return (
    <div className="flex items-center justify-center flex-shrink-0 relative"
      style={{ width:80, minHeight:80 }}>
      <motion.div
        animate={active ? { opacity:[0.4,0.9,0.4] } : { opacity:0.2 }}
        transition={{ repeat:Infinity, duration:2 }}
        className="w-full h-px absolute top-1/2 -translate-y-1/2"
        style={{ background:`linear-gradient(90deg,${color}30,${color}90,${color}30)` }}
      />
      <div className="absolute right-1 top-1/2 -translate-y-1/2"
        style={{
          width:0, height:0,
          borderLeft:`9px solid ${active ? color : color+'55'}`,
          borderTop:'5px solid transparent',
          borderBottom:'5px solid transparent',
          filter: active ? `drop-shadow(0 0 4px ${color})` : 'none',
        }}
      />
      {active && (
        <div className="absolute inset-0 overflow-hidden">
          <FlowParticle color={color} delay={0} />
          <FlowParticle color={color} delay={0.37} />
          <FlowParticle color={color} delay={0.74} />
        </div>
      )}
    </div>
  )
}

/* ─── List cell ─────────────────────────────────────────────────── */
function ListCell({ value, prevValue, frameColor }: {
  value:string; prevValue?:string; frameColor:string
}) {
  const items     = parseListItems(value)
  const prevItems = prevValue ? parseListItems(prevValue) : []
  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {items.map((item, i) => {
        const isNew     = prevItems[i] === undefined
        const wasChanged = prevItems[i] !== undefined && prevItems[i] !== item
        return (
          <div key={i} className="flex flex-col items-center">
            <motion.div
              initial={isNew||wasChanged ? { scale:0.4, opacity:0 } : false}
              animate={{ scale:1, opacity:1 }}
              transition={{ type:'spring', stiffness:420, delay:i*0.025 }}
              className="relative min-w-[30px] h-7 flex items-center justify-center
                         rounded font-mono text-xs font-bold px-1 overflow-hidden"
              style={{
                background: isNew ? 'rgba(34,197,94,0.18)' : wasChanged ? 'rgba(251,191,36,0.18)' : `${frameColor}12`,
                border:`1.5px solid ${isNew?'#22c55e60':wasChanged?'#fbbf2460':frameColor+'40'}`,
                color: isNew?'#86efac':wasChanged?'#fde68a':'#c7d2fe',
              }}
            >
              {item.length>6 ? item.slice(0,6) : item}
              {(isNew||wasChanged) && (
                <motion.div initial={{ scale:0.5, opacity:0.7 }} animate={{ scale:3, opacity:0 }}
                  transition={{ duration:0.55 }} className="absolute inset-0 rounded"
                  style={{ background:isNew?'#22c55e':'#fbbf24' }}
                />
              )}
            </motion.div>
            <span className="text-[8px] text-gray-700 mt-0.5">{i}</span>
            {isNew     && <span className="text-[7px] text-green-500 font-bold">+</span>}
            {wasChanged && <span className="text-[7px] text-yellow-500 font-bold">~</span>}
          </div>
        )
      })}
      <div className="w-full text-[10px] mt-0.5" style={{ color:`${frameColor}80` }}>
        len={items.length}
        {prevValue && items.length !== prevItems.length && (
          <span className={`ml-2 font-bold ${items.length>prevItems.length?'text-green-400':'text-red-400'}`}>
            {items.length>prevItems.length ? `+${items.length-prevItems.length} added` : `-${prevItems.length-items.length} removed`}
          </span>
        )}
      </div>
    </div>
  )
}

/* ─── Variable row ──────────────────────────────────────────────── */
function VarRow({ name, value, prevValue, isNew, changed, frameColor }: {
  name:string; value:string; prevValue?:string
  isNew:boolean; changed:boolean; frameColor:string
}) {
  const type = getType(value)
  const vc =
    type==='number' ? '#fcd34d' : type==='string' ? '#6ee7b7' :
    type==='bool' ? (value==='True'?'#86efac':'#fca5a5') :
    type==='list' ? '#c7d2fe' : '#e2e8f0'

  return (
    <motion.div layout initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }}
      className="flex flex-col border-t px-3 py-2.5"
      style={{ borderColor:`${frameColor}20` }}>
      {/* Name row */}
      <div className="flex items-center gap-1.5 mb-1">
        <span className="font-mono font-black text-sm" style={{ color:frameColor }}>{name}</span>
        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded"
          style={{ background:`${frameColor}15`, color:`${frameColor}bb` }}>{type}</span>
        <AnimatePresence>
          {isNew && (
            <motion.span key="n" initial={{ scale:0 }} animate={{ scale:1 }} exit={{ scale:0 }}
              className="text-[9px] bg-green-500/25 text-green-300 px-1.5 rounded font-black">NEW</motion.span>
          )}
          {!isNew && changed && (
            <motion.span key="c" initial={{ scale:1.5, opacity:0 }} animate={{ scale:1, opacity:1 }}
              className="text-[9px] bg-yellow-500/25 text-yellow-300 px-1.5 rounded font-black">CHANGED</motion.span>
          )}
        </AnimatePresence>
      </div>
      {/* Value */}
      {type==='list' ? (
        <ListCell value={value} prevValue={prevValue} frameColor={frameColor} />
      ) : (
        <div className="relative min-h-[30px] flex items-center">
          <AnimatePresence>
            {changed && prevValue && prevValue!==value && (
              <motion.span key={`old-${prevValue}`}
                initial={{ opacity:0.7, x:0 }} animate={{ opacity:0, x:-14 }}
                exit={{ opacity:0 }} transition={{ duration:0.35 }}
                className="absolute font-mono text-sm pointer-events-none"
                style={{ color:'#ef4444', textDecoration:'line-through' }}>
                {prevValue.length>18?prevValue.slice(0,18)+'…':prevValue}
              </motion.span>
            )}
          </AnimatePresence>
          <motion.span key={value}
            initial={changed?{ y:-14, opacity:0, scale:0.75 }:false}
            animate={{ y:0, opacity:1, scale:1 }}
            transition={{ type:'spring', stiffness:420, damping:18 }}
            className="font-mono font-bold relative"
            style={{
              fontSize: value.length>22?'0.78rem':value.length>10?'1rem':'1.3rem',
              color: vc,
            }}>
            {value.length>40?value.slice(0,40)+'…':value}
            {changed && (
              <motion.span initial={{ scale:0.6, opacity:0.8 }} animate={{ scale:2.8, opacity:0 }}
                transition={{ duration:0.65 }}
                className="absolute inset-0 rounded-full blur-lg pointer-events-none"
                style={{ background:vc }} />
            )}
          </motion.span>
        </div>
      )}
    </motion.div>
  )
}

/* ─── Scope frame card ──────────────────────────────────────────── */
interface FrameInfo {
  title:string; subtitle?:string
  vars:Record<string,string>; prevVars:Record<string,string>
  isActive:boolean; depth:number
}

function ScopeCard({ frame }: { frame:FrameInfo }) {
  const pal = PALETTE[frame.depth % PALETTE.length]
  const entries = Object.entries(frame.vars)
  return (
    <motion.div layout
      initial={{ opacity:0, scale:0.88, y:16 }}
      animate={{ opacity:1, scale:1, y:0 }}
      exit={{ opacity:0, scale:0.88 }}
      transition={{ type:'spring', stiffness:240, damping:22 }}
      style={{
        border:`2px solid ${frame.isActive?pal.border:pal.border+'40'}`,
        borderRadius:14,
        background:'rgba(8,8,18,0.94)',
        boxShadow:frame.isActive
          ? `0 0 32px ${pal.glow},0 0 10px ${pal.glow},inset 0 1px 0 rgba(255,255,255,0.04)`
          : '0 4px 14px rgba(0,0,0,0.4)',
        minWidth:220, maxWidth:350,
        flexShrink:0, position:'relative', overflow:'hidden',
      }}>
      {/* Corner glow */}
      {frame.isActive && (
        <motion.div animate={{ opacity:[0.2,0.6,0.2] }} transition={{ repeat:Infinity, duration:2.2 }}
          className="absolute top-0 right-0 w-20 h-20 pointer-events-none"
          style={{ background:`radial-gradient(circle at top right,${pal.border}35,transparent 70%)`, borderRadius:'0 14px 0 0' }}
        />
      )}
      {/* Scan line */}
      {frame.isActive && (
        <motion.div animate={{ y:['0%','100%','0%'] }} transition={{ repeat:Infinity, duration:3, ease:'linear' }}
          className="absolute left-0 right-0 h-px pointer-events-none"
          style={{ background:`linear-gradient(90deg,transparent,${pal.border}60,transparent)` }}
        />
      )}
      {/* Title bar */}
      <div style={{ background:pal.bg, borderBottom:`1px solid ${pal.border}30`, borderRadius:'12px 12px 0 0' }}
        className="px-3 py-2.5 flex items-center gap-2">
        <motion.div
          animate={frame.isActive?{ scale:[1,1.6,1], opacity:[1,0.5,1] }:{ scale:1, opacity:0.35 }}
          transition={{ repeat:frame.isActive?Infinity:0, duration:1.4 }}
          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
          style={{ background:pal.dot, boxShadow:frame.isActive?`0 0 10px ${pal.dot}`:'none' }}
        />
        <div className="flex-1 min-w-0">
          <div className="text-xs font-black uppercase tracking-widest" style={{ color:pal.dot }}>
            {frame.title}
          </div>
          {frame.subtitle && (
            <div className="text-[10px] font-mono truncate mt-0.5" style={{ color:pal.border+'bb' }}>
              {frame.subtitle}
            </div>
          )}
        </div>
        {frame.isActive && (
          <motion.div animate={{ opacity:[1,0.3,1] }} transition={{ repeat:Infinity, duration:1.1 }}
            className="text-[9px] font-black px-2 py-0.5 rounded-full flex-shrink-0"
            style={{ background:`${pal.border}28`, color:pal.dot, border:`1px solid ${pal.border}50` }}>
            ● LIVE
          </motion.div>
        )}
      </div>
      <div className="px-3 pt-2 pb-0.5">
        <span className="text-[10px] uppercase tracking-widest font-bold text-gray-600">Variables</span>
      </div>
      {entries.length===0
        ? <div className="px-3 py-3 text-xs italic text-gray-700">— no variables —</div>
        : entries.map(([name,value]) => (
          <VarRow key={name} name={name} value={String(value)}
            prevValue={frame.prevVars[name]!==undefined?String(frame.prevVars[name]):undefined}
            isNew={!(name in frame.prevVars)}
            changed={frame.prevVars[name]!==undefined && frame.prevVars[name]!==value}
            frameColor={pal.border}
          />
        ))
      }
      <div className="h-3" />
    </motion.div>
  )
}

/* ─── Step history list ─────────────────────────────────────────── */
function StepHistoryList({ steps, currentStep, onJump }: {
  steps:any[]; currentStep:number; onJump:(i:number)=>void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const activeRef    = useRef<HTMLDivElement>(null)

  // Scroll so current step is visible with ~2 rows of history above it
  useEffect(() => {
    if (activeRef.current && containerRef.current) {
      const container  = containerRef.current
      const el         = activeRef.current
      const rowH       = el.offsetHeight          // height of one row
      const contextPx  = rowH * 2                 // keep 2 rows above visible
      const targetTop  = el.offsetTop - contextPx // ideal scroll position

      const viewTop    = container.scrollTop
      const viewBottom = viewTop + container.clientHeight
      const elBottom   = el.offsetTop + rowH

      // Only scroll DOWN when current step goes below viewport
      if (elBottom > viewBottom) {
        container.scrollTop = targetTop
      }
      // Never scroll UP automatically — user can scroll up freely to see history
    }
  }, [currentStep])

  return (
    <div className="flex flex-col h-full">
      <div className="text-[10px] uppercase tracking-widest font-bold text-gray-600 mb-1.5 px-2 flex-shrink-0">
        Step History
        <span className="ml-2 text-gray-700 normal-case font-normal">
          ({steps.length} total)
        </span>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto rounded-xl"
        style={{
          background:'rgba(5,5,12,0.85)',
          border:'1px solid rgba(255,255,255,0.06)',
          scrollbarWidth:'thin',
          scrollbarColor:'#374151 transparent',
        }}
      >
        {/* ALL steps shown — none are removed */}
        {steps.map((s:any, i:number) => {
          const isCurrent = i === currentStep
          const isPast    = i < currentStep
          const ec = EC[s?.event] ?? '#6366f1'
          const vars = s?.variables ?? {}
          const varEntries = Object.entries(vars).slice(0,3)

          return (
            <div
              key={i}
              ref={isCurrent ? activeRef : undefined}
              onClick={() => onJump(i)}
              className="flex items-start gap-2 px-3 py-2 cursor-pointer transition-all border-b"
              style={{
                borderColor:'rgba(255,255,255,0.04)',
                background: isCurrent ? `${ec}12` : 'transparent',
                borderLeft: `2px solid ${isCurrent ? ec : 'transparent'}`,
                opacity: isPast ? 0.7 : 1,
              }}
            >
              {/* Line number */}
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[11px]
                              font-mono font-black flex-shrink-0 mt-0.5"
                style={{
                  background: isCurrent ? ec : `${ec}18`,
                  color: isCurrent ? '#fff' : ec,
                  border:`1.5px solid ${isCurrent?ec:ec+'40'}`,
                  boxShadow: isCurrent ? `0 0 10px ${ec}60` : 'none',
                }}>
                {s?.line}
              </div>

              <div className="flex-1 min-w-0">
                {/* Event + step number */}
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-[9px] font-black uppercase font-mono px-1.5 py-0.5 rounded"
                    style={{ background:`${ec}18`, color:ec }}>
                    {s?.event?.slice(0,3) ?? 'line'}
                  </span>
                  <span className="text-[9px] text-gray-700 font-mono">#{i+1}</span>
                </div>
                {/* Variable snapshot */}
                <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                  {varEntries.map(([k,v]) => (
                    <span key={k} className="font-mono text-[10px] flex items-center gap-0.5">
                      <span style={{ color: isCurrent ? ec : '#4b5563' }}>{k}</span>
                      <span className="text-gray-700">=</span>
                      <span style={{ color: isCurrent ? '#e2e8f0' : '#6b7280' }}>
                        {String(v).length>10 ? String(v).slice(0,10)+'…' : String(v)}
                      </span>
                    </span>
                  ))}
                  {Object.keys(vars).length > 3 && (
                    <span className="text-[9px] text-gray-700">
                      +{Object.keys(vars).length-3} more
                    </span>
                  )}
                </div>
              </div>

              {/* Current indicator */}
              {isCurrent && (
                <motion.div
                  animate={{ scale:[1,1.4,1], opacity:[1,0.5,1] }}
                  transition={{ repeat:Infinity, duration:1 }}
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-3"
                  style={{ background:ec, boxShadow:`0 0 6px ${ec}` }}
                />
              )}
            </div>
          )
        })}
        <div className="h-6" />
      </div>
    </div>
  )
}

/* ─── Condition banner ──────────────────────────────────────────── */
interface Cmp { left_expr:string; left_val:string; op:string; right_expr:string; right_val:string; result:boolean|null; result_str:string|null }
interface CondInfo { type:string; expression:string; evaluated:string; result:string|null; result_bool:boolean|null; involved_vars:string[]; comparisons:Cmp[] }

function ConditionBanner({ cond }: { cond:CondInfo }) {
  const isTrue=cond.result_bool===true, isFalse=cond.result_bool===false
  const rc=isTrue?'#22c55e':isFalse?'#ef4444':'#f59e0b'
  const OP:Record<string,string>={'==':'equals','!=':'not equal','<':'less','>':'greater','<=':'≤','>=':'≥','in':'inside','not in':'not in'}
  return (
    <motion.div key={cond.expression+cond.result}
      initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
      className="rounded-xl mb-3 overflow-hidden flex-shrink-0"
      style={{ border:`1.5px solid ${rc}40`, background:`${rc}07` }}>
      <div className="flex items-center justify-between px-4 py-2"
        style={{ background:`${rc}12`, borderBottom:`1px solid ${rc}25` }}>
        <span className="text-[11px] font-black uppercase tracking-widest" style={{ color:rc }}>
          {cond.type} condition
        </span>
        {cond.result!==null && (
          <motion.div key={cond.result} initial={{ scale:1.6, opacity:0 }} animate={{ scale:1, opacity:1 }}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg font-black text-sm"
            style={{ background:rc, color:'#fff' }}>
            {isTrue?'✓':'✗'} {cond.result}
          </motion.div>
        )}
      </div>
      <div className="p-3 space-y-2">
        {cond.comparisons?.map((cmp,i) => {
          const ct=cmp.result===true, cf=cmp.result===false
          const cc=ct?'#22c55e':cf?'#ef4444':'#94a3b8'
          return (
            <motion.div key={i} initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={{ delay:i*0.06 }}
              className="rounded-xl overflow-hidden" style={{ border:`1px solid ${cc}30`, background:'rgba(0,0,0,0.3)' }}>
              <div className="grid grid-cols-[1fr_72px_1fr]">
                <div className="flex flex-col items-center justify-center p-3 gap-0.5"
                  style={{ borderRight:`1px solid ${cc}20` }}>
                  <span className="text-[10px] text-gray-600 font-mono">{cmp.left_expr}</span>
                  <motion.span key={cmp.left_val} initial={{ y:-8, opacity:0 }} animate={{ y:0, opacity:1 }}
                    className="font-mono font-black text-xl" style={{ color:cc }}>
                    {cmp.left_val?.length>10?cmp.left_val.slice(0,10)+'…':cmp.left_val}
                  </motion.span>
                </div>
                <div className="flex flex-col items-center justify-center py-2 gap-0.5"
                  style={{ background:`${cc}12` }}>
                  <motion.span animate={{ scale:[1,1.2,1] }} transition={{ repeat:Infinity, duration:1.6 }}
                    className="font-mono font-black text-lg" style={{ color:cc }}>{cmp.op}</motion.span>
                  <span className="text-[9px] text-gray-600 text-center">{OP[cmp.op]??cmp.op}</span>
                </div>
                <div className="flex flex-col items-center justify-center p-3 gap-0.5"
                  style={{ borderLeft:`1px solid ${cc}20` }}>
                  <span className="text-[10px] text-gray-600 font-mono">{cmp.right_expr}</span>
                  <motion.span key={cmp.right_val} initial={{ y:-8, opacity:0 }} animate={{ y:0, opacity:1 }}
                    className="font-mono font-black text-xl" style={{ color:cc }}>
                    {cmp.right_val?.length>10?cmp.right_val.slice(0,10)+'…':cmp.right_val}
                  </motion.span>
                </div>
              </div>
              <div className="py-1.5 text-center text-xs font-black font-mono"
                style={{ background:`${cc}15`, borderTop:`1px solid ${cc}25`, color:cc }}>
                {ct?'✓':cf?'✗':'?'} {cmp.left_val} {cmp.op} {cmp.right_val}
                {cmp.result_str?` → ${cmp.result_str}`:''}
              </div>
            </motion.div>
          )
        })}
        {cond.result!==null && (
          <div className="flex items-center gap-2">
            <div className="flex-1 h-px" style={{ background:`${rc}30` }}/>
            <motion.div animate={{ x:[0,4,0,-4,0] }} transition={{ repeat:Infinity, duration:2.2, delay:0.5 }}
              className="text-xs font-bold px-3 py-1 rounded-full" style={{ background:`${rc}22`, color:rc }}>
              {isTrue?'↓ TRUE path':'↷ Skip (FALSE)'}
            </motion.div>
            <div className="flex-1 h-px" style={{ background:`${rc}30` }}/>
          </div>
        )}
      </div>
    </motion.div>
  )
}

/* ─── Main ──────────────────────────────────────────────────────── */
export default function VariableTracker() {
  const dispatch = useDispatch<AppDispatch>()
  const { steps, currentStep } = useSelector((s: RootState) => s.execution)

  if (steps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 select-none">
        <motion.div animate={{ scale:[1,1.08,1], opacity:[0.15,0.3,0.15] }}
          transition={{ repeat:Infinity, duration:3 }} className="text-7xl">📦</motion.div>
        <p className="text-gray-500 text-sm font-medium">Run your code to see live execution</p>
      </div>
    )
  }

  const step     = steps[currentStep] as any
  const prevSt   = steps[Math.max(0, currentStep-1)] as any
  const stack: { function:string; line:number }[] = step?.call_stack ?? []
  const allVars  = (step?.variables  ?? {}) as Record<string,string>
  const prevVars = (prevSt?.variables?? {}) as Record<string,string>
  const cond     = step?.condition as CondInfo|null

  // Build scope frames
  const LOCAL = new Set(['i','j','k','n','m','left','right','mid','start','end',
    'result','temp','low','high','pivot','node','cur','curr','ptr','x','y','z'])
  const frames: FrameInfo[] = []

  if (stack.length <= 1) {
    frames.push({ title:'Main Block', vars:allVars, prevVars, isActive:true, depth:0 })
  } else {
    const gv:Record<string,string>={}, fv:Record<string,string>={}
    for (const [k,v] of Object.entries(allVars)) {
      if (LOCAL.has(k)) fv[k]=v; else gv[k]=v
    }
    frames.push({
      title:'Main Block', vars:gv,
      prevVars:Object.fromEntries(Object.entries(prevVars).filter(([k])=>k in gv)),
      isActive:false, depth:0
    })
    stack.slice(1).forEach((f,i) => {
      const isTop = i===stack.length-2
      frames.push({
        title:'function', subtitle:`${f.function}(...)  line ${f.line}`,
        vars:isTop?fv:{},
        prevVars:isTop?Object.fromEntries(Object.entries(prevVars).filter(([k])=>k in fv)):{},
        isActive:isTop, depth:i+1,
      })
    })
  }

  return (
    <div className="h-full flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3 flex-shrink-0">
        <motion.div animate={{ scale:[1,1.5,1], opacity:[1,0.4,1] }}
          transition={{ repeat:Infinity, duration:1.8 }}
          className="w-2 h-2 rounded-full bg-indigo-400" />
        <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Live Execution</span>
        <span className="text-xs text-gray-600 font-mono bg-gray-800/60 px-2 py-0.5 rounded-full">
          step {currentStep+1} / {steps.length}
        </span>
        {stack.length > 1 && (
          <motion.span key={stack.length} initial={{ scale:1.4 }} animate={{ scale:1 }}
            className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full font-bold">
            depth {stack.length}
          </motion.span>
        )}
      </div>

      {/* Two-column layout */}
      <div className="flex-1 overflow-hidden flex gap-3 min-h-0">

        {/* LEFT — persistent step history (ALL steps, scroll to see past) */}
        <div className="flex flex-col min-h-0" style={{ width:210, flexShrink:0 }}>
          <StepHistoryList
            steps={steps}
            currentStep={currentStep}
            onJump={(i) => dispatch(setCurrentStep(i))}
          />
        </div>

        {/* RIGHT — scope frames + condition */}
        <div className="flex-1 overflow-auto flex flex-col min-h-0">
          <AnimatePresence mode="wait">
            {cond && <ConditionBanner key={`${currentStep}-cond`} cond={cond} />}
          </AnimatePresence>

          <div className={`flex ${frames.length>1?'flex-row items-start':'flex-col'} gap-0`}>
            <AnimatePresence>
              {frames.map((frame,i) => (
                <React.Fragment key={`frame-${i}`}>
                  <ScopeCard frame={frame} />
                  {i < frames.length-1 && (
                    <AnimatedArrow
                      color={PALETTE[(i+1)%PALETTE.length].border}
                      active={frame.isActive || frames[i+1].isActive}
                    />
                  )}
                </React.Fragment>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}

interface FrameInfo {
  title:string; subtitle?:string
  vars:Record<string,string>; prevVars:Record<string,string>
  isActive:boolean; depth:number
}
