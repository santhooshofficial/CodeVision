import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import api from '../utils/api'

export interface ExecutionStep {
  line: number
  event: string
  variables: Record<string, string>
  call_stack: Array<{ function: string; line: number }>
  memory_map: Array<{ address: string; variable: string; value: string }>
}

interface ComplexityInfo {
  time_complexity: string
  space_complexity: string
  time_explanation: string
  space_explanation: string
  loop_depth: number
  has_recursion: boolean
}

interface ExecutionState {
  isRunning: boolean
  output: string
  error: string
  steps: ExecutionStep[]
  variables: Array<Record<string, string>>
  callStack: Array<Array<{ function: string; line: number }>>
  memoryMap: Array<Array<{ address: string; variable: string; value: string }>>
  complexity: ComplexityInfo | null
  currentStep: number
  isPlaying: boolean
  executionId: number | null
  playbackSpeed: number
  mermaidChart: string
  aiExplanation: string
  aiLevel: 'beginner' | 'intermediate' | 'expert'
  isExplaining: boolean
  quizQuestions: any[]
  isGeneratingQuiz: boolean
}

const initialState: ExecutionState = {
  isRunning: false,
  output: '',
  error: '',
  steps: [],
  variables: [],
  callStack: [],
  memoryMap: [],
  complexity: null,
  currentStep: -1,
  isPlaying: false,
  executionId: null,
  playbackSpeed: 1000,
  mermaidChart: '',
  aiExplanation: '',
  aiLevel: 'beginner',
  isExplaining: false,
  quizQuestions: [],
  isGeneratingQuiz: false,
}

export const runCode = createAsyncThunk(
  'execution/runCode',
  async (payload: { code: string; language: string; stdin?: string; project_id?: number }, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/execute', payload)
      return data
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || 'Execution failed')
    }
  }
)

export const generateFlowchart = createAsyncThunk(
  'execution/generateFlowchart',
  async (payload: { code: string; language: string }) => {
    const { data } = await api.post('/flowchart', payload)
    return data.mermaid
  }
)

export const explainCode = createAsyncThunk(
  'execution/explainCode',
  async (payload: { code: string; language: string; level: string }) => {
    const { data } = await api.post('/ai/explain', payload)
    return data.explanation
  }
)

export const generateQuiz = createAsyncThunk(
  'execution/generateQuiz',
  async (payload: { code: string; language: string }) => {
    const { data } = await api.post('/ai/quiz', payload)
    return data.questions
  }
)

const executionSlice = createSlice({
  name: 'execution',
  initialState,
  reducers: {
    setCurrentStep(state, action: PayloadAction<number>) {
      state.currentStep = action.payload
    },
    nextStep(state) {
      if (state.currentStep < state.steps.length - 1) {
        state.currentStep += 1
      }
    },
    prevStep(state) {
      if (state.currentStep > 0) {
        state.currentStep -= 1
      }
    },
    setIsPlaying(state, action: PayloadAction<boolean>) {
      state.isPlaying = action.payload
    },
    setPlaybackSpeed(state, action: PayloadAction<number>) {
      state.playbackSpeed = action.payload
    },
    setAiLevel(state, action: PayloadAction<'beginner' | 'intermediate' | 'expert'>) {
      state.aiLevel = action.payload
    },
    resetExecution(state) {
      state.currentStep = -1
      state.isPlaying = false
    },
    clearOutput(state) {
      state.output = ''
      state.error = ''
      state.steps = []
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(runCode.pending, (state) => {
        state.isRunning = true
        state.output = ''
        state.error = ''
        state.currentStep = -1
      })
      .addCase(runCode.fulfilled, (state, action) => {
        state.isRunning = false
        state.output = action.payload.output
        state.error = action.payload.error
        state.steps = action.payload.steps || []
        state.variables = action.payload.variables || []
        state.callStack = action.payload.call_stack || []
        state.memoryMap = action.payload.memory_map || []
        state.complexity = action.payload.complexity
        state.executionId = action.payload.execution_id
        if (state.steps.length > 0) state.currentStep = 0
      })
      .addCase(runCode.rejected, (state, action) => {
        state.isRunning = false
        state.error = action.payload as string
      })
      .addCase(generateFlowchart.fulfilled, (state, action) => {
        state.mermaidChart = action.payload
      })
      .addCase(explainCode.pending, (state) => { state.isExplaining = true })
      .addCase(explainCode.fulfilled, (state, action) => {
        state.isExplaining = false
        state.aiExplanation = action.payload
      })
      .addCase(explainCode.rejected, (state) => { state.isExplaining = false })
      .addCase(generateQuiz.pending, (state) => { state.isGeneratingQuiz = true })
      .addCase(generateQuiz.fulfilled, (state, action) => {
        state.isGeneratingQuiz = false
        state.quizQuestions = action.payload
      })
      .addCase(generateQuiz.rejected, (state) => { state.isGeneratingQuiz = false })
  },
})

export const {
  setCurrentStep, nextStep, prevStep, setIsPlaying, setPlaybackSpeed,
  setAiLevel, resetExecution, clearOutput,
} = executionSlice.actions
export default executionSlice.reducer
