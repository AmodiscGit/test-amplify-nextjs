//ADMIN HOOK
import { useDispatch, useSelector } from 'react-redux'
import { createSelector } from '@reduxjs/toolkit'
import {
  setWindowTabStateItem,
  setWindowsZIndexState,
  incrementWindowsZIndexState,
  setfocusedWindowIdState,
  setWindowPropertyState,
  clearWindowPropertyState
} from 'src/s48/Store/slices/window'

// Create memoized selectors for the specific window ID.
const makeSelectWindowById = winId =>
  createSelector(
    state => state.window.windows,
    windows => windows[winId] || null
  )

// const makeSelectDisplayStateById = winId =>
//   createSelector(
//     state => state.window.windowDisplayState,
//     windowDisplayState => windowDisplayState[winId] || null
//   )

const makeSelectBarTabById = winId =>
  createSelector(
    state => {
      return state.window.windowTabs
    },
    windowTabs => windowTabs[winId] || 'DATA'
  )

const makeSelectWindowProperties = winId =>
  createSelector(
    state => state.window.windowProperties,
    windowProperties => windowProperties[winId] || null
  )

export const useWindows = winId => {
  const dispatch = useDispatch()

  // Use memoized selectors that only return the relevant part of the state.
  const windowData = useSelector(makeSelectWindowById(winId))
  // const displayState = useSelector(makeSelectDisplayStateById(winId))
  const selectedBarTab = useSelector(makeSelectBarTabById(winId))
  const focusedWindowId = useSelector(state => state.window.focusedWindowId)
  const windowsZIndex = useSelector(state => state.window.windowsZIndex)
  const windowProperties = useSelector(makeSelectWindowProperties(winId))

  const setWindowBarTab = tabValue => {
    //console.log(`useWindows: setWindowBarTab(${tabValue})`)
    dispatch(setWindowTabStateItem({ id: winId, tab: tabValue }))
  }

  return {
    window: windowData,
    selectedBarTab,
    isFocused: focusedWindowId === winId,
    zIndex: windowsZIndex,
    windowProperties,
    setWindowBarTab,

    // setWindowDisplayStateItem: payload => dispatch(setWindowDisplayStateItem(payload)),
    setWindowsZIndexState: payload => dispatch(setWindowsZIndexState(payload)),
    incrementWindowsZIndexState: () => dispatch(incrementWindowsZIndexState()),
    setfocusedWindowIdState: payload => dispatch(setfocusedWindowIdState(payload)),
    setWindowPropertyState: payload => dispatch(setWindowPropertyState(payload)),
    clearWindowPropertyState: payload => dispatch(clearWindowPropertyState(payload))
  }
}
