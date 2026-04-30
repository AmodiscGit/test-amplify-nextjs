import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { LoggingClass } from './common/LoggingClass'
import chalk from 'chalk'

const reducerName = 'window'

const enableLogging = true
const enableDebugLogging = false
const enableVerboseLogging = false

const log = new LoggingClass({
  prefix: 'WINDOW',
  textColor: chalk.black,
  bgColor: chalk.bgBlueBright,
  enableLogging,
  enableVerboseLogging,
  enableDebugLogging
})

export const openWindow = createAsyncThunk(`${reducerName}/openWindow`, async params => {}) //windowsMid

export const minimizeWindow = createAsyncThunk(`${reducerName}/minimizeWindow`, async params => {}) //windowsMid

export const setWindowTitle = createAsyncThunk(`${reducerName}/setWindowTitle`, async params => {}) //windowsMid

export const restoreWindow = createAsyncThunk(`${reducerName}/restoreWindow`, async params => {}) //windowsMid

export const closeWindow = createAsyncThunk(`${reducerName}/closeWindow`, async params => {}) //windowsMid

export const focusWindow = createAsyncThunk(`${reducerName}/focusWindow`, async params => {}) //windowsMid

export const window = createSlice({
  name: 'window',
  initialState: {
    windows: {},
    windowManagerState: {}, //used for general window manager state.. isMinimided,
    windowTabs: {},
    focusedWindowId: null,
    windowsZIndex: 1000000,
    windowProperties: {}
  },
  reducers: {
    setWindowManagerStateItem: (state, action) => {
      const { id, data } = action.payload
      state.windowManagerState[id] = data
    },
    setWindowTabStateItem: (state, action) => {
      const { id, tab } = action.payload
      state.windowTabs[id] = tab
    },
    setWindowsZIndexState: (state, action) => {
      state.windowsZIndex = action.payload
    },
    incrementWindowsZIndexState: state => {
      state.windowsZIndex += 1
    },
    setfocusedWindowIdState: (state, action) => {
      state.focusedWindowId = action.payload
    },
    setWindowPropertyState: (state, action) => {
      const { id, key, value } = action.payload
      state.windowProperties[id] ??= {} //creates the property if it doesn't exist
      state.windowProperties[id][key] = value
    },
    clearWindowPropertyState: (state, action) => {
      const { id, key } = action.payload
      if (state.windowProperties[id][key]) {
        delete state.windowProperties
      }
    }
  },
  extraReducers: builder => {}
})

export const {
  setWindowDisplayStateItem,
  setWindowTabStateItem,
  setWindowsZIndexState,
  setfocusedWindowIdState,
  incrementWindowsZIndexState,
  setWindowPropertyState,
  clearWindowPropertyState
} = window.actions

export default window.reducer
