import React from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../store'
import { logout } from '../../store/authSlice'
import { setCode, setLanguage } from '../../store/editorSlice'

const FEATURES = [
  { icon: '▶', title: 'Step Execution', desc: 'Line-by-line debugger-style visualization with highlighted current line', color: 'from-indigo-500 to-purple-600' },
  { icon: '📊', title: 'Variable Tracker', desc: 'Live variable state changes shown at every execution step', color: 'from-blue-500 to-cyan-600' },
  { icon: '🧠', title: 'Memory Map', desc: 'Memory address visualization with animated updates', color: 'from-green-500 to-teal-600' },
  { icon: '📚', title: 'Call Stack', desc: 'Function call stack with push/pop animation', color: 'from-orange-500 to-red-600' },
  { icon: '🌳', title: 'Recursion Tree', desc: 'Interactive recursive call trees for complex algorithms', color: 'from-pink-500 to-rose-600' },
  { icon: '🔀', title: 'Flowchart', desc: 'Auto-generate Mermaid.js flowcharts from any code', color: 'from-violet-500 to-purple-600' },
  { icon: '🤖', title: 'AI Explanations', desc: 'Beginner, intermediate, and expert mode code explanations', color: 'from-yellow-500 to-orange-600' },
  { icon: '⏱', title: 'Complexity Analyzer', desc: 'Automatic Big-O time and space complexity analysis', color: 'from-teal-500 to-green-600' },
  { icon: '🎬', title: 'Code-to-Video', desc: 'Generate MP4 walkthrough videos of code execution', color: 'from-red-500 to-pink-600' },
]

const LANGUAGES = [
  'Python', 'JavaScript', 'TypeScript', 'C', 'C++',
  'Java', 'C#', 'PHP', 'Go', 'Rust', 'Kotlin', 'Swift',
]

const SAMPLE_CODES = {
  python: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n-i-1):
            if arr[j] > arr[j+1]:
                arr[j], arr[j+1] = arr[j+1], arr[j]
    return arr

arr = [64, 34, 25, 12, 22, 11, 90]
result = bubble_sort(arr)
print("Sorted:", result)`,
  javascript: `function binarySearch(arr, target) {
  let left = 0, right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    else if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}
const arr = [1, 3, 5, 7, 9, 11, 13];
console.log(binarySearch(arr, 7));`,
}

export default function Dashboard() {
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const user = useSelector((s: RootState) => s.auth.user)

  const openWithSample = (lang: string) => {
    const code = SAMPLE_CODES[lang as keyof typeof SAMPLE_CODES]
    if (code) {
      dispatch(setCode(code))
      dispatch(setLanguage(lang as any))
    }
    navigate('/editor')
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-white border-opacity-5 bg-surface-800 bg-opacity-50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center text-sm">⚡</div>
            <span className="font-bold text-white text-lg">CodeVision AI</span>
          </div>
          <nav className="hidden md:flex items-center gap-1">
            {[['Editor', '/editor'], ['Algorithms', '/algorithms'], ['Learn', '/learn']].map(([label, path]) => (
              <button key={path} onClick={() => navigate(path)} className="btn-ghost text-sm">{label}</button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-400">Hi, {user?.username}</span>
            <button onClick={() => dispatch(logout())} className="btn-ghost text-sm">Logout</button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-20 text-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 bg-primary-600 bg-opacity-20 border border-primary-500 border-opacity-30 rounded-full px-4 py-1.5 text-primary-400 text-sm font-medium mb-6">
            <span>✨</span> AI-Powered Code Visualization Platform
          </div>
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            See Your Code{' '}
            <span className="bg-gradient-to-r from-primary-400 to-accent-cyan bg-clip-text text-transparent">
              Come Alive
            </span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
            Execute any code and watch every line run step-by-step with variable tracking, 
            memory maps, AI explanations, flowcharts, and more.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/editor')}
              className="bg-primary-600 hover:bg-primary-500 text-white font-bold px-8 py-4 rounded-xl text-lg transition-all shadow-lg shadow-primary-600/30"
            >
              Open Editor →
            </motion.button>
            <button onClick={() => navigate('/algorithms')} className="btn-ghost text-lg py-4 px-8">
              Algorithm Library
            </button>
          </div>
        </motion.div>
      </section>

      {/* Language badges */}
      <section className="max-w-7xl mx-auto px-6 pb-16">
        <p className="text-center text-sm text-gray-500 mb-4 uppercase tracking-wider">12 Languages Supported</p>
        <div className="flex flex-wrap justify-center gap-2">
          {LANGUAGES.map((lang) => (
            <motion.button
              key={lang}
              whileHover={{ scale: 1.05 }}
              onClick={() => openWithSample(lang.toLowerCase())}
              className="tag bg-surface-700 text-gray-300 hover:bg-primary-600 hover:text-white transition-all px-3 py-1.5 cursor-pointer"
            >
              {lang}
            </motion.button>
          ))}
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-7xl mx-auto px-6 pb-20">
        <h2 className="text-3xl font-bold text-center text-white mb-12">Everything You Need</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-panel p-6 hover:border-primary-500 hover:border-opacity-30 transition-all cursor-pointer group"
              onClick={() => navigate('/editor')}
            >
              <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} mb-4 text-xl group-hover:scale-110 transition-transform`}>
                {f.icon}
              </div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white border-opacity-5 py-8 text-center text-gray-500 text-sm">
        CodeVision AI © {new Date().getFullYear()} — AI-Powered Code Learning Platform
      </footer>
    </div>
  )
}
