import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { motion, AnimatePresence } from 'framer-motion'
import { RootState, AppDispatch } from '../../store'
import { setLanguage, setFontSize } from '../../store/editorSlice'
import { clearOutput } from '../../store/executionSlice'
import { logout } from '../../store/authSlice'
import type { Language } from '../../store/editorSlice'
import StdinPanel from './StdinPanel'
import api from '../../utils/api'

// Only languages that execute without special compilers needing PATH config
// Removed: C# (needs .NET SDK), Kotlin (needs kotlinc + complex setup), Swift (macOS only)
const LANGUAGES: { value: Language; label: string; hint: string }[] = [
  { value: 'python',     label: 'Python',      hint: 'Built-in' },
  { value: 'javascript', label: 'JavaScript',  hint: 'Needs Node.js' },
  { value: 'typescript', label: 'TypeScript',  hint: 'Needs Node.js' },
  { value: 'c',          label: 'C',           hint: 'Needs GCC' },
  { value: 'cpp',        label: 'C++',         hint: 'Needs G++' },
  { value: 'java',       label: 'Java',        hint: 'Needs JDK' },
  { value: 'go',         label: 'Go',          hint: 'Needs Go' },
  { value: 'php',        label: 'PHP',         hint: 'Needs PHP' },
  { value: 'rust',       label: 'Rust',        hint: 'Needs rustc' },
]

interface Props {
  onRun: () => void
  onFlowchart: () => void
  onBack: () => void
}

export default function Toolbar({ onRun, onFlowchart, onBack }: Props) {
  const dispatch = useDispatch<AppDispatch>()
  const { language, stdin, code } = useSelector((s: RootState) => s.editor)
  const { isRunning }             = useSelector((s: RootState) => s.execution)
  const user                      = useSelector((s: RootState) => s.auth.user)

  const [stdinOpen,  setStdinOpen]  = useState(false)
  const [needsStdin, setNeedsStdin] = useState(false)

  // Debounced stdin detection
  useEffect(() => {
    const t = setTimeout(() => {
      api.post('/execute/check-stdin', { code, language })
        .then(({ data }) => setNeedsStdin(data.needs_stdin))
        .catch(() => {})
    }, 600)
    return () => clearTimeout(t)
  }, [code, language])

  const hasStdin   = stdin.trim().length > 0
  const currentLang = LANGUAGES.find(l => l.value === language)

  return (
    <>
      <StdinPanel open={stdinOpen} onClose={() => setStdinOpen(false)} />

      <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-950 border-b border-white/5 flex-shrink-0">
        {/* Logo */}
        <button onClick={onBack} className="flex items-center gap-2 mr-1 group">
          <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center text-xs
                          group-hover:bg-indigo-500 transition-colors">⚡</div>
          <span className="font-bold text-white text-sm hidden sm:block">CodeVision</span>
        </button>

        <div className="h-5 w-px bg-white/10" />

        {/* Language selector */}
        <div className="relative">
          <select
            value={language}
            onChange={e => dispatch(setLanguage(e.target.value as Language))}
            className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg
                       pl-3 pr-7 py-1.5 focus:outline-none focus:border-indigo-500
                       transition-colors appearance-none cursor-pointer"
          >
            {LANGUAGES.map(l => (
              <option key={l.value} value={l.value}>{l.label}</option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2
                           text-gray-500 text-xs">▾</span>
        </div>

        {/* Requirement hint */}
        {currentLang && currentLang.hint !== 'Built-in' && (
          <span className="text-[10px] text-gray-700 hidden md:block">
            requires <span className="text-gray-500">{currentLang.hint}</span>
          </span>
        )}
        {currentLang?.hint === 'Built-in' && (
          <span className="text-[10px] text-green-700 hidden md:block">✓ ready</span>
        )}

        {/* Run */}
        <motion.button
          whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
          onClick={onRun}
          disabled={isRunning}
          className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-bold text-sm
                      text-white transition-all
            ${isRunning
              ? 'bg-indigo-700 cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-900/30'}`}
        >
          {isRunning ? (
            <><svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"/>
              <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" className="opacity-75"/>
            </svg>Running…</>
          ) : <><span>▶</span> Run</>}
        </motion.button>

        {/* Stdin */}
        <motion.button
          whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
          onClick={() => setStdinOpen(true)}
          title="Set stdin input for input() calls"
          className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm
                      font-medium transition-all
            ${hasStdin
              ? 'bg-green-600/20 border border-green-500/40 text-green-300'
              : needsStdin
                ? 'bg-amber-600/20 border border-amber-500/40 text-amber-300'
                : 'bg-gray-800 border border-gray-700 text-gray-400 hover:text-white'}`}
        >
          <span>📥</span>
          <span className="hidden sm:block">Stdin</span>
          {needsStdin && !hasStdin && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full
                             border-2 border-gray-950" />
          )}
          {hasStdin && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-400 rounded-full
                             border-2 border-gray-950" />
          )}
        </motion.button>

        {/* Flowchart */}
        <button onClick={onFlowchart}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 border border-gray-700
                     hover:border-gray-600 text-gray-400 hover:text-white text-sm rounded-lg
                     transition-all">
          <span>🔀</span>
          <span className="hidden sm:block">Flowchart</span>
        </button>

        {/* Clear */}
        <button onClick={() => dispatch(clearOutput())}
          className="flex items-center gap-1 px-3 py-1.5 text-gray-600 hover:text-gray-300
                     text-sm rounded-lg hover:bg-gray-800 transition-all">
          <span>✕</span>
          <span className="hidden md:block">Clear</span>
        </button>

        {/* Stdin value chip */}
        <AnimatePresence>
          {hasStdin && (
            <motion.div initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }}
              exit={{ opacity:0, scale:0.9 }} onClick={() => setStdinOpen(true)}
              className="hidden lg:flex items-center gap-1.5 bg-green-900/30 border
                         border-green-500/20 rounded-lg px-2.5 py-1 text-xs font-mono
                         text-green-400 max-w-[160px] cursor-pointer hover:bg-green-900/50
                         transition-colors">
              <span>📥</span>
              <span className="truncate">{stdin.split('\n')[0]}</span>
              {stdin.split('\n').length > 1 && (
                <span className="text-green-600 flex-shrink-0">
                  +{stdin.split('\n').length-1}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-2">
          <select onChange={e => dispatch(setFontSize(Number(e.target.value)))} defaultValue="14"
            className="bg-gray-800 border border-gray-700 text-white text-xs rounded px-2 py-1
                       focus:outline-none hidden md:block">
            {[11,12,13,14,16,18].map(s => <option key={s} value={s}>{s}px</option>)}
          </select>
          <span className="text-xs text-gray-600 hidden md:block">{user?.username}</span>
          <button onClick={() => dispatch(logout())}
            className="text-xs text-gray-600 hover:text-white transition-colors px-2 py-1
                       rounded hover:bg-gray-800">
            Logout
          </button>
        </div>
      </div>
    </>
  )
}
