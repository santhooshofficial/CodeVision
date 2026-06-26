import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import editorReducer from './editorSlice'
import executionReducer from './executionSlice'
import uiReducer from './uiSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    editor: editorReducer,
    execution: executionReducer,
    ui: uiReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
