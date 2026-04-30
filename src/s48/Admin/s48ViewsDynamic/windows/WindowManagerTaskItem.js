import React, { useEffect, useState } from 'react'
import { useSelector, shallowEqual } from 'react-redux'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'
import { useWindowManager, useObjectAndMeta } from '../../s48Hooks/appHooks'

const taskbarItemStyle = {
  display: 'flex',
  alignItems: 'center',
  borderRadius: '2px',
  padding: '5px 10px',
  margin: '0 5px',
  cursor: 'pointer',
  color: '#fff',
  fontSize: '14px',
  position: 'relative'
}

const taskbarButtonStyle = {
  background: 'none',
  border: 'none',
  color: '#fff',
  cursor: 'pointer',
  padding: '0',
  marginRight: '10px',
  fontSize: '15px',
  textAlign: 'left',
  flex: '1' // Allow the button to take up remaining space
}

const taskbarFocusedButtonStyle = {
  ...taskbarButtonStyle
}

const taskbarCloseButtonStyle = {
  color: '#fff',
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  padding: '0',
  display: 'flex',
  alignItems: 'center'
}

const toolTipModifier = {
  modifiers: [
    {
      name: 'offset',
      options: {
        offset: [0, -8] // [skidding, distance]
      }
    },
    {
      name: 'preventOverflow',
      options: {
        boundary: 'window'
      }
    }
  ]
}

const WindowManagerTaskItem = props => {
  const { win, disableToolTip } = props
  const [isHovering, setIsHovering] = useState(false)

  const { windowFrame, closeWindow, restoreWindow, minimizeWindow, globalZIndex, minimizeOtherWindows } =
    useWindowManager(win?.id)
  const { formObject, metaData } = useObjectAndMeta(win.obId)

  const [isEdited, setIsEdited] = useState(false)

  // Taskbar thumbnails removed: no hover/portal behavior

  useEffect(() => {
    setIsEdited(formObject?.isEdited)
  }, [win, formObject?.isEdited])

  const minimizedTaskbarItemStyle = () => {
    return {
      ...taskbarItemStyle,
      backgroundColor: isEdited === true ? '#cc6600' : '#988'
    } // Distinct background for minimized windows
  }

  const activeTaskbarItemStyle = () => {
    return {
      ...taskbarItemStyle,
      backgroundColor: isEdited === true ? 'orange' : '#0078D7' // Different background for active windows
    }
  }

  const getTaskStyle = win => {
    // if (win.id === focusedWindowId && !win.isMinimized) {
    //   return fousedTaskbarItemStyle
    // }
    return win?.isMinimized
      ? minimizedTaskbarItemStyle(formObject?.isEdited)
      : activeTaskbarItemStyle(formObject?.isEdited)
  }

  const getTaskButtonStyle = win => {
    if (win.id === focusedWindowId && !win.isMinimized) {
      return fousedTaskbarItemStyle
    } else {
      return taskbarButtonStyle
    }
  }

  const handleTaskClick = win => {
    // console.log('handleTaskClick win', win)
    if (win.isMinimized) {
      //console.log('Is currently minimized')
      restoreWindow(win.id)
    } else {
      // console.log('Is not minised, global z', globalZIndex)
      // console.log('Is not minised, window z', win.zIndex)
      if (win.zIndex < globalZIndex) {
        restoreWindow(win.id)
      } else {
        minimizeWindow(win.id)
      }
    }
  }

  const handleTaskDoubleClick = win => {
    minimizeOtherWindows(win.id) // Minimize other windows when double-clicking the task item
  }

  const getBarName = () => {
    if (!formObject?.objName) return 'Loading...'
    const name = formObject.objName
    return name.length > 22 ? name.slice(0, 22) + '...' : name
  }

  const getToolTipText = () => {
    if (!formObject?.objName) return metaData?.taskBarTip ?? formObject?.nameSpace

    const name = formObject.objName
    const isTruncated = name.length > 22
    const fullName = isTruncated ? name : ''
    const tip = metaData?.taskBarTip ?? formObject?.nameSpace

    if (isTruncated && tip) {
      return `${fullName}\n${tip}`
    } else if (isTruncated) {
      return fullName
    } else {
      return tip
    }
  }

  return (
    <>
      <div
        style={getTaskStyle(win)}
        onClick={() => handleTaskClick(win)}
        onDoubleClick={() => handleTaskDoubleClick(win)}
        // Thumbnail previews removed; keep simple hover state if needed
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        {/* Window Name Button */}

        {metaData?.icon ? <Icon fontSize={15} icon={metaData.icon} style={{ marginRight: '6px' }} /> : null}
        <button
          style={taskbarButtonStyle}
          onClick={e => {
            e.stopPropagation() // Prevent triggering the parent onClick
            handleTaskClick(win)
          }}
          aria-label={win.isMinimized ? `Restore ${formObject?.objName}` : `Focus ${formObject?.objName}`}
        >
          {getBarName()}
        </button>
        <>
          {formObject?.isEdited === true ? (
            <Icon fontSize={15} icon={'fluent:edit-16-filled'} style={{ marginRight: '6px' }} />
          ) : null}
        </>
        {/* Close Icon Button */}
        {!windowFrame?.pinned ? (
          <button
            style={taskbarCloseButtonStyle}
            onClick={e => {
              e.stopPropagation() // Prevent triggering the parent onClick
              closeWindow(win.id)
            }}
            aria-label={`Close ${formObject?.objName}`}
          >
            <Icon
              icon='material-symbols:close' // Replace with the appropriate icon identifier
              fontSize={15}
              sx={{ marginRight: '3px', marginTop: '5px' }}
            />
          </button>
        ) : (
          <Icon
            icon='f7:pin' // Replace with the appropriate icon identifier
            fontSize={15}
            sx={{ marginRight: '3px', marginTop: '6px' }}
          />
        )}
      </div>
    </>
  )
}

export default WindowManagerTaskItem
