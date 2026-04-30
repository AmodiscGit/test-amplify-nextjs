import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { LoggingClass } from './common/LoggingClass'
import chalk from 'chalk'

const reducerName = 'windowmamager'

const enableLogging = false
const enableDebugLogging = false
const enableVerboseLogging = false

const log = new LoggingClass({
  prefix: 's48Store/windowmanager',
  textColor: chalk.whiteBright,
  bgColor: chalk.bgBlueBright,
  enableLogging,
  enableVerboseLogging,
  enableDebugLogging
})

//Reponsible for handling the macro window state... such as minimised, maximised, etc

export const openWindow = createAsyncThunk(`${reducerName}/openWindow`, async (params, { getState }) => {
  //only opens a window. the retrieval of the object will occur in teh window with useObject
  try {
    log.debug('openWindow', params)
    const state = getState().windowmanager
    const windowManagerState = state.windowManagerState
    const newZIndex = state.globalZIndex + 2
    const obId = params?.obId ?? params?.id
    const props = params?.props
    const title = params?.title

    let winManageObj = {}

    if (!windowManagerState[obId]) {
      winManageObj = {
        //object by windowId
        id: obId,
        obId: obId,
        nameSpace: null,
        icon: null,
        isMinimized: false,
        open: true,
        windowType: 'object',
        position: { x: 783, y: 91 },
        props: props, //used to perform something on the window when it opens
        id: obId,
        zIndex: newZIndex,
        title: title ?? `Loading...`,
        icon: 'svg-spinners:180-ring',
        processingMessage: null,
        processingSeverity: 'info'
      }
    } else {
      winManageObj = {
        ...windowManagerState[obId],
        open: true,
        zIndex: newZIndex,
        isMinimized: false,
        processingMessage: null
      }
    }

    return { id: obId, data: winManageObj, globalZIndex: newZIndex }
  } catch (error) {
    log.error('openWindow thunker error', error.message)
  }
})

// export const openItemTickets = createAsyncThunk(`${reducerName}/openItemTickets`, async (params, { getState }) => {
//   try {
//     log.debug('openItemTickets', params)
//     const state = getState().windowmanager
//     const windowManagerState = state.windowManagerState
//     const newZIndex = state.globalZIndex + 2
//     const obId = params?.obId ?? params?.id
//     const props = params?.props
//     const title = params?.title

//     let winManageObj = {}

//     if (!windowManagerState[obId]) {
//       winManageObj = {
//         id: obId,
//         obId: obId,
//         nameSpace: null,
//         icon: null,
//         isMinimized: false,
//         open: true,
//         windowType: 'object',
//         position: { x: 783, y: 91 },
//         size: { width: 800, height: 600 },
//         props: props,
//         zIndex: newZIndex,
//         title: title ?? `Loading...`,
//         icon: 'svg-spinners:180-ring',
//         processingMessage: null,
//         processingSeverity: 'info'
//       }
//     } else {
//       winManageObj = {
//         ...windowManagerState[obId],
//         open: true,
//         zIndex: newZIndex,
//         isMinimized: false,
//         processingMessage: null
//       }
//     }

//     return { id: obId, data: winManageObj, globalZIndex: newZIndex }
//   } catch (error) {
//     log.error('openItemTickets thunker error', error.message)
//   }
// })

