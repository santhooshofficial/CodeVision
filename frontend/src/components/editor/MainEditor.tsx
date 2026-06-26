import React, { useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { AppDispatch, RootState } from '../../store'
import {
  runCode, generateFlowchart, nextStep,
  setIsPlaying, setCurrentStep,
} from '../../store/executionSlice'
import { setActivePanel } from '../../store/uiSlice'

import CodeEditor from './CodeEditor'
import OutputPanel from '../visualization/OutputPanel'
import VariableTracker from '../visualization/VariableTracker'
import NotebookTrace from '../visualization/NotebookTrace'
import StepTable from '../visualization/StepTable'
import CallStackPanel from '../visualization/CallStackPanel'
import MemoryPanel from '../visualization/MemoryPanel'
import FlowchartPanel from '../visualization/FlowchartPanel'
import ComplexityPanel from '../visualization/ComplexityPanel'
import AIExplanationPanel from '../visualization/AIExplanationPanel'
import TimelinePanel from '../visualization/TimelinePanel'
import Toolbar from './Toolbar'
import StepControls from './StepControls'

const PANELS = [
  { id: 'output',     label: 'Output',     icon: '▶' },
  { id: 'table',      label: 'Step Table', icon: '📊' },
  { id: 'notebook',   label: 'Trace',      icon: '📓' },
  { id: 'variables',  label: 'Variables',  icon: '📦' },
  { id: 'callstack',  label: 'Call Stack', icon: '📚' },
  { id: 'memory',     label: 'Memory',     icon: '🧠' },
  { id: 'flowchart',  label: 'Flowchart',  icon: '🔀' },
  { id: 'complexity', label: 'Complexity', icon: '⏱'  },
  { id: 'ai',         label: 'AI Explain', icon: '🤖' },
  { id: 'timeline',   label: 'Timeline',   icon: '📅' },
] as const

export default function MainEditor() {
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const playTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const { code, language }  = useSelector((s: RootState) => s.editor)
  const { isRunning, steps, currentStep, isPlaying, playbackSpeed } =
    useSelector((s: RootState) => s.execution)
  const { activePanel } = useSelector((s: RootState) => s.ui)

  /* Auto-play */
  useEffect(() => {
    if (isPlaying) {
      playTimerRef.current = setInterval(() => dispatch(nextStep()), playbackSpeed)
    } else {
      if (playTimerRef.current) clearInterval(playTimerRef.current)
    }
    return () => { if (playTimerRef.current) clearInterval(playTimerRef.current) }
  }, [isPlaying, playbackSpeed, dispatch])

  useEffect(() => {
    if (currentStep >= steps.length - 1 && isPlaying) dispatch(setIsPlaying(false))
  }, [currentStep, steps.length, isPlaying, dispatch])

  /* Listen for jump-step events from the history panel */
  useEffect(() => {
    const handler = (e: Event) => {
      const idx = (e as CustomEvent).detail as number
      dispatch(setCurrentStep(idx))
    }
    window.addEventListener('codevision-jump-step', handler)
    return () => window.removeEventListener('codevision-jump-step', handler)
  }, [dispatch])

  const handleRun = useCallback(() => {
    dispatch(runCode({ code, language }))
  }, [dispatch, code, language])

  const handleFlowchart = useCallback(() => {
    dispatch(generateFlowchart({ code, language }))
    dispatch(setActivePanel('flowchart'))
  }, [dispatch, code, language])

  /* Ctrl+Enter = Run from anywhere */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); handleRun() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleRun])

  const highlightedLine = (steps[currentStep] as any)?.line ?? -1
  const stepEvent       = (steps[currentStep] as any)?.event ?? 'line'
  const codeLines       = code.split('\n')

  const EVENT_COLOR_MAP: Record<string, string> = {
    line:      'text-indigo-300 bg-indigo-600/15 border-indigo-500/20',
    call:      'text-green-300  bg-green-600/15  border-green-500/20',
    return:    'text-yellow-300 bg-yellow-600/15 border-yellow-500/20',
    exception: 'text-red-300    bg-red-600/15    border-red-500/20',
  }

  const renderPanel = () => {
    switch (activePanel) {
      case 'output':     return <OutputPanel />
      case 'table':      return <StepTable />
      case 'notebook':   return <NotebookTrace />
      case 'variables':  return <VariableTracker />
      case 'callstack':  return <CallStackPanel />
      case 'memory':     return <MemoryPanel />
      case 'flowchart':  return <FlowchartPanel />
      case 'complexity': return <ComplexityPanel />
      case 'ai':         return <AIExplanationPanel />
      case 'timeline':   return <TimelinePanel />
      default:           return <OutputPanel />
    }
  }

  return (
    <div className="h-screen flex flex-col bg-[#0d0d14] overflow-hidden">
      <Toolbar onRun={handleRun} onFlowchart={handleFlowchart} onBack={() => navigate('/')} />

      <div className="flex flex-1 overflow-hidden">
        {/* Editor */}
        <div className="flex flex-col" style={{ width: '54%', minWidth: 300 }}>
          {steps.length > 0 && currentStep >= 0 && (
            <motion.div
              key={`${currentStep}-${stepEvent}`}
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 1 }}
              className={`flex items-center gap-3 px-4 py-1.5 border-b text-xs flex-shrink-0
                ${EVENT_COLOR_MAP[stepEvent] ?? EVENT_COLOR_MAP.line}`}
            >
              <span className="flex items-center gap-1.5 font-semibold">
                <motion.span key={currentStep}
                  initial={{ scale:1.4, opacity:0 }} animate={{ scale:1, opacity:1 }}
                  className="w-1.5 h-1.5 bg-current rounded-full inline-block" />
                Step {currentStep + 1} of {steps.length}
              </span>
              <span className="opacity-40">·</span>
              <span>Line <strong>{highlightedLine}</strong></span>
              {codeLines[highlightedLine - 1] && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="font-mono opacity-60 truncate max-w-[220px]">
                    {codeLines[highlightedLine - 1].trim()}
                  </span>
                </>
              )}
              <span className="ml-auto text-[10px] font-black uppercase tracking-widest opacity-80">
                {stepEvent}
              </span>
              <span className="hidden lg:flex items-center gap-1 opacity-30 text-[10px]">
                <kbd className="bg-current/20 px-1 rounded">Enter</kbd>
                <span>= next</span>
              </span>
            </motion.div>
          )}

          <div className="flex-1 overflow-hidden">
            <CodeEditor highlightLine={highlightedLine} />
          </div>

          {steps.length > 0 && <StepControls />}
        </div>

        {/* Visualization */}
        <div className="flex flex-col flex-1 border-l border-white/5 overflow-hidden">
          {/* Tabs */}
          <div className="flex overflow-x-auto border-b border-white/5 bg-gray-900/60 flex-shrink-0">
            {PANELS.map((p) => {
              const varCount = Object.keys((steps[currentStep] as any)?.variables ?? {}).length
              const stackLen = ((steps[currentStep] as any)?.call_stack ?? []).length
              return (
                <button
                  key={p.id}
                  onClick={() => dispatch(setActivePanel(p.id))}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium
                    transition-all border-b-2 whitespace-nowrap
                    ${activePanel === p.id
                      ? 'border-indigo-500 text-indigo-400 bg-indigo-600/10'
                      : 'border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                >
                  <span>{p.icon}</span>
                  <span>{p.label}</span>
                  {p.id === 'variables' && steps.length > 0 && varCount > 0 && (
                    <span className="ml-0.5 bg-indigo-600/40 text-indigo-300 text-[10px] px-1.5 rounded-full font-mono">
                      {varCount}
                    </span>
                  )}
                  {p.id === 'callstack' && steps.length > 0 && stackLen > 0 && (
                    <span className="ml-0.5 bg-blue-600/40 text-blue-300 text-[10px] px-1.5 rounded-full font-mono">
                      {stackLen}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="flex-1 overflow-auto p-4">
            <motion.div
              key={activePanel}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.13 }}
              className="h-full"
            >
              {renderPanel()}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
