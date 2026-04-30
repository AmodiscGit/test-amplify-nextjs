/**
 * ADMIN HOOK
 * useWindowManager hook to manage window operations.
 *
 * This hook provides a collection of functions to open, close, minimize,
 * restore, focus windows, as well as to manipulate their position or
 * toggle developer mode.
 *
 * When a winId is provided to the hook, it can also return details for that
 * specific window.
 *
 * Usage:
 *   const { openWindow, setPosition, windowFrame } = useWindowManager('myWinId')
 *   openWindow('myWinId')
 *   setPosition({ x: 100, y: 200 })
 *
 * The hook also provides a dynamic getter `windowList` that returns an array
 * containing all windows currently managed in the state.
 */
import { useCallback } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import React from 'react'

import {
  openWindow as open,
  closeWindow as close,
  closeAll as closeEverything,
  focusWindow as focus,
  maximizeWindow as maximize,
  unMaximizeWindow as unMaximize,
  minimizeWindow as minimize,
  minimizeOthers,
  minimizeGroup,
  closeGroup,
  minimizeAll,
  restoreWindow as restore,
  setPosition as position,
  setWindowSize as setSizeAction,
  setDevModeOff as setDevOff,
  setPanelModeOn as panelModeOn,
  setPanelModeOff as panelModeOff,
  setTaskGroupModeOff as setTaskBarGrpOff,
  setTaskGroupModeOn as setTaskBarGrpOn,
  setDevModeOn as setDevOn,
  setPinned,
  setPanelObId as setPanelSelectedObId,
  setWindowManagerStateProcessingMessage as setProcessingMessageState,
  openGroup,
  initLayoutMaxState as initLayoutMaxStateAction,
  toggleLayoutMaxState as toggleLayoutMaxStateAction,
  setLayoutMaxState as setLayoutMaxStateAction,
  clearLayoutMaxStateForWindow as clearLayoutMaxStateForWindowAction,
  reInitLayoutMaxState as reInitLayoutMaxStateAction,
  setTabBadgeContribution as setTabBadgeContributionAction,
  removeTabBadgeContribution as removeTabBadgeContributionAction,
  clearTabBadges as clearTabBadgesAction,
  clearTabBadgesForWindow as clearTabBadgesForWindowAction
} from 'src/s48/Store/slices/windowmanager'

import { handleDynamicAction } from 'src/s48/Store/slices/global'
import { closeAllThumbs } from 'src/s48/Store/slices/thumbs'

