// WindowManager.jsx
// USES the global store for window state
// And the common store for the object States
import React, { forwardRef } from 'react'

//s48 Hooks
import useWindowManager from '../../s48Hooks/hookImplementations/useWindowManager'
//s48 Imports
import DraggableResizableWindow from './WindowFrame'
import WindowManagerTaskBar from './WindowManagerTaskBar'
import WindowNotificationPanel from './WindowNotificationpanel'

const WindowManager = forwardRef((props, ref) => {
  //const common = useSelector(state => state.common)
  //console.log('WindowManager RERENDER props', props)
  const { windowList } = useWindowManager()
  //console.log(`Window manager windowList`, windowList)

  if (windowList) {
    return (
      <>
        {windowList.map(win => {
          if (win.open) {
            return (
              <DraggableResizableWindow
                key={win.id}
                id={win.id}
                title={win.title}
                obId={win.obId}
                isMinimized={win.isMinimized}
                zIndex={win.zIndex}
                {...props}
              ></DraggableResizableWindow>
            )
          }
        })}
        {/* Taskbar */}
        <WindowManagerTaskBar />
      </>
    )
  } else {
    return null
  }
})

export default WindowManager
