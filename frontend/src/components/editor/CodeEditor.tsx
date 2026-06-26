import React from 'react'
import Editor, { OnMount } from '@monaco-editor/react'
import { useDispatch, useSelector } from 'react-redux'
import { RootState } from '../../store'
import { setCode } from '../../store/editorSlice'

interface Props {
  highlightLine?: number
}

export default function CodeEditor({ highlightLine = -1 }: Props) {
  const dispatch = useDispatch()
  const { code, language, theme, fontSize } = useSelector((s: RootState) => s.editor)
  const editorRef = React.useRef<any>(null)
  const decorationsRef = React.useRef<string[]>([])

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor

    // Custom theme
    monaco.editor.defineTheme('codevision-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'a78bfa' },
        { token: 'string', foreground: '34d399' },
        { token: 'number', foreground: 'fbbf24' },
        { token: 'function', foreground: '60a5fa' },
      ],
      colors: {
        'editor.background': '#0f0f17',
        'editor.foreground': '#e2e8f0',
        'editorLineNumber.foreground': '#4b5563',
        'editorLineNumber.activeForeground': '#818cf8',
        'editor.selectionBackground': '#6366f140',
        'editor.lineHighlightBackground': '#1e293b',
        'editorCursor.foreground': '#6366f1',
      },
    })
    monaco.editor.setTheme('codevision-dark')
  }

  // Highlight current execution line
  React.useEffect(() => {
    const editor = editorRef.current
    if (!editor || highlightLine < 1) return

    const monaco = (window as any).monaco
    if (!monaco) return

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, [
      {
        range: new monaco.Range(highlightLine, 1, highlightLine, 1),
        options: {
          isWholeLine: true,
          className: 'highlight-line',
          glyphMarginClassName: 'execution-glyph',
          overviewRuler: { color: '#6366f1', position: 1 },
        },
      },
    ])

    editor.revealLineInCenter(highlightLine)
  }, [highlightLine])

  const monacoLang: Record<string, string> = {
    python: 'python',
    javascript: 'javascript',
    typescript: 'typescript',
    c: 'c',
    cpp: 'cpp',
    java: 'java',
    csharp: 'csharp',
    php: 'php',
    go: 'go',
    rust: 'rust',
    kotlin: 'kotlin',
    swift: 'swift',
  }

  return (
    <Editor
      height="100%"
      language={monacoLang[language] || 'python'}
      value={code}
      onMount={handleMount}
      onChange={(val) => dispatch(setCode(val || ''))}
      options={{
        fontSize,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        lineNumbers: 'on',
        renderLineHighlight: 'line',
        cursorBlinking: 'smooth',
        smoothScrolling: true,
        contextmenu: false,
        fontFamily: '"JetBrains Mono", "Fira Code", monospace',
        fontLigatures: true,
        padding: { top: 12, bottom: 12 },
        glyphMargin: true,
        folding: true,
        bracketPairColorization: { enabled: true },
        suggest: { showKeywords: true },
      }}
    />
  )
}
