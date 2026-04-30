// import React, { useEffect, useMemo } from 'react'
// import { useDispatch, useSelector } from 'react-redux'
// import { loadObject } from 'src/s48/Admin/s48Store/objects'
// import useWindowState from '../../s48Hooks/useWindowState'

// import { useMetaData } from '../../s48Hooks/appHooks'

// import * as objectFuncs from 'src/s48/Admin/s48Store/objects'

// // Scoped selector to pick window-specific global state
// const selectWindowGlobal = (state, id) => ({
//   devMode: state.global.devMode,
//   focused: state.global.focusedWindowId === id
// })

// const WindowEffects = React.memo(props => {
//   const { id } = props
//   const dispatch = useDispatch()
//   console.log('WindowEffects RERENDER id', id)

//   // Use a scoped global state for this window only.
//   const { devMode, focused } = useSelector(state => selectWindowGlobal(state, id))

//   const {
//     thisWindow,
//     formObject,
//     template,
//     obId,
//     setObId,
//     winConfig,
//     setWinConfig,
//     defaultLeft,
//     setPosition,
//     setLocalIsDev,
//     setBarColor
//   } = useWindowState(id)

//   const metaData = useMetaData(formObject?.nameSpace)

//   useEffect(() => {
//     if (id && !winConfig && thisWindow) {
//       setWinConfig(thisWindow)
//       setObId(id)
//     }
//   }, [id, thisWindow, winConfig, setWinConfig, setObId])

//   useEffect(() => {
//     if (obId) {
//       dispatch(loadObject({ data: obId }))
//     }
//   }, [obId, dispatch])

//   useEffect(() => {
//     if (metaData && formObject) {
//       dispatch(objectFuncs.renderObjectTemplate({ formObject, metaData }))
//     }
//   }, [formObject, metaData, dispatch])

//   // Local dev state update isolated to this window based on devMode.
//   useEffect(() => {
//     setLocalIsDev(devMode === true)
//   }, [devMode, setLocalIsDev])

//   const newPos = useMemo(() => {
//     if (thisWindow && template) {
//       return thisWindow.callingPosition
//         ? {
//             ...thisWindow.callingPosition,
//             x: thisWindow.callingPosition.x - 150,
//             y: thisWindow.callingPosition.y + 50
//           }
//         : { x: defaultLeft, y: 90 }
//     }
//     return null
//   }, [thisWindow, defaultLeft, template])

//   const memoizedBarColor = useMemo(() => {
//     let opacity = focused ? '0.5' : 0.1
//     return formObject?.nameSpace?.startsWith('S48.SYS')
//       ? `rgba(255, 0, 0, ${opacity})`
//       : `rgba(150, 150, 150, ${opacity})`
//   }, [focused, formObject])

//   useEffect(() => {
//     setBarColor(memoizedBarColor)
//   }, [memoizedBarColor, setBarColor])

//   return null
// })

// export default WindowEffects
