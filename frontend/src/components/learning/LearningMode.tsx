import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useSelector } from 'react-redux'
import { RootState } from '../../store'
import api from '../../utils/api'

interface LearningResult {
  explanation: string
  bugs: { bugs: any[]; has_bugs: boolean }
  complexity: { time_complexity: string; space_complexity: string; time_explanation: string }
  quiz: any[]
  interview: any[]
  optimization: any[]
}

export default function LearningMode() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('python')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<LearningResult | null>(null)
  const [activeTab, setActiveTab] = useState<'notes' | 'bugs' | 'complexity' | 'quiz' | 'interview' | 'optimize'>('notes')

  const handleAnalyze = async () => {
    if (!code.trim()) return
    setLoading(true)
    try {
      const [explainRes, bugsRes, complexRes, quizRes, interviewRes, optimizeRes] = await Promise.all([
        api.post('/ai/explain', { code, language, level: 'intermediate' }),
        api.post('/ai/bugs', { code, language }),
        api.post('/ai/complexity', { code, language }),
        api.post('/ai/quiz', { code, language, count: 5 }),
        api.post('/ai/interview', { code, language }),
        api.post('/ai/optimize', { code, language }),
      ])
      setResult({
        explanation: explainRes.data.explanation,
        bugs: bugsRes.data,
        complexity: complexRes.data,
        quiz: quizRes.data.questions,
        interview: interviewRes.data.questions,
        optimization: optimizeRes.data.suggestions,
      })
      setActiveTab('notes')
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const TABS = [
    { id: 'notes',      label: '📝 Notes',       show: !!result?.explanation },
    { id: 'bugs',       label: '🐛 Bugs',         show: !!result?.bugs },
    { id: 'complexity', label: '⏱ Complexity',    show: !!result?.complexity },
    { id: 'quiz',       label: '📋 MCQ Quiz',      show: result?.quiz?.length > 0 },
    { id: 'interview',  label: '💼 Interview Qs', show: result?.interview?.length > 0 },
    { id: 'optimize',   label: '⚡ Optimize',      show: result?.optimization?.length > 0 },
  ] as const

  return (
    <div className="min-h-screen">
      <header className="border-b border-white border-opacity-5 bg-surface-800 bg-opacity-50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={() => navigate('/')} className="btn-ghost text-sm">← Back</button>
          <div className="w-px h-5 bg-white bg-opacity-10" />
          <span className="font-bold text-white">🎓 Learning Mode</span>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Code input */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Paste Your Code</h2>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="input-field w-40 text-sm"
          >
            {['python','javascript','typescript','c','cpp','java','go','rust'].map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste your code here for full AI analysis..."
            className="input-field font-mono text-sm h-80 resize-none"
          />

          <button
            onClick={handleAnalyze}
            disabled={loading || !code.trim()}
            className="btn-primary w-full justify-center py-3 text-base"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="animate-spin">⟳</span>
                Analyzing with AI...
              </span>
            ) : '🤖 Analyze with AI'}
          </button>

          {loading && (
            <div className="glass-panel p-4 space-y-2">
              {['Parsing code structure...', 'Generating explanations...', 'Detecting bugs...', 'Creating quiz...'].map((msg, i) => (
                <motion.div
                  key={msg}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.3 }}
                  className="flex items-center gap-2 text-sm text-gray-400"
                >
                  <span className="w-1.5 h-1.5 bg-primary-500 rounded-full animate-pulse" />
                  {msg}
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Results */}
        <div className="space-y-4">
          {!result ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-gray-500 py-20">
              <div className="text-6xl opacity-20">🎓</div>
              <p className="text-center text-sm">
                Paste your code and click Analyze to get:<br />
                notes, bug detection, complexity, quizzes, and interview questions
              </p>
            </div>
          ) : (
            <>
              {/* Tabs */}
              <div className="flex flex-wrap gap-1">
                {TABS.filter(t => t.show).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      activeTab === tab.id
                        ? 'bg-primary-600 text-white'
                        : 'bg-surface-700 text-gray-400 hover:bg-surface-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 overflow-auto max-h-[calc(100vh-300px)]"
              >
                {/* Notes */}
                {activeTab === 'notes' && result.explanation && (
                  <div className="glass-panel p-4 text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">
                    {result.explanation}
                  </div>
                )}

                {/* Bugs */}
                {activeTab === 'bugs' && (
                  <div className="space-y-3">
                    {result.bugs.has_bugs ? (
                      result.bugs.bugs.map((bug: any, i: number) => (
                        <div key={i} className="glass-panel p-4 border-l-4 border-red-500">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="tag bg-red-500 bg-opacity-20 text-red-400 uppercase">{bug.type}</span>
                            {bug.line && <span className="text-xs text-gray-500">Line {bug.line}</span>}
                          </div>
                          <p className="text-sm text-gray-200 mb-2">{bug.description}</p>
                          {bug.fix && (
                            <div className="bg-surface-700 rounded-lg p-3 text-xs font-mono text-green-300">
                              Fix: {bug.fix}
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="glass-panel p-6 text-center">
                        <div className="text-3xl mb-2">✅</div>
                        <p className="text-green-400 font-medium">No bugs detected!</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Complexity */}
                {activeTab === 'complexity' && result.complexity && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="glass-panel p-4 text-center">
                        <p className="text-xs text-gray-500 mb-1">Time</p>
                        <p className="text-2xl font-bold font-mono text-blue-400">{result.complexity.time_complexity}</p>
                      </div>
                      <div className="glass-panel p-4 text-center">
                        <p className="text-xs text-gray-500 mb-1">Space</p>
                        <p className="text-2xl font-bold font-mono text-green-400">{result.complexity.space_complexity}</p>
                      </div>
                    </div>
                    <div className="glass-panel p-4 text-sm text-gray-300">
                      {result.complexity.time_explanation}
                    </div>
                  </div>
                )}

                {/* Quiz */}
                {activeTab === 'quiz' && (
                  <div className="space-y-4">
                    {result.quiz.map((q: any, i: number) => (
                      <div key={i} className="glass-panel p-4 space-y-2">
                        <p className="text-sm font-medium text-white"><span className="text-primary-400 mr-2">Q{i+1}.</span>{q.question}</p>
                        <div className="space-y-1">
                          {q.options?.map((opt: string, j: number) => (
                            <div key={j} className={`px-3 py-1.5 rounded text-sm font-mono ${opt[0] === q.answer ? 'bg-green-500 bg-opacity-20 text-green-300' : 'bg-surface-700 text-gray-400'}`}>
                              {opt} {opt[0] === q.answer && '✓'}
                            </div>
                          ))}
                        </div>
                        {q.explanation && <p className="text-xs text-gray-500">💡 {q.explanation}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Interview */}
                {activeTab === 'interview' && (
                  <div className="space-y-3">
                    {result.interview.map((q: any, i: number) => (
                      <details key={i} className="glass-panel p-4">
                        <summary className="cursor-pointer flex items-center gap-2 text-sm font-medium text-white">
                          <span className="tag bg-surface-600 text-gray-400 capitalize">{q.difficulty}</span>
                          {q.question}
                        </summary>
                        {q.answer && (
                          <p className="mt-3 text-sm text-gray-300 leading-relaxed border-t border-white border-opacity-5 pt-3">
                            {q.answer}
                          </p>
                        )}
                      </details>
                    ))}
                  </div>
                )}

                {/* Optimize */}
                {activeTab === 'optimize' && (
                  <div className="space-y-4">
                    {result.optimization.map((s: any, i: number) => (
                      <div key={i} className="glass-panel p-4 space-y-2">
                        <h4 className="font-semibold text-white text-sm">⚡ {s.title}</h4>
                        <p className="text-sm text-gray-300">{s.description}</p>
                        {s.improved_code && (
                          <pre className="bg-surface-700 rounded-lg p-3 text-xs font-mono text-accent-green overflow-auto">
                            {s.improved_code}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