export const useWindowManager = (winId = null) => {
  const dispatch = useDispatch()

  // Retrieve the complete window state from the store.
  const windowsState = useSelector(state => state?.windowmanager?.windowManagerState ?? {}, shallowEqual)
  const layoutMaxState = useSelector(state => state?.windowmanager?.layoutMaxState ?? {}, shallowEqual)
  const tabBadgeContribs = useSelector(state => state?.windowmanager?.tabBadgeContribs ?? {}, shallowEqual)
  // Local state for dev panel (per window instance)
  const [devPanelState, setDevPanelStateLocal] = React.useState({ drawerOpen: false })

  // Retrieve the focused window id and a global z-index counter.
  const focusedWindowId = useSelector(state => state?.windowmanager.focusedWindowId || null, shallowEqual)
  const globalZIndex = useSelector(state => state?.windowmanager?.globalZIndex || 1000, shallowEqual)
  const devMode = useSelector(state => state?.windowmanager?.devMode || false, shallowEqual)
  const panelMode = useSelector(state => state?.windowmanager?.panelMode || false, shallowEqual)

  const panelObId = useSelector(state => state?.windowmanager?.panelObId || false, shallowEqual)
  const taskBarGroup = useSelector(state => state?.windowmanager?.taskBarGroup || false, shallowEqual)

  // When a winId is provided, retrieve the details for that specific window.
  const windowFrame = useSelector(
    state => (winId ? state.windowmanager.windowManagerState[winId] ?? null : null),
    shallowEqual
  )

  const processingMessage = useSelector(
    state => (winId ? state.windowmanager.windowManagerState[winId]?.processingMessage ?? null : null),
    shallowEqual
  )

  const openWindow = useCallback(
    winId => {
      // Clear any open thumbnail chain/state before opening a full window
      try {
        dispatch(closeAllThumbs())
      } catch (_) {}
      dispatch(open({ id: winId }))
    },
    [dispatch]
  )

  const setWindowProcessingMessage = useCallback(
    (message, severity) => {
      dispatch(setProcessingMessageState({ id: winId, data: message, severity }))
    },
    [dispatch, winId]
  )

  const setProcessingMessage = useCallback(
    (id, message, severity) => {
      dispatch(setProcessingMessageState({ id: id ?? winId, data: message, severity }))
    },
    [dispatch, winId]
  )

  /**
   * Sets the position of the window.
   * If a winId was provided to the hook, this function requires only the
   * position data. Otherwise, it does nothing.
   * @param {Object} data - An object containing x and y coordinates.
   */
  const setPosition = useCallback(
    data => {
      if (!winId) return
      dispatch(position({ id: winId, position: data }))
    },
    [dispatch, winId]
  )

  /**
   * Sets the size of the window.
   * If a winId was provided to the hook, this function requires only the
   * size data. Otherwise, it does nothing.
   * @param {Object} data - An object containing width and height.
   */
  const setWindowSize = useCallback(
    data => {
      if (!winId) return
      dispatch(setSizeAction({ id: winId, size: data }))
    },
    [dispatch, winId]
  )

  const setPanelModeOn = useCallback(() => {
    dispatch(panelModeOn())
  }, [dispatch])

  const setPanelModeOff = useCallback(() => {
    dispatch(panelModeOff())
  }, [dispatch])

  //the rect is adjusted on the contentAreaLoader as that is where the layout is controlled
  //look for the function updateBoxDimensions

  const togglePanelMode = useCallback(() => {
    if (panelMode) {
      dispatch(panelModeOff())
    } else {
      dispatch(panelModeOn())
    }
    // panelModeOn/panelModeOff are stable action creators; ignore exhaustive deps warning
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, panelMode])

  const setPanelObId = useCallback(
    obId => {
      //console.log('useWindowManager setPanelObId', obId)
      dispatch(setPanelSelectedObId({ data: obId }))
    },
    [dispatch]
  )

  /**
   * Closes a specific window.
   * @param {string|number} winId - The id of the window to close.
   */
  const closeWindow = useCallback(
    id => {
      dispatch(close({ id: id ?? winId }))
    },
    [dispatch, winId]
  )

  const togglePin = useCallback(
    id => {
      //console.log('useWindowManager togglePin for id:', { id: id ?? winId })
      dispatch(setPinned({ id: id ?? winId }))
    },
    [dispatch, winId]
  )

  /**
   * Closes all windows by dispatching the corresponding action.
   */
  const closeAllWindows = useCallback(() => {
    dispatch(closeEverything())
  }, [dispatch])

  /**
   * Restores a minimized window.
   * @param {string|number} winId - The id of the window to restore.
   */
  const restoreWindow = useCallback(
    winId => {
      dispatch(restore({ id: winId }))
    },
    [dispatch]
  )

  const maximizeWindow = useCallback(
    winId => {
      dispatch(maximize({ id: winId }))
    },
    [dispatch]
  )

  const unMaximizeWindow = useCallback(
    winId => {
      dispatch(unMaximize({ id: winId }))
    },
    [dispatch]
  )

  /**
   * Brings a selected window into focus.
   * @param {string|number} winId - The id of the window to focus.
   */
  const focusWindow = useCallback(
    winId => {
      dispatch(focus({ id: winId }))
    },
    [dispatch]
  )

  const invokeWorkflow = useCallback(
    (wfId, objParams, formObject, openWindow) => {
      //if formObject is provided, it will be used to add to the object params
      //formObject params will be prefixed with an underscore
      const params = { ...objParams }
      if (formObject) {
        if (Array.isArray(formObject?.props)) {
          formObject.props.forEach(({ key, value }) => {
            params[`_${key}`] = value
          })
        }
        params[`_objName`] = formObject?.objName
        params[`_parentId`] = formObject?.parentId
        params[`_obId`] = formObject.obId
        params[`_nameSpace`] = formObject?.nameSpace
      }

      const action = {
        type: 'invokeWorkflow',
        action: 'invokeWorkflow',
        wfId: wfId,
        object: params, //object params area available to the workflow on initialization
        openWindow: openWindow ?? false // Defaults to true, can be overridden
      }
      console.log(`useWindowManager invoking workflow:`, action)
      dispatch(handleDynamicAction({ dynamicAction: action }))
    },
    [dispatch]
  )

  /**
   * Minimizes a specific window.
   * @param {string|number} winId - The id of the window to minimize.
   */
  const minimizeWindow = useCallback(
    winId => {
      console.log('useWindow manager Minimizing window:', winId)
      dispatch(minimize({ winId }))
    },
    [dispatch]
  )

  const minimizeOtherWindows = useCallback(
    id => {
      console.log('useWindow manager minimizeOtherWindows:', id)
      dispatch(minimizeOthers({ winId: id }))
    },
    [dispatch]
  )

  const minimizeGroupWindows = useCallback(
    group => {
      console.log('useWindow manager minimizeGroup:', group)
      dispatch(minimizeGroup({ group }))
    },
    [dispatch]
  )

  const closeGroupWindows = useCallback(
    group => {
      console.log('useWindow manager closeGroup:', group)
      dispatch(closeGroup({ group }))
    },
    [dispatch]
  )

  const openGroupWindows = useCallback(
    group => {
      // group is expected to be an array of items with id fields
      console.log('useWindow manager openGroup:', group)
      dispatch(openGroup({ group }))
    },
    [dispatch]
  )

  /**
   * Minimizes all the windows by dispatching the appropriate action.
   */
  const minimizeAllWindows = useCallback(() => {
    //console.log('>>> useWindow manager minimizeAllWindows')
    dispatch(minimizeAll())
  }, [dispatch])

  /**
   * Toggles developer mode on across windows.
   */
  const setDevModeOn = useCallback(() => {
    dispatch(setDevOn())
  }, [dispatch])

  /**
   * Toggles developer mode off across windows.
   */
  const setDevModeOff = useCallback(() => {
    dispatch(setDevOff())
  }, [dispatch])

  const setTaskBarGroupOff = useCallback(() => {
    //console.log('>>> useWindow manager setTaskBarGroupOff')
    dispatch(setTaskBarGrpOff())
  }, [dispatch])

  /**
   * Toggles developer mode off across windows.
   */
  const setTaskBarGroupOn = useCallback(() => {
    //console.log('>>> useWindow manager setTaskBarGroupOn')
    dispatch(setTaskBarGrpOn())
  }, [dispatch])

  /**
   * Gets the current dev panel state for this window instance
   */
  const getDevPanelState = useCallback(() => {
    return devPanelState
  }, [devPanelState])

  /**
   * Sets the dev panel state for this window instance
   * @param {Object} newState - The new state object
   */
  const setDevPanelState = useCallback(newState => {
    setDevPanelStateLocal(prev => ({ ...prev, ...newState }))
  }, [])

  const manager = {
    openWindow,
    invokeWorkflow,
    setProcessingMessage,
    setWindowProcessingMessage,
    processingMessage,
    closeWindow,
    closeAllWindows,
    maximizeWindow,
    unMaximizeWindow,
    minimizeWindow,
    minimizeOtherWindows,
    minimizeAllWindows,
    minimizeGroupWindows,
    closeGroupWindows,
    openGroupWindows,
    restoreWindow,
    focusWindow,
    setPosition,
    setWindowSize,
    setDevModeOn,
    setDevModeOff,
    setPanelModeOn,
    setPanelModeOff,
    togglePanelMode,
    setTaskBarGroupOn,
    setTaskBarGroupOff,
    togglePin,
    taskBarGroup,
    devMode,
    // Back-compat alias expected by some components
    isDebugmode: devMode,
    panelMode,
    getDevPanelState,
    setDevPanelState,
    panelObId,
    setPanelObId,
    globalZIndex,
    focusedWindowId,
    windowFrame, // Returns the specific window object (or null if not provided/invalid).
    layoutMaxState,
    // Stable callbacks for layout maximize state to avoid re-running effects unnecessarily
    initLayoutMaxState: useCallback(
      ({ layoutKey, obId, overrideMaximised }) =>
        dispatch(initLayoutMaxStateAction({ id: winId || obId, layoutKey, obId, overrideMaximised })),
      [dispatch, winId]
    ),
    reInitLayoutMaxState: useCallback(
      ({ layoutKey, obId, overrideMaximised }) =>
        dispatch(reInitLayoutMaxStateAction({ id: winId || obId, layoutKey, obId, overrideMaximised })),
      [dispatch, winId]
    ),
    toggleLayoutMaxState: useCallback(
      layoutKey => dispatch(toggleLayoutMaxStateAction({ id: winId, layoutKey })),
      [dispatch, winId]
    ),
    setLayoutMaxState: useCallback(
      ({ layoutKey, isMaximized, userTouched }) =>
        dispatch(setLayoutMaxStateAction({ id: winId, layoutKey, isMaximized, userTouched })),
      [dispatch, winId]
    ),
    clearLayoutMaxStateForWindow: useCallback(
      () => dispatch(clearLayoutMaxStateForWindowAction({ id: winId })),
      [dispatch, winId]
    ),
    // --- Tab badges API ---
    setTabBadgeContribution: useCallback(
      ({ tabControlKey, tabKey, sourceId, count, severity }) =>
        dispatch(setTabBadgeContributionAction({ id: winId, tabControlKey, tabKey, sourceId, count, severity })),
      [dispatch, winId]
    ),
    removeTabBadgeContribution: useCallback(
      ({ tabControlKey, tabKey, sourceId }) =>
        dispatch(removeTabBadgeContributionAction({ id: winId, tabControlKey, tabKey, sourceId })),
      [dispatch, winId]
    ),
    clearTabBadges: useCallback(
      ({ tabControlKey, tabKey }) => dispatch(clearTabBadgesAction({ id: winId, tabControlKey, tabKey })),
      [dispatch, winId]
    ),
    clearTabBadgesForWindow: useCallback(
      () => dispatch(clearTabBadgesForWindowAction({ id: winId })),
      [dispatch, winId]
    ),
    getTabBadge: useCallback(
      (tabControlKey, tabKey) => {
        const win = tabBadgeContribs?.[winId]
        const srcs = win?.[tabControlKey]?.[tabKey]
        if (!srcs) return { count: 0, severity: undefined }
        let total = 0
        let sev = undefined
        const priority = { error: 4, warning: 3, success: 2, info: 1, default: 0 }
        Object.values(srcs).forEach(({ count, severity }) => {
          total += Number(count) || 0
          if (typeof severity !== 'undefined' && (sev == null || (priority[severity] ?? 0) > (priority[sev] ?? 0)))
            sev = severity
        })
        return { count: total, severity: sev }
      },
      [tabBadgeContribs, winId]
    ),
    getAllTabBadges: useCallback(
      tabControlKey => {
        const win = tabBadgeContribs?.[winId]
        const tabs = win?.[tabControlKey] || {}
        const out = {}
        Object.keys(tabs).forEach(tabKey => {
          const srcs = tabs[tabKey]
          let total = 0
          let sev = undefined
          const priority = { error: 4, warning: 3, success: 2, info: 1, default: 0 }
          Object.values(srcs).forEach(({ count, severity }) => {
            total += Number(count) || 0
            if (typeof severity !== 'undefined' && (sev == null || (priority[severity] ?? 0) > (priority[sev] ?? 0)))
              sev = severity
          })
          out[tabKey] = { count: total, severity: sev }
        })
        return out
      },
      [tabBadgeContribs, winId]
    )
  }

  // Dynamically create a windowList property on the manager object.
  Object.defineProperty(manager, 'windowList', {
    get: () => {
      if (!windowsState || Object.keys(windowsState).length === 0) return []
      // Map the keys to an array of window objects including their id.
      return Object.keys(windowsState).map(id => ({ id, ...windowsState[id] }))
    }
  })

  return manager
}

export default useWindowManager
