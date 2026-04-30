import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit'
import { emitterWorkerServiceInst } from 'src/s48/Core/s48WorkerServices/workerServices'
import { getMainNavigation } from 'src/s48/Admin/s48MainNav/AppModules'
import chalk from 'chalk'

const reducerName = 'appGlobal'

const enableLogging = false
const enableDebugLogging = false
const enableVerboseLogging = true

const log = (message, object) => {
  if (enableLogging === true) {
    console.log(`GLOBAL STORE: ${message}`, object)
  }
}

const logv = (message, object) => {
  if (enableVerboseLogging === true) {
    console.log(chalk.black.bgCyanBright(`GLOBAL STORE VERBOSE: ${message}`), object)
  }
}

const logd = (message, object) => {
  if (enableDebugLogging === true) {
    console.log(chalk.black.bgCyanBright(`GLOBAL STORE DEBUG: ${message}`), object)
  }
}

const loge = (message, object) => {
  console.error(`GLOBAL STORE ERROR: ${message}`, object)
}

// Thunk to set navigation data
export const setAppNav = createAsyncThunk('appGlobal/setAppNav', async (params, { getState }) => {
  try {
    const state = getState()
    const globalState = state.global
    if (!globalState.appNav || globalState.appNav.length === 0) {
      return {
        data: params.data
      }
    }
  } catch (error) {
    loge('Error in setAppNav', error.message)
  }
})

// Thunk to get navigation data
export const getAppNav = createAsyncThunk('appGlobal/getAppNav', async (params, { getState }) => {
  try {
    const state = getState()
    const globalState = state.global
    logd('Loading nav')
    if (!globalState.appNav || globalState.appNav.length === 0 || params.forceRefresh) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn(
          '[DEPRECATED] global.getAppNav -> AppModules.getMainNavigation. Prefer useMainNav hook for reactive nav.'
        )
      }
      const tempAppNav = await getMainNavigation()
      //logd('Fetched Navigation Array', tempAppNav)
      return {
        data: tempAppNav
      }
    } else {
      logd('Navigation already exists in state')
    }
  } catch (error) {
    loge('Error in getAppNav', error.message)
  }
})

// Other thunks (placeholder)
export const openWindow = createAsyncThunk(`${reducerName}/openWindow`, async params => {})

export const minimizeWindow = createAsyncThunk(`${reducerName}/minimizeWindow`, async params => {}) //windowsMid

export const setWindowTitle = createAsyncThunk(`${reducerName}/setWindowTitle`, async params => {}) //windowsMid

export const restoreWindow = createAsyncThunk(`${reducerName}/restoreWindow`, async params => {}) //windowsMid

export const closeWindow = createAsyncThunk(`${reducerName}/closeWindow`, async params => {}) //windowsMid

export const focusWindow = createAsyncThunk(`${reducerName}/focusWindow`, async params => {}) //windowsMid

export const handleDynamicAction = createAsyncThunk(`${reducerName}/handleDynamicAction`, async params => {}) //dynamicActionsMid

export const setTab = createAsyncThunk(`${reducerName}/setTab`, async params => {}) //NOT IMPLEMENTED

// Thunk for logging
export const writeToLog = createAsyncThunk('appGlobal/writeToLog', async params => {
  try {
    console.log('appGlobal/writeToLog')
    return {
      data: 'OK'
    }
  } catch (error) {
    loge('Error in writeToLog', error.message)
  }
})

export const emitApplicationEvent = createAsyncThunk('appGlobal/emitApplicationEvent', async params => {
  try {
    //console.log('appGlobal/emitApplicationEvent')
    emitterWorkerServiceInst.emitLocalAppEvent(params.message, params.target, params.data)
    return {
      data: 'OK'
    }
  } catch (error) {
    loge('Error in emitApplicationEvent', error.message)
  }
})

