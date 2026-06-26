import React from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { motion } from 'framer-motion'
import { RootState, AppDispatch } from '../../store'
import { explainCode, setAiLevel, generateQuiz } from '../../store/executionSlice'

const LEVELS = [
  { value: 'beginner',     label: '🟢 Beginner',     desc: 'Simple English' },
  { value: 'intermediate', label: '🟡 Intermediate',  desc: 'With concepts' },
  { value: 'expert',       label: '🔴 Expert',        desc: 'Technical depth' },
] as const

export default function AIExplanationPanel() {
  const dispatch = useDispatch<AppDispatch>()
  const { aiExplanation, aiLevel, isExplaining, quizQuestions, isGeneratingQuiz } =
    useSelector((s: RootState) => s.execution)
  const { code, language } = useSelector((s: RootState) => s.editor)
  const [showQuiz, setShowQuiz] = React.useState(false)
  const [selectedAnswers, setSelectedAnswers] = React.useState<Record<number, string>>({})

  const handleExplain = () => {
    dispatch(explainCode({ code, language, level: aiLevel }))
  }

  const handleQuiz = () => {
    dispatch(generateQuiz({ code, language }))
    setShowQuiz(true)
    setSelectedAnswers({})
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="section-title">AI Explanation</div>

      {/* Level selector */}
      <div className="grid grid-cols-3 gap-2">
        {LEVELS.map((l) => (
          <button
            key={l.value}
            onClick={() => dispatch(setAiLevel(l.value))}
            className={`p-2.5 rounded-lg border text-xs text-center transition-all ${
              aiLevel === l.value
                ? 'border-primary-500 bg-primary-600 bg-opacity-20 text-primary-300'
                : 'border-surface-600 bg-surface-700 text-gray-400 hover:border-primary-500'
            }`}
          >
            <div className="font-medium">{l.label}</div>
            <div className="text-gray-500 mt-0.5">{l.desc}</div>
          </button>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleExplain}
          disabled={isExplaining || !code}
          className="btn-primary flex-1 justify-center py-2 text-sm"
        >
          {isExplaining ? (
            <><span className="animate-spin">⟳</span> Analyzing...</>
          ) : '🤖 Explain Code'}
        </button>
        <button
          onClick={handleQuiz}
          disabled={isGeneratingQuiz || !code}
          className="btn-ghost flex-1 justify-center py-2 text-sm border border-surface-600"
        >
          {isGeneratingQuiz ? 'Generating...' : '📝 Generate Quiz'}
        </button>
      </div>

      {/* Explanation */}
      {aiExplanation && !showQuiz && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex-1 overflow-auto"
        >
          <div className="bg-surface-700 rounded-xl p-4 text-sm text-gray-200 leading-relaxed whitespace-pre-wrap">
            {aiExplanation}
          </div>
        </motion.div>
      )}

      {/* Quiz */}
      {showQuiz && quizQuestions.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex-1 overflow-auto space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white">Quiz ({quizQuestions.length} questions)</span>
            <button onClick={() => setShowQuiz(false)} className="text-xs text-gray-500 hover:text-white">
              ← Back to explanation
            </button>
          </div>
          {quizQuestions.map((q: any, i: number) => (
            <div key={i} className="glass-panel p-4 space-y-3">
              <p className="text-sm font-medium text-white">
                <span className="text-primary-400 mr-2">Q{i + 1}.</span>{q.question}
              </p>
              <div className="space-y-2">
                {q.options?.map((opt: string, j: number) => {
                  const letter = opt[0]
                  const isSelected = selectedAnswers[i] === letter
                  const isCorrect = letter === q.answer
                  const isRevealed = i in selectedAnswers
                  return (
                    <button
                      key={j}
                      onClick={() => !isRevealed && setSelectedAnswers(a => ({ ...a, [i]: letter }))}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-all ${
                        isRevealed
                          ? isCorrect
                            ? 'bg-green-500 bg-opacity-20 border border-green-500 border-opacity-40 text-green-300'
                            : isSelected
                              ? 'bg-red-500 bg-opacity-20 border border-red-500 border-opacity-40 text-red-300'
                              : 'bg-surface-700 text-gray-500'
                          : 'bg-surface-700 hover:bg-surface-600 text-gray-300 border border-transparent hover:border-primary-500'
                      }`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
              {i in selectedAnswers && q.explanation && (
                <p className="text-xs text-gray-400 bg-surface-700 rounded-lg p-2 mt-2">
                  💡 {q.explanation}
                </p>
              )}
            </div>
          ))}
        </motion.div>
      )}

      {!aiExplanation && !showQuiz && (
        <div className="flex-1 flex flex-col items-center justify-center text-gray-500 gap-3">
          <div className="text-4xl opacity-30">🤖</div>
          <p className="text-sm">Select a level and click Explain Code</p>
        </div>
      )}
    </div>
  )
}