export const closeWindow = createAsyncThunk(`${reducerName}/closeWindow`, async (params, { getState }) => {
  try {
    log.debug('closeWindow', params)
    const windowManagerState = getState().windowmanager.windowManagerState
    const obId = params?.obId ?? params?.id ?? params?.winId

    if (!windowManagerState[obId]) {
      log.debug(`closeWindow: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }

    let updatedWindow
    if (windowManagerState[obId].pinned === true) {
      updatedWindow = {
        ...windowManagerState[obId],
        isMinimized: true,
        open: true
      }
    } else {
      updatedWindow = {
        ...windowManagerState[obId],
        open: false
      }
    }

    log.debug('closeWindow resolved', updatedWindow)
    return { id: obId, data: updatedWindow }
  } catch (error) {
    log.error('closeWindow thunker error', error.message)
  }
})

export const maximizeWindow = createAsyncThunk(`${reducerName}/maximizeWindow`, async (params, { getState }) => {
  try {
    log.debug('maximizeWindow start', params)
    const windowManagerState = getState().windowmanager.windowManagerState
    const obId = params?.obId ?? params?.id ?? params?.winId

    if (!windowManagerState[obId]) {
      log.debug(`maximizeWindow: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }

    const updatedWindow = {
      ...windowManagerState[obId],
      isMaximized: true,
      open: true
    }

    log.debug('maximizeWindow resolved', updatedWindow)

    return { id: obId, data: updatedWindow }
  } catch (error) {
    log.error('maximizeWindow thunker error', error.message)
  }
})

export const unMaximizeWindow = createAsyncThunk(`${reducerName}/unMaximizeWindow`, async (params, { getState }) => {
  try {
    log.debug('unMaximizeWindow start', params)
    const windowManagerState = getState().windowmanager.windowManagerState
    const obId = params?.obId ?? params?.id ?? params?.winId

    if (!windowManagerState[obId]) {
      log.debug(`unMaximizeWindow: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }

    const updatedWindow = {
      ...windowManagerState[obId],
      isMaximized: false,
      open: true
    }

    log.debug('unMaximizeWindow resolved', updatedWindow)

    return { id: obId, data: updatedWindow }
  } catch (error) {
    log.error('unMaximizeWindow thunker error', error.message)
  }
})

export const minimizeWindow = createAsyncThunk(`${reducerName}/minimizeWindow`, async (params, { getState }) => {
  try {
    log.debug('minimizeWindow start', params)
    const windowManagerState = getState().windowmanager.windowManagerState
    const obId = params?.obId ?? params?.id ?? params?.winId

    if (!windowManagerState[obId]) {
      log.debug(`minimizeWindow: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }

    const updatedWindow = {
      ...windowManagerState[obId],
      isMinimized: true,
      open: true
    }

    log.debug('minimizeWindow resolved', updatedWindow)

    return { id: obId, data: updatedWindow }
  } catch (error) {
    log.error('minimizeWindow thunker error', error.message)
  }
})

export const setPinned = createAsyncThunk(`${reducerName}/setPinned`, async (params, { getState }) => {
  try {
    log.debug('setPinned start', params)
    const windowManagerState = getState().windowmanager.windowManagerState
    const obId = params?.obId ?? params?.id ?? params?.winId
    if (!windowManagerState[obId]) {
      log.debug(`setPinned: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }

    const updatedWindow = {
      ...windowManagerState[obId],
      pinned: !windowManagerState[obId].pinned // Toggle pinned state if data is not provided
    }
    log.debug('setPinned resolved', updatedWindow)
    return { id: obId, data: updatedWindow }
  } catch (error) {
    log.error('setPinned thunker error', error.message)
  }
})

export const restoreWindow = createAsyncThunk(`${reducerName}/restoreWindow`, async (params, { getState }) => {
  try {
    log.debug('restoreWindow start', params)
    const state = getState().windowmanager
    const windowManagerState = state.windowManagerState
    const newZIndex = state.globalZIndex + 2
    const obId = params?.obId ?? params?.id ?? params?.winId

    if (!windowManagerState[obId]) {
      log.debug(`restoreWindow: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }

    const updatedWindow = {
      ...windowManagerState[obId],
      zIndex: newZIndex,
      isMinimized: false,
      open: true
    }

    log.debug('restoreWindow resolved', updatedWindow)

    return { id: obId, data: updatedWindow, globalZIndex: newZIndex }
  } catch (error) {
    log.error('restoreWindow thunker error', error.message)
  }
})

export const focusWindow = createAsyncThunk(`${reducerName}/focusWindow`, async (params, { getState }) => {
  try {
    log.debug('focusWindow start', params)
    const state = getState().windowmanager
    const windowManagerState = state.windowManagerState
    const newZIndex = state.globalZIndex + 2
    const obId = params?.obId ?? params?.id ?? params?.winId

    if (!obId) {
      return
    }

    log.debug('focusWindow newZIndex', newZIndex)

    if (!windowManagerState[obId]) {
      log.debug(`focusWindow: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }

    if (state?.focusedWindowId === obId) {
      return
    }

    const updatedWindow = {
      ...windowManagerState[obId],
      zIndex: newZIndex,
      isMinimized: false
    }

    log.debug('focusWindow resolved', updatedWindow)

    return { id: obId, data: updatedWindow, globalZIndex: newZIndex }
  } catch (error) {
    log.error('focusWindow thunker error', error.message)
  }
})

export const minimizeAll = createAsyncThunk(`${reducerName}/minimiseAll`, async (params, { getState }) => {
  try {
    log.debug('>>>>> minimiseAll start')
    const state = getState()
    const wmState = state.windowmanager.windowManagerState
    const updatedWindows = {}

    Object.keys(wmState).forEach(id => {
      updatedWindows[id] = {
        ...wmState[id],
        isMinimized: true
      }
    })
    log.debug('minimiseAll updatedWindows', updatedWindows)
    // Return an object containing all the updated windows.
    return { data: updatedWindows }
  } catch (error) {
    log.error('minimiseAll thunker error', error.message)
  }
})

export const openGroup = createAsyncThunk(`${reducerName}/openGroup`, async (params, { getState }) => {
  try {
    log.debug('>>>>> openGroup start')
    const state = getState()
    const wmState = state.windowmanager.windowManagerState
    const updatedWindows = {}
    const group = params?.group //this is an array of ids

    // Un-minimize windows whose id is in the group, minimize all others
    const groupIds = Array.isArray(group) ? group.map(item => item.id) : []
    Object.keys(wmState).forEach(id => {
      updatedWindows[id] = {
        ...wmState[id],
        isMinimized: !groupIds.includes(id)
      }
    })

    log.debug('openGroup updatedWindows', updatedWindows)
    // Return an object containing all the updated windows.
    return { data: updatedWindows }
  } catch (error) {
    log.error('openGroup thunker error', error.message)
  }
})

export const minimizeGroup = createAsyncThunk(`${reducerName}/minimizeGroup`, async (params, { getState }) => {
  try {
    const state = getState()
    const wmState = state.windowmanager.windowManagerState
    const updatedWindows = {}
    const group = params?.group //this is an array of ids
    //log.debug('>>>>> minimizeGroup start', group)
    // Un-minimize windows whose id is in the group, minimize all others
    const groupIds = Array.isArray(group) ? group.map(item => item.id) : []
    //log.debug('>>>>> minimizeGroup groupIds', groupIds)
    Object.keys(wmState).forEach(id => {
      updatedWindows[id] = {
        ...wmState[id],
        isMinimized: groupIds.includes(id)
      }
    })

    //log.debug('>>>>> minimizeGroup updatedWindows', updatedWindows)
    // Return an object containing all the updated windows.
    return { data: updatedWindows }
  } catch (error) {
    log.error('minimizeGroup thunker error', error.message)
  }
})

export const closeGroup = createAsyncThunk(`${reducerName}/closeGroup`, async (params, { getState }) => {
  try {
    const state = getState()
    const wmState = state.windowmanager.windowManagerState
    const updatedWindows = {}
    const group = params?.group //this is an array of ids
    log.debug('>>>>> closeGroup start', group)
    // Un-minimize windows whose id is in the group, minimize all others
    const groupIds = Array.isArray(group) ? group.map(item => item.id) : []
    log.debug('>>>>> closeGroup groupIds', groupIds)
    Object.keys(wmState).forEach(id => {
      if (groupIds.includes(id)) {
        updatedWindows[id] = {
          ...wmState[id],
          open: false
        }
      } else {
        updatedWindows[id] = { ...wmState[id] }
      }
    })

    log.debug('>>>>> closeGroup updatedWindows', updatedWindows)
    // Return an object containing all the updated windows.
    return { data: updatedWindows }
  } catch (error) {
    log.error('closeGroup thunker error', error.message)
  }
})

export const minimizeOthers = createAsyncThunk(`${reducerName}/minimizeOthers`, async (params, { getState }) => {
  try {
    console.log(`minimizeOthers params`, params)
    log.debug('minimizeOthers start')
    const state = getState()
    const wmState = state.windowmanager.windowManagerState
    const updatedWindows = {}
    const obId = params?.obId ?? params?.id ?? params?.winId

    Object.keys(wmState).forEach(id => {
      updatedWindows[id] = {
        ...wmState[id],
        isMinimized: id !== obId // Only minimize if the id does not match the one passed in
      }
    })
    //log.debug('minimiseAll updatedWindows', updatedWindows)
    // Return an object containing all the updated windows.
    return { data: updatedWindows }
  } catch (error) {
    log.error('minimizeOthers thunker error', error.message)
  }
})

export const setWindowTitle = createAsyncThunk(`${reducerName}/setWindowTitle`, async params => {})

export const closeAll = createAsyncThunk(`${reducerName}/closeAll`, async (params, { getState }) => {
  try {
    log.debug('closeAll start')
    console.log(`CLOSE ALL`, params)
    const state = getState()
    const wmState = state.windowmanager.windowManagerState
    const updatedWindows = {}

    Object.keys(wmState).forEach(id => {
      if (wmState[id].pinned !== true) {
        updatedWindows[id] = {
          ...wmState[id],
          open: false
        }
      } else {
        updatedWindows[id] = { ...wmState[id], isMinimized: true }
      }
    })
    log.debug('closeAll updatedWindows', updatedWindows)
    // Return an object containing all the updated windows.
    return { data: updatedWindows }
  } catch (error) {
    log.error('closeAll thunker error', error.message)
  }
})

export const setPosition = createAsyncThunk(`${reducerName}/setPosition`, async (params, { getState }) => {
  try {
    const windowManagerState = getState().windowmanager.windowManagerState
    const obId = params?.obId ?? params?.id ?? params?.winId
    if (!windowManagerState[obId]) {
      log.debug(`setPosition: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }
    const position = params?.position

    const updatedWindow = {
      ...windowManagerState[obId],
      position: position
    }
    log.debug('focusWindow resolved', updatedWindow)
    return { id: obId, data: updatedWindow }
  } catch (error) {
    log.error('setPosition thunker error', error.message)
  }
})

export const setWindowSize = createAsyncThunk(`${reducerName}/setWindowSize`, async (params, { getState }) => {
  try {
    const windowManagerState = getState().windowmanager.windowManagerState
    const obId = params?.obId ?? params?.id ?? params?.winId
    if (!windowManagerState[obId]) {
      log.debug(`setWindowSize: Window ${obId} not found`)
      return { id: obId, error: 'Window not found' }
    }
    const size = params?.size ?? params?.data

    const updatedWindow = {
      ...windowManagerState[obId],
      size: size
    }
    log.debug('setWindowSize resolved', updatedWindow)
    return { id: obId, data: updatedWindow }
  } catch (error) {
    log.error('setWindowSize thunker error', error.message)
  }
})

const winManageObj = {
  //object by windowId
  id: null,
  obId: null,
  isMinimized: false,
  open: true,
  windowType: 'object',
  position: { x: 283, y: 91 },
  // size intentionally omitted to allow metadata to set initial size
  callingPosition: null,
  props: {}, //used ot perfoem someting on the windwo when it opens
  id: null,
  title: `Loading`,
  zIndex: 0,
  icon: '',
  width: null,
  versionId: null,
  processingMessage: null,
  processingSeverity: 'info'
}

export const windowmanager = createSlice({
  name: 'windowmanager',
  initialState: {
    windowManagerState: {}, //used for general window manager state.. isMinimided,
    focusedWindowId: null,
    globalZIndex: 1000,
    devMode: false,
    panelMode: false,
    taskBarGroup: true,
    // Per-window (id) layout maximize state: { [winId]: { [layoutKey]: { isMaximized, userTouched, obId } } }
    layoutMaxState: {},
    // Per-window tab badge contributions: { [winId]: { [tabControlKey]: { [tabKey]: { [sourceId]: { count, severity? } } } } }
    tabBadgeContribs: {}
  },
  reducers: {
    setWindowManagerStateItem: (state, action) => {
      log.debug('setWindowManagerStateItem', action)
      const { id, data } = action.payload
      state.windowManagerState[id] = data
    },
    setWindowManagerStateProcessingMessage: (state, action) => {
      log.debug('setWindowManagerStateProcessingMessage', action)
      const { id, data, severity } = action.payload
      //console.log('######## setWindowManagerStateProcessingMessage', { id, data, severity })
      try {
        state.windowManagerState[id]['processingMessage'] = data
        state.windowManagerState[id]['processingSeverity'] = severity ?? 'info'
      } catch (error) {
        //swallow
      }
    },
    setDevModeOff: state => {
      log.debug('setDevModeOff')
      state.devMode = false //used to set the dev mode off
    },
    setDevModeOn: state => {
      log.debug('setDevModeOn')
      state.devMode = true //used to set the dev mode off
    },
    setPanelModeOff: state => {
      state.panelMode = false //used to set the dev mode off
    },
    setPanelModeOn: state => {
      state.panelMode = true //used to set the dev mode off
    },

    setPanelObId: (state, action) => {
      //console.log('setPanelObId.fulfilled', action.payload.data)
      state.panelObId = action.payload?.data ?? null //used to set the dev mode off
    },
    setTaskGroupModeOff: state => {
      //log.debug('setDevModeOff')
      state.taskBarGroup = false //used to set the dev mode off
    },
    setTaskGroupModeOn: state => {
      //log.debug('setDevModeOn')
      state.taskBarGroup = true //used to set the dev mode off
    },
    initLayoutMaxState: (state, action) => {
      const { id, layoutKey, obId, overrideMaximised } = action.payload || {}
      if (!id || !layoutKey) return
      if (!state.layoutMaxState[id]) state.layoutMaxState[id] = {}
      if (!state.layoutMaxState[id][layoutKey]) {
        state.layoutMaxState[id][layoutKey] = {
          isMaximized: !!overrideMaximised,
          userTouched: false,
          obId: obId || id
        }
      }
    },
    toggleLayoutMaxState: (state, action) => {
      const { id, layoutKey } = action.payload || {}
      if (!id || !layoutKey) return
      const entry = state.layoutMaxState?.[id]?.[layoutKey]
      if (!entry) return
      entry.isMaximized = !entry.isMaximized
      entry.userTouched = true
    },
    setLayoutMaxState: (state, action) => {
      const { id, layoutKey, isMaximized, userTouched } = action.payload || {}
      if (!id || !layoutKey) return
      if (!state.layoutMaxState[id]) state.layoutMaxState[id] = {}
      state.layoutMaxState[id][layoutKey] = {
        ...(state.layoutMaxState[id][layoutKey] || {}),
        isMaximized: !!isMaximized,
        userTouched: userTouched ?? state.layoutMaxState[id][layoutKey]?.userTouched ?? false
      }
    },
    clearLayoutMaxStateForWindow: (state, action) => {
      const { id } = action.payload || {}
      if (id && state.layoutMaxState[id]) delete state.layoutMaxState[id]
    },
    reInitLayoutMaxState: (state, action) => {
      const { id, layoutKey, obId, overrideMaximised } = action.payload || {}
      if (!id || !layoutKey) return
      if (!state.layoutMaxState[id]) state.layoutMaxState[id] = {}
      state.layoutMaxState[id][layoutKey] = {
        isMaximized: !!overrideMaximised,
        userTouched: false,
        obId: obId || id
      }
    },
    // --- Tab Badge Contributions ---
    setTabBadgeContribution: (state, action) => {
      const { id, tabControlKey, tabKey, sourceId, count, severity } = action.payload || {}
      if (!id || !tabControlKey || !tabKey || !sourceId) return
      if (!state.tabBadgeContribs[id]) state.tabBadgeContribs[id] = {}
      if (!state.tabBadgeContribs[id][tabControlKey]) state.tabBadgeContribs[id][tabControlKey] = {}
      if (!state.tabBadgeContribs[id][tabControlKey][tabKey]) state.tabBadgeContribs[id][tabControlKey][tabKey] = {}
      const nextCount = Number(count) || 0
      const cur = state.tabBadgeContribs[id][tabControlKey][tabKey][sourceId]
      if (cur && cur.count === nextCount && cur.severity === severity) {
        return
      }
      state.tabBadgeContribs[id][tabControlKey][tabKey][sourceId] = { count: nextCount, severity }
    },
    removeTabBadgeContribution: (state, action) => {
      const { id, tabControlKey, tabKey, sourceId } = action.payload || {}
      if (!id || !tabControlKey || !tabKey || !sourceId) return
      const srcs = state.tabBadgeContribs?.[id]?.[tabControlKey]?.[tabKey]
      if (srcs && srcs[sourceId]) {
        delete srcs[sourceId]
      }
    },
    clearTabBadges: (state, action) => {
      const { id, tabControlKey, tabKey } = action.payload || {}
      if (!id || !tabControlKey) return
      if (!state.tabBadgeContribs?.[id]?.[tabControlKey]) return
      if (tabKey) {
        if (state.tabBadgeContribs[id][tabControlKey][tabKey]) {
          delete state.tabBadgeContribs[id][tabControlKey][tabKey]
        }
      } else {
        delete state.tabBadgeContribs[id][tabControlKey]
      }
    },
    clearTabBadgesForWindow: (state, action) => {
      const { id } = action.payload || {}
      if (id && state.tabBadgeContribs[id]) delete state.tabBadgeContribs[id]
    }
  },
  extraReducers: builder => {
    builder
      .addCase(openWindow.fulfilled, (state, action) => {
        log.debug('openWindow.fulfilled', action.payload)
        const { id, data, globalZIndex } = action.payload
        state.focusedWindowId = id
        state.globalZIndex = globalZIndex
        state.windowManagerState[id] = data
      })
      .addCase(closeWindow.fulfilled, (state, action) => {
        log.debug('closeWindow.fulfilled', action.payload) // We dont actually destroy the window just mark open as false
        const { id, data } = action.payload
        if (state.windowManagerState[id]) {
          state.windowManagerState[id] = data
          // If the window is now fully closed (not pinned & open false), clear its layout maximize state
          if (data?.open === false && data?.pinned !== true) {
            if (state.layoutMaxState[id]) delete state.layoutMaxState[id]
            if (state.tabBadgeContribs[id]) delete state.tabBadgeContribs[id]
          }
        }
      })
      .addCase(maximizeWindow.fulfilled, (state, action) => {
        log.debug('maximizeWindow.fulfilled', action.payload)
        const { id, data } = action.payload
        if (state.windowManagerState[id]) {
          state.windowManagerState[id] = data
        }
      })
      .addCase(unMaximizeWindow.fulfilled, (state, action) => {
        log.debug('unMaximizeWindow.fulfilled', action.payload)
        const { id, data } = action.payload
        if (state.windowManagerState[id]) {
          state.windowManagerState[id] = data
        }
      })
      .addCase(minimizeWindow.fulfilled, (state, action) => {
        log.debug('minimizeWindow.fulfilled', action.payload)
        const { id, data } = action.payload
        if (state.windowManagerState[id]) {
          state.windowManagerState[id] = data
        }
      })

      .addCase(minimizeGroup.fulfilled, (state, action) => {
        log.debug('minimizeGroup.fulfilled', action.payload)
        const { data } = action.payload
        if (data) {
          state.windowManagerState = data
        } else {
          log.debug('minimizeAll.fulfilled', 'No windows to minimize')
        }
      })
      .addCase(closeGroup.fulfilled, (state, action) => {
        log.debug('closeGroup.fulfilled', action.payload)
        const { data } = action.payload
        if (data) {
          state.windowManagerState = data
        } else {
          log.debug('closeGroup.fulfilled', 'No windows to close')
        }
      })
      .addCase(minimizeAll.fulfilled, (state, action) => {
        //log.debug('minimizeAll.fulfilled', action.payload)
        const { data } = action.payload
        if (data) {
          state.windowManagerState = data
        } else {
          log.debug('minimizeAll.fulfilled', 'No windows to minimize')
        }
      })
      .addCase(restoreWindow.fulfilled, (state, action) => {
        //log.debug('restoreWindow.fulfilled', action.payload)
        const { id, data, globalZIndex } = action.payload
        if (state.windowManagerState[id]) {
          state.focusedWindowId = id
          state.globalZIndex = globalZIndex
          state.windowManagerState[id] = data
        }
      })
      .addCase(setPinned.fulfilled, (state, action) => {
        //log.debug('setPinned.fulfilled', action.payload)
        const { id, data } = action.payload
        if (state.windowManagerState[id]) {
          state.windowManagerState[id] = data
        }
      })
      .addCase(focusWindow.fulfilled, (state, action) => {
        //log.debug('focusWindow.fulfilled', action.payload)
        const id = action.payload?.id
        if (!id) {
          return
        }
        const { data, globalZIndex } = action.payload
        if (state.windowManagerState[id]) {
          state.focusedWindowId = id
          state.globalZIndex = globalZIndex
          state.windowManagerState[id] = data
        }
      })
      .addCase(setPosition.fulfilled, (state, action) => {
        log.debug('setPosition.fulfilled', action.payload)
        const { id, data } = action.payload
        if (state.windowManagerState[id]) {
          state.windowManagerState[id] = data
        }
      })
      .addCase(setWindowSize.fulfilled, (state, action) => {
        log.debug('setWindowSize.fulfilled', action.payload)
        const { id, data } = action.payload
        if (state.windowManagerState[id]) {
          state.windowManagerState[id] = data
        }
      })
      .addCase(minimizeOthers.fulfilled, (state, action) => {
        const { data } = action.payload
        if (data) {
          state.windowManagerState = data
        } else {
          log.debug('minimizeOthers.fulfilled', 'No windows to minimize')
        }
      })
      .addCase(closeAll.fulfilled, (state, action) => {
        const { data } = action.payload
        if (data) {
          state.windowManagerState = data
        } else {
          log.debug('closeAll.fulfilled', 'No windows to minimize')
        }
      })
  }
})

export const {
  setWindowManagerStateItem,
  setDevModeOff,
  setDevModeOn,
  setPanelModeOff,
  setPanelModeOn,
  setPanelObId,
  setTaskGroupModeOff,
  setTaskGroupModeOn,
  setWindowManagerStateProcessingMessage,
  initLayoutMaxState,
  toggleLayoutMaxState,
  setLayoutMaxState,
  clearLayoutMaxStateForWindow,
  reInitLayoutMaxState,
  setTabBadgeContribution,
  removeTabBadgeContribution,
  clearTabBadges,
  clearTabBadgesForWindow
} = windowmanager.actions

export default windowmanager.reducer
