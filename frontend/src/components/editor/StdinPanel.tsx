import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../store'
import { setStdin } from '../../store/editorSlice'
import api from '../../utils/api'

interface Props {
  open: boolean
  onClose: () => void
}

export default function StdinPanel({ open, onClose }: Props) {
  const dispatch = useDispatch<AppDispatch>()
  const { code, language, stdin } = useSelector((s: RootState) => s.editor)
  const [detectedPrompts, setDetectedPrompts] = useState<string[]>([])
  const [lineValues, setLineValues]   = useState<string[]>([])
  const [mode, setMode]               = useState<'guided' | 'raw'>('guided')

  // Auto-detect input() calls when panel opens
  useEffect(() => {
    if (!open) return
    api.post('/execute/check-stdin', { code, language })
      .then(({ data }) => {
        if (data.needs_stdin && data.prompts?.length > 0) {
          setDetectedPrompts(data.prompts)
          setLineValues(Array(data.prompts.length).fill(''))
          setMode('guided')
        } else {
          setDetectedPrompts([])
          setMode('raw')
        }
      })
      .catch(() => setMode('raw'))
  }, [open, code, language])

  // Sync guided values → raw stdin string
  useEffect(() => {
    if (mode === 'guided' && lineValues.length > 0) {
      dispatch(setStdin(lineValues.join('\n')))
    }
  }, [lineValues, mode, dispatch])

  const updateLine = (i: number, val: string) => {
    setLineValues(prev => { const n = [...prev]; n[i] = val; return n })
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0,   scale: 1 }}
            exit={{ opacity: 0, y: -12,    scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg"
          >
            <div className="bg-gray-900 border border-indigo-500/30 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 bg-indigo-600/15 border-b border-indigo-500/20">
                <div className="flex items-center gap-2">
                  <span className="text-lg">📥</span>
                  <span className="font-bold text-white text-sm">Standard Input (stdin)</span>
                  {detectedPrompts.length > 0 && (
                    <span className="text-[10px] bg-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded-full font-mono">
                      {detectedPrompts.length} input() detected
                    </span>
                  )}
                </div>
                <button
                  onClick={onClose}
                  className="text-gray-500 hover:text-white transition-colors text-lg w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10"
                >×</button>
              </div>

              {/* Mode toggle */}
              {detectedPrompts.length > 0 && (
                <div className="flex gap-1 p-3 pb-0">
                  {(['guided', 'raw'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize
                        ${mode === m
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                      {m === 'guided' ? '🧭 Guided (recommended)' : '✏️ Raw text'}
                    </button>
                  ))}
                </div>
              )}

              <div className="p-4 space-y-3">
                {/* Guided mode — one field per input() call */}
                {mode === 'guided' && detectedPrompts.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-xs text-gray-500">
                      Your code calls <code className="text-indigo-300 bg-indigo-900/30 px-1 rounded">input()</code> {detectedPrompts.length} time{detectedPrompts.length !== 1 ? 's' : ''}. Fill in each value:
                    </p>
                    {detectedPrompts.map((prompt, i) => (
                      <div key={i} className="space-y-1">
                        <label className="text-xs text-gray-400 font-mono flex items-center gap-1.5">
                          <span className="bg-indigo-600/30 text-indigo-400 w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                            {i + 1}
                          </span>
                          {prompt || `Input ${i + 1}`}
                        </label>
                        <input
                          type="text"
                          value={lineValues[i] ?? ''}
                          onChange={(e) => updateLine(i, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && i < detectedPrompts.length - 1) {
                              // Focus next input
                              const next = document.getElementById(`stdin-input-${i + 1}`)
                              next?.focus()
                            }
                          }}
                          id={`stdin-input-${i}`}
                          placeholder={`Enter value for: ${prompt || `input ${i + 1}`}`}
                          className="w-full bg-gray-800 border border-gray-700 focus:border-indigo-500 text-white font-mono text-sm rounded-xl px-3 py-2.5 outline-none transition-colors placeholder-gray-600"
                          autoFocus={i === 0}
                        />
                      </div>
                    ))}

                    {/* Preview */}
                    {lineValues.some(v => v.trim()) && (
                      <div className="bg-gray-950 rounded-xl p-3 border border-gray-800">
                        <div className="text-[10px] text-gray-600 uppercase tracking-widest mb-1.5">stdin preview</div>
                        <pre className="font-mono text-xs text-green-400 whitespace-pre-wrap">
                          {lineValues.join('\n') || '(empty)'}
                        </pre>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Raw mode */
                  <div className="space-y-2">
                    <p className="text-xs text-gray-500">
                      Type your input below. Each line = one <code className="text-indigo-300">input()</code> call.
                    </p>
                    <textarea
                      value={stdin}
                      onChange={(e) => dispatch(setStdin(e.target.value))}
                      placeholder={"line 1 (first input)\nline 2 (second input)\n..."}
                      rows={5}
                      className="w-full bg-gray-800 border border-gray-700 focus:border-indigo-500 text-white font-mono text-sm rounded-xl px-3 py-2.5 outline-none resize-none transition-colors placeholder-gray-600"
                      autoFocus
                    />
                    {stdin && (
                      <div className="text-[10px] text-gray-600">
                        {stdin.split('\n').length} line{stdin.split('\n').length !== 1 ? 's' : ''} of input
                      </div>
                    )}
                  </div>
                )}

                {/* Clear + Done buttons */}
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => {
                      dispatch(setStdin(''))
                      setLineValues(Array(detectedPrompts.length).fill(''))
                    }}
                    className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white text-xs rounded-xl transition-all font-medium"
                  >
                    Clear
                  </button>
                  <button
                    onClick={onClose}
                    className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm rounded-xl transition-all font-bold"
                  >
                    ✓ Done — Run with this input
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
