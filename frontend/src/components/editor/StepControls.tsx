import React, { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { RootState, AppDispatch } from '../../store'
import { nextStep, prevStep, setCurrentStep, setIsPlaying, setPlaybackSpeed } from '../../store/executionSlice'

const SPEEDS: [number, string][] = [
  [4000,  '0.25x'],
  [2000,  '0.5x'],
  [1000,  '1x'],
  [500,   '2x'],
  [250,   '4x'],
  [100,   '10x'],
]

const EVENT_COLOR: Record<string, { bar: string; badge: string; label: string }> = {
  line:      { bar: 'bg-indigo-500',  badge: 'bg-indigo-500/15 text-indigo-400',  label: 'LINE'   },
  call:      { bar: 'bg-green-500',   badge: 'bg-green-500/15  text-green-400',   label: 'CALL'   },
  return:    { bar: 'bg-yellow-500',  badge: 'bg-yellow-500/15 text-yellow-400',  label: 'RETURN' },
  exception: { bar: 'bg-red-500',     badge: 'bg-red-500/15    text-red-400',     label: 'ERROR'  },
}

export default function StepControls() {
  const dispatch = useDispatch<AppDispatch>()
  const { currentStep, steps, isPlaying, playbackSpeed } = useSelector((s: RootState) => s.execution)
  const total    = steps.length
  const progress = total > 0 ? ((currentStep + 1) / total) * 100 : 0
  const step     = steps[currentStep] as any
  const event    = step?.event ?? 'line'
  const meta     = EVENT_COLOR[event] ?? EVENT_COLOR.line

  // Flash state for Enter key press feedback
  const [enterFlash, setEnterFlash] = useState(false)
  const flashRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Don't fire when typing in Monaco editor or input fields
      const tag = (e.target as HTMLElement)?.tagName
      const isEditorFocused =
        (e.target as HTMLElement)?.closest?.('.monaco-editor') !== null

      if (isEditorFocused || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        // Allow Ctrl+Enter from editor to run, not step
        return
      }

      switch (e.key) {
        case 'Enter':
        case 'ArrowRight':
          e.preventDefault()
          dispatch(nextStep())
          // Flash feedback
          setEnterFlash(true)
          if (flashRef.current) clearTimeout(flashRef.current)
          flashRef.current = setTimeout(() => setEnterFlash(false), 200)
          break

        case 'ArrowLeft':
        case 'Backspace':
          e.preventDefault()
          dispatch(prevStep())
          break

        case ' ':
          e.preventDefault()
          dispatch(setIsPlaying(!isPlaying))
          break

        case 'Home':
          e.preventDefault()
          dispatch(setCurrentStep(0))
          break

        case 'End':
          e.preventDefault()
          dispatch(setCurrentStep(total - 1))
          break
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (flashRef.current) clearTimeout(flashRef.current)
    }
  }, [dispatch, isPlaying, total])

  // Scrubber drag
  const scrubberRef = useRef<HTMLDivElement>(null)
  const isDragging  = useRef(false)

  const scrubTo = (clientX: number) => {
    if (!scrubberRef.current) return
    const rect = scrubberRef.current.getBoundingClientRect()
    const pct  = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    dispatch(setCurrentStep(Math.round(pct * (total - 1))))
  }

  useEffect(() => {
    const onMove = (e: MouseEvent) => { if (isDragging.current) scrubTo(e.clientX) }
    const onUp   = () => { isDragging.current = false }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [total])

  return (
    <motion.div
      className="border-t border-white/5 bg-gray-950/90 backdrop-blur-md px-4 py-3 flex-shrink-0 select-none"
      animate={{ backgroundColor: enterFlash ? 'rgba(99,102,241,0.12)' : 'rgba(3,3,10,0.9)' }}
      transition={{ duration: 0.15 }}
    >
      {/* ── Scrubber / progress bar ── */}
      <div
        ref={scrubberRef}
        className="w-full h-2 bg-gray-800 rounded-full mb-3 overflow-hidden cursor-pointer group relative"
        onMouseDown={(e) => { isDragging.current = true; scrubTo(e.clientX) }}
        onClick={(e) => scrubTo(e.clientX)}
      >
        {/* Filled track */}
        <motion.div
          className={`h-full rounded-full ${meta.bar} transition-colors duration-200`}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.12 }}
        />
        {/* Thumb handle */}
        <motion.div
          className={`absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full ${meta.bar} border-2 border-gray-950 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity`}
          animate={{ left: `calc(${progress}% - 6px)` }}
          transition={{ duration: 0.12 }}
        />
      </div>

      {/* ── Controls row ── */}
      <div className="flex items-center gap-2 flex-wrap">

        {/* Playback buttons */}
        <div className="flex items-center gap-0.5">
          {/* First */}
          <button
            onClick={() => dispatch(setCurrentStep(0))}
            disabled={currentStep <= 0}
            title="First (Home)"
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/8 disabled:opacity-25 text-gray-400 text-xs transition-all"
          >⏮</button>

          {/* Prev */}
          <button
            onClick={() => dispatch(prevStep())}
            disabled={currentStep <= 0}
            title="Previous step (← or Backspace)"
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/8 disabled:opacity-25 text-gray-300 transition-all"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <polygon points="11,2 3,7 11,12"/>
            </svg>
          </button>

          {/* Play / Pause */}
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => dispatch(setIsPlaying(!isPlaying))}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className={`flex items-center gap-1.5 px-4 h-8 rounded-xl font-bold text-sm transition-all text-white shadow-lg
              ${isPlaying
                ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-900/40'
                : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/40'}`}
          >
            {isPlaying
              ? <><span className="text-base">⏸</span> Pause</>
              : <><span className="text-base">▶</span> Play</>
            }
          </motion.button>

          {/* Next */}
          <motion.button
            onClick={() => dispatch(nextStep())}
            disabled={currentStep >= total - 1}
            title="Next step (→ or Enter)"
            whileTap={{ scale: 0.9 }}
            animate={{ scale: enterFlash ? 1.15 : 1 }}
            transition={{ duration: 0.12 }}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/8 disabled:opacity-25 text-gray-300 transition-all"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
              <polygon points="3,2 11,7 3,12"/>
            </svg>
          </motion.button>

          {/* Last */}
          <button
            onClick={() => dispatch(setCurrentStep(total - 1))}
            disabled={currentStep >= total - 1}
            title="Last (End)"
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/8 disabled:opacity-25 text-gray-400 text-xs transition-all"
          >⏭</button>
        </div>

        {/* Step info */}
        <div className="flex items-center gap-2">
          <AnimatePresence mode="wait">
            <motion.span
              key={event}
              initial={{ opacity: 0, y: -4, scale: 0.9 }}
              animate={{ opacity: 1, y: 0,  scale: 1 }}
              exit={{ opacity: 0, y: 4,    scale: 0.9 }}
              transition={{ duration: 0.15 }}
              className={`text-[10px] px-2 py-0.5 rounded font-black font-mono uppercase tracking-widest ${meta.badge}`}
            >
              {meta.label}
            </motion.span>
          </AnimatePresence>

          <span className="text-xs font-mono text-gray-500">
            <AnimatePresence mode="wait">
              <motion.span
                key={currentStep}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.12 }}
                className="inline-block text-white font-bold"
              >
                {currentStep + 1}
              </motion.span>
            </AnimatePresence>
            <span className="text-gray-700 mx-1">/</span>
            <span>{total}</span>
          </span>

          {step && (
            <span className="text-xs text-gray-600 font-mono hidden sm:block">
              line <span className="text-gray-400">{step.line}</span>
            </span>
          )}
        </div>

        {/* Enter key hint badge */}
        <div className="hidden md:flex items-center gap-1.5 text-[10px] text-gray-700 border border-gray-800 rounded-lg px-2 py-1">
          <kbd className={`bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors ${enterFlash ? 'bg-indigo-700 text-white' : ''}`}>
            Enter
          </kbd>
          <span>next step</span>
          <span className="text-gray-800 mx-1">·</span>
          <kbd className="bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded text-[10px] font-mono">Space</kbd>
          <span>play/pause</span>
          <span className="text-gray-800 mx-1">·</span>
          <kbd className="bg-gray-800 text-gray-400 px-1 py-0.5 rounded text-[10px] font-mono">←→</kbd>
          <span>step</span>
        </div>

        {/* Speed selector */}
        <div className="ml-auto flex items-center gap-1.5 text-xs">
          <span className="text-gray-600 hidden sm:block">Speed</span>
          <div className="flex gap-0.5 bg-gray-900 rounded-lg p-0.5 border border-gray-800">
            {SPEEDS.map(([ms, label]) => (
              <button
                key={ms}
                onClick={() => dispatch(setPlaybackSpeed(ms))}
                className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-all
                  ${playbackSpeed === ms
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
