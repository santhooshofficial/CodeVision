import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export type Language =
  | 'python' | 'javascript' | 'typescript' | 'c' | 'cpp'
  | 'java' | 'csharp' | 'php' | 'go' | 'rust' | 'kotlin' | 'swift'

interface EditorState {
  code: string
  language: Language
  theme: 'vs-dark' | 'light'
  fontSize: number
  currentProjectId: number | null
  projectName: string
  stdin: string
}

const SAMPLE_CODE = `# CodeVision AI — Sample Code
# Click "Run" to see step-by-step execution!

def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

def fibonacci(n):
    if n <= 1:
        return n
    a, b = 0, 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b

# Main execution
numbers = [1, 2, 3, 4, 5]
results = []

for num in numbers:
    fact = factorial(num)
    fib = fibonacci(num)
    results.append((num, fact, fib))
    print(f"n={num}: factorial={fact}, fibonacci={fib}")

print("\\nAll results:", results)
`

const initialState: EditorState = {
  code: SAMPLE_CODE,
  language: 'python',
  theme: 'vs-dark',
  fontSize: 14,
  currentProjectId: null,
  projectName: 'My Project',
  stdin: '',
}

const editorSlice = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    setCode(state, action: PayloadAction<string>) {
      state.code = action.payload
    },
    setLanguage(state, action: PayloadAction<Language>) {
      state.language = action.payload
    },
    setTheme(state, action: PayloadAction<'vs-dark' | 'light'>) {
      state.theme = action.payload
    },
    setFontSize(state, action: PayloadAction<number>) {
      state.fontSize = action.payload
    },
    setProjectId(state, action: PayloadAction<number | null>) {
      state.currentProjectId = action.payload
    },
    setProjectName(state, action: PayloadAction<string>) {
      state.projectName = action.payload
    },
    setStdin(state, action: PayloadAction<string>) {
      state.stdin = action.payload
    },
  },
})

export const { setCode, setLanguage, setTheme, setFontSize, setProjectId, setProjectName, setStdin } = editorSlice.actions
export default editorSlice.reducer
