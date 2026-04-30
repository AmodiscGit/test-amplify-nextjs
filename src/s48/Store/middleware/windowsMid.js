import { loge, logd } from './helperFuncs/logFuncs'
import { cloneDeep } from 'lodash'
import * as globalFuncs from 'src/s48/Store/slices/global'
import * as rtuFuncs from 'src/s48/Store/slices/rtu'

export const windowsMid = store => next => async action => {
  switch (action.type) {
    case 'appGlobal/openWindow/pending':
      await handleOpenWindow(store, action)
      break
    case 'appGlobal/minimizeWindow/pending':
      await handleMinimizeWindow(store, action)
      break
    case 'appGlobal/setWindowTitle/pending':
      await handleSetWindowTitle(store, action)
      break
    case 'appGlobal/restoreWindow/pending':
      await handleRestoreWindow(store, action)
      break
    case 'appGlobal/closeWindow/pending':
      await handleCloseWindow(store, action)
      break
    case 'appGlobal/focusWindow/pending':
      await handleFocusWindow(store, action)
      break
    default:
      break
  }

  const result = next(action)
  return result
}

const handleOpenWindow = async (store, action) => {
  try {
    const { dispatch } = store
    const state = store.getState()

    let newZIndex = state.global.windowsZIndex + 4
    //logd(action.type, '##### zIndex', newZIndex)
    dispatch(globalFuncs.setWindowsZIndexState({ data: newZIndex }))

    const windows = cloneDeep(state.global.windows)
    const params = action.meta.arg

    const id = params?.obId ?? params?.winId ?? params?.data ?? Date.now()
    logd(action.type, '##### winId', id)
    //const stateName = `winstore-${id}`
    const _obId = params?.obId ?? params?.data ?? params?.winId ?? params?.data
    const widthPercentage = params?.width

    if (_obId) {
      if (windows.some(win => win.id === id)) {
        logd(action.type, 'windowsMid. Window already exists. Restoring window', params)
        dispatch(globalFuncs.restoreWindow({ id }))
        return
      }
    }

    logd(action.type, 'windowsMid. dispatching watching obId:', _obId)
    dispatch(rtuFuncs.imWatching({ data: _obId }))
    dispatch(globalFuncs.setfocusedWindowIdState({ data: id }))

    const winState = {
      id: id,
      title: `Loading`,
      icon: '',
      width: widthPercentage,
      //stateName: stateName,
      obId: _obId,
      action: params?.action,
      isMinimized: false,
      zIndex: newZIndex,
      isWindow: true,
      windowId: id,
      windowType: params?.windowType ?? 'object',
      insertBefore: params?.insertBefore ?? null,
      alert: null,
      callingPosition: params?.callingPosition ?? null,
      props: params?.props ?? {}
    }

    windows.push(winState)
    dispatch(globalFuncs.setWindowsArrayState({ data: windows }))
  } catch (error) {
    loge(action.type, 'windowsMid. Error', error.message)
  }
}

const handleMinimizeWindow = async (store, action) => {
  const { dispatch } = store
  const state = store.getState()

  let windows = []
  if (action.meta.arg?.all === true) {
    windows = state.global.windows.map(win => ({ ...win, isMinimized: true }))
    logd(action.type, `After minimize all`, windows)
  } else {
    const id = action.meta.arg?.id ?? action.meta.arg?.data ?? action.meta.arg?.winId
    windows = state.global.windows.map(win => (win.id === id ? { ...win, isMinimized: true } : win))
  }

  dispatch(globalFuncs.setWindowsArrayState({ data: windows }))
}

const handleSetWindowTitle = async (store, action) => {
  const { dispatch } = store
  const state = store.getState()

  const id = action.meta.arg?.id
  const title = action.meta.arg?.data ?? action.meta.arg?.title
  const windows = state.global.windows.map(win => (win.id === id ? { ...win, title: title } : win))
  dispatch(globalFuncs.setWindowsArrayState({ data: windows }))
}

const handleRestoreWindow = async (store, action) => {
  const { dispatch } = store
  const state = store.getState()
  let newZIndex = state.global.windowsZIndex + 2
  dispatch(globalFuncs.setWindowsZIndexState({ data: newZIndex }))
  const id = action.meta.arg?.id ?? action.meta.arg?.data

  const windows = state.global.windows.map(win =>
    win.id === id ? { ...win, isMinimized: false, zIndex: newZIndex } : win
  )

  dispatch(globalFuncs.setfocusedWindowIdState({ data: id }))
  dispatch(globalFuncs.setWindowsArrayState({ data: windows }))
}

const handleCloseWindow = async (store, action) => {
  const { dispatch } = store
  const state = store.getState()

  if (action.meta.arg?.all === true) {
    //closes all windows and clears data
    state.global.windows.forEach(win => {
      dispatch(rtuFuncs.imLeaving({ data: win?.obId }))
    })
    dispatch(globalFuncs.setWindowsArrayState({ data: [] }))
  } else {
    const id = action.meta.arg?.id ?? action.meta.arg?.data
    const winEntry = state.global.windows.find(win => win.id === id)

    if (winEntry) {
      dispatch(globalFuncs.clearWindowCustomProperty({ key: id }))
      logd(action.type, `windowsMid. Removing object from objects store`, winEntry)
      dispatch(rtuFuncs.imLeaving({ data: winEntry?.obId }))
      let windows = state.global.windows.filter(win => win.id !== id)
      dispatch(globalFuncs.setWindowsArrayState({ data: windows }))
    }
  }
}

const handleFocusWindow = async (store, action) => {
  try {
    const { dispatch } = store
    const state = store.getState()
    const id = action.meta.arg?.id ?? action.meta.arg?.data
    //logd(action.type, `focusing window`, id)
    if (state?.global?.focusedWindowId !== id) {
      let newZIndex = state.global.windowsZIndex + 2
      dispatch(globalFuncs.setWindowsZIndexState({ data: newZIndex }))

      const windows = state.global.windows.map(win =>
        win.id === id ? { ...win, isMinimized: false, zIndex: newZIndex } : win
      )
      //logd(action.type, 'windowsMid. Focusing window', { id, oldZIndex: state.global.windowsZIndex, newZIndex })
      dispatch(globalFuncs.setfocusedWindowIdState({ data: id }))
      dispatch(globalFuncs.setWindowsArrayState({ data: windows }))
    } else {
      //logd(action.type, `Already focused`, id)
    }
  } catch (error) {
    loge(action.type, 'windowsMid. Error', error.message)
  }
}
