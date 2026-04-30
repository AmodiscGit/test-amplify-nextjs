import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

// Use 'rtu' prefix for action types; middleware updated accordingly
const reducerName = 'rtu'

// RTU / Emission handling thunks
export const processLocalEmit = createAsyncThunk(`${reducerName}/processLocalEmit`, async params => {})

export const processRemoteEmit = createAsyncThunk(`${reducerName}/processRemoteEmit`, async params => {})

export const imWatching = createAsyncThunk(`${reducerName}/imWatching`, async params => {})

export const imLeaving = createAsyncThunk(`${reducerName}/imLeaving`, async params => {})

export const addWatcher = createAsyncThunk(`${reducerName}/addWatcher`, async params => {})

export const removeWatcher = createAsyncThunk(`${reducerName}/removeWatcher`, async params => {})

export const pingWatchers = createAsyncThunk(`${reducerName}/pingWatchers`, async params => {})

// Minimal RTU reducer for state like lastEmit, watchers, and connection status
const initialState = {
  lastEmit: null, // { origin: 'local'|'remote', obId, vid, nameSpace, eventType, at }
  watchersByObId: {}, // { [obId]: Array<{ id, name, timeStamp }> }
  connection: 'connected' // 'connected' | 'connecting' | 'disconnected'
}

export const rtu = createSlice({
  name: 'rtu',
  initialState,
  reducers: {
    setLastEmit: (state, action) => {
      state.lastEmit = action.payload || null
    },
    setConnectionStatus: (state, action) => {
      const status = action?.payload
      if (status === 'connected' || status === 'connecting' || status === 'disconnected') {
        state.connection = status
      }
    },
    setWatchers: (state, action) => {
      const obId = action?.payload?.obId
      const users = action?.payload?.users || []
      if (obId) state.watchersByObId[obId] = Array.isArray(users) ? users : []
    },
    addWatcherState: (state, action) => {
      const obId = action?.payload?.obId
      const user = action?.payload?.user
      if (!obId || !user || !user.id) return
      const arr = state.watchersByObId[obId] || (state.watchersByObId[obId] = [])
      if (!arr.some(u => u.id === user.id)) arr.push(user)
    },
    removeWatcherState: (state, action) => {
      const obId = action?.payload?.obId
      const userId = action?.payload?.userId
      if (!obId || !userId) return
      const arr = state.watchersByObId[obId]
      if (!Array.isArray(arr)) return
      const idx = arr.findIndex(u => u.id === userId)
      if (idx > -1) arr.splice(idx, 1)
    }
  }
})

export const { setLastEmit, setConnectionStatus, setWatchers, addWatcherState, removeWatcherState } = rtu.actions

export default rtu.reducer

// Selectors
export const selectWatchersByObId = (state, obId) => {
  try {
    return state?.rtu?.watchersByObId?.[obId] || []
  } catch {
    return []
  }
}
