import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export type ActivePanel =
  | 'output' | 'table' | 'notebook' | 'variables' | 'callstack' | 'memory'
  | 'flowchart' | 'ai' | 'complexity' | 'quiz' | 'timeline'

interface UIState {
  activePanel: ActivePanel
  sidebarOpen: boolean
  rightPanelWidth: number
  notifications: Array<{ id: string; message: string; type: 'success' | 'error' | 'info' }>
  activeTab: 'editor' | 'algorithm' | 'learning' | 'debug'
}

const initialState: UIState = {
  activePanel: 'output',
  sidebarOpen: true,
  rightPanelWidth: 400,
  notifications: [],
  activeTab: 'editor',
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setActivePanel(state, action: PayloadAction<ActivePanel>) {
      state.activePanel = action.payload
    },
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen
    },
    addNotification(state, action: PayloadAction<{ message: string; type: 'success' | 'error' | 'info' }>) {
      state.notifications.push({
        id: Date.now().toString(),
        ...action.payload,
      })
    },
    removeNotification(state, action: PayloadAction<string>) {
      state.notifications = state.notifications.filter(n => n.id !== action.payload)
    },
    setActiveTab(state, action: PayloadAction<UIState['activeTab']>) {
      state.activeTab = action.payload
    },
  },
})

export const { setActivePanel, toggleSidebar, addNotification, removeNotification, setActiveTab } = uiSlice.actions
export default uiSlice.reducer