// Create the appGlobal slice
export const appGlobal = createSlice({
  name: 'appGlobal',
  initialState: {
    appIcon: 'eos-icons:loading',
    appTitle: '...',
    appNav: [], // Set to an empty array instead of null for easier iteration
    windows: [],
    windowsZIndex: 1000000,
    devMode: false,
    lookupLists: {},
    windowProperties: {}
  },
  reducers: {
    setTitle: (state, action) => {
      state.appTitle = action.payload
    },
    setIcon: (state, action) => {
      state.appIcon = action.payload
    },
    setDevModeOn: state => {
      state.devMode = true
    },
    setDevModeOff: state => {
      state.devMode = false
    },
    setWindowsArrayState: (state, action) => {
      state.windows = action.payload.data
    },
    setWindowsZIndexState: (state, action) => {
      state.windowsZIndex = action.payload.data //GLOBAL STATE TO HOLD THE CURRETN TOP ZINDEX
    },
    incrementWindowsZIndexState: state => {
      state.windowsZIndex += 1
    },
    setfocusedWindowIdState: (state, action) => {
      //console.log('setfocusedWindowIdState', action.payload)
      state.focusedWindowId = action.payload?.data ?? action.payload?.id //GLOBAL STATE TO HOLD THE CURRENTLY FOCUSED WINDOW
    },
    setGlobalSearchValue: (state, action) => {
      state.globalSearchValue = action.payload?.data
    },
    setWindowTab: (state, action) => {
      //console.log('setfocusedWindowIdState', action.payload)
      const winId = action.payload.winId
      const tabId = action.payload.tabId
      const value = action.payload.value
      const windowIndex = state.windows.findIndex(win => win.id === winId)
      if (windowIndex !== -1) {
        state.windows[windowIndex] = {
          ...state.windows[windowIndex],
          tabs: {
            ...state.windows[windowIndex].tabs,
            [tabId]: value
          }
        }
      }
      //state.focusedWindowId = action.payload?.data ?? action.payload?.id
    },
    setWindowInstanceProperty: (state, action) => {
      //helper to store ephemeral data in the window state
      //NOTE: this is NOT held in the window manager array state
      logd('setWindowInstanceProperty', action.payload)
      try {
        const winId = action.payload?.windowId ?? action.payload.winId
        const key = action.payload.key
        const data = action.payload?.data
        if (!winId) {
          throw new Error('Missing required parameter winId for setWindowInstanceProperty')
        }
        if (!key) {
          throw new Error('Missing required parameter key for setWindowInstanceProperty')
        }
        // if (!data) {
        //   throw new Error('Missing required parameters data setWindowInstanceProperty')
        // }

        if (!state.windowProperties[winId]) {
          state.windowProperties[winId] = {}
        }
        state.windowProperties[winId][key] = data
      } catch (error) {
        loge('Error in global reddux, setWindowInstanceProperty', error.message)
      }
    },
    clearWindowCustomProperty: (state, action) => {
      logd('clearWindowCustomProperty', action.payload)
      logd('clearWindowCustomProperty state before clear', state.windowProperties)
      const key = action.payload.key
      delete state.windowProperties[key]
    }
  },
  extraReducers: builder => {
    builder
      .addCase(getAppNav.fulfilled, (state, action) => {
        if (action.payload?.data) {
          state.appNav = action.payload.data
        }
      })
      .addCase(setAppNav.fulfilled, (state, action) => {
        if (action.payload?.data) {
          state.appNav = action.payload.data
        }
      })
      .addCase(writeToLog.fulfilled, (state, action) => {
        log('Log action fulfilled', action.payload)
      })
  }
})

export const {
  setIcon,
  setTitle,
  setDevModeOn,
  setDevModeOff,
  setGlobalSearchValue,
  setWindowTab,
  setWindowsArrayState,
  setWindowsZIndexState,
  setfocusedWindowIdState,
  incrementWindowsZIndexState,
  setWindowInstanceProperty,
  clearWindowCustomProperty
} = appGlobal.actions

const globState = state => state.global

export const devModeSelector = createSelector([globState], global => global.devMode ?? false)

export const windowsSelector = createSelector([globState], global => global.windows ?? [])

// Update windowInstancePropertiesSelector to return a selector function directly
// If the propName is not passed in it will show all the properties for the window
export const windowInstancePropertiesSelector = (winId, propName) => state => {
  try {
    const global = state.global
    if (!global.windowProperties || !global.windowProperties[winId]) {
      return null
    }
    if (propName) {
      const val = global.windowProperties[winId][propName]
      return typeof val === 'undefined' ? null : val
    } else {
      return global.windowProperties[winId]
    }
  } catch (error) {
    loge(`Error with windowInstancePropertiesSelector`, error.message)
  }
}

// Hook for windowInstancePropertiesSelector
// export const useWindowInstanceProperties = (winId, propName) => {
//   return useSelector(state => windowInstancePropertiesSelector(winId, propName)(state))
// }

export default appGlobal.reducer
