import React, { useState, useEffect } from 'react'
import { useSelector, shallowEqual } from 'react-redux'
import { Tooltip, Typography } from '@mui/material'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'

import DevModeSwitch from 'src/s48/Admin/s48ViewsDynamic/windows/devComponents/DevModeSwitch'
import useWindowManager from '../../s48Hooks/hookImplementations/useWindowManager'

import WindowManagerTaskItem from './WindowManagerTaskItem'
import WindowManagerTaskGroup from './WindowManagerTaskGroup'

const taskbarStyle = {
  position: 'fixed',
  bottom: '0',
  left: '0',
  right: '0',
  height: '40px',
  backgroundColor: '#333',
  padding: '4px 10px',
  display: 'flex',
  justifyContent: 'center', // Center the taskbar items
  alignItems: 'center',
  zIndex: 999999999999999, // Ensure taskbar is above all windows
  boxSizing: 'border-box'
}

const toolTipModifier = {
  modifiers: [
    {
      name: 'offset',
      options: {
        offset: [0, -13] // [skidding, distance]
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

const disabledButtonColor = 'gray' // Color for disabled buttons

export const WindowManagerTaskBar = () => {
  //console.log('WindowManagerTaskBar RERENDER')
  //const global = useSelector(state => state.global)
  const objectData = useSelector(state => state.objects.objectData, shallowEqual)

  const {
    windowList,
    closeAllWindows,
    minimizeAllWindows,
    taskBarGroup,
    setTaskBarGroupOff,
    setTaskBarGroupOn,
    togglePanelMode,
    panelMode
  } = useWindowManager()

  const handleCloseAll = () => {
    closeAllWindows()
  }

  const handleMinimiseAll = () => {
    minimizeAllWindows()
  }

  const handleGroupToggle = () => {
    // Toggle the taskBarGroup state
    //console.log('handleGroupToggle', taskBarGroup)
    taskBarGroup !== true ? setTaskBarGroupOn() : setTaskBarGroupOff()
  }

  const getManagedWindowCount = () => {
    try {
      const _count = windowList.filter(item => item.open === true).length
      return _count
    } catch (error) {
      return
    }
  }

  const getSortedWindows = () => {
    const _openWindows = windowList.filter(item => item.open === true)
    // Sort by object nameSpace from objectData[obId]
    _openWindows.sort((a, b) => {
      const nsA = objectData[a.obId]?.nameSpace || ''
      const nsB = objectData[b.obId]?.nameSpace || ''
      return nsA.localeCompare(nsB)
    })
    return _openWindows
  }

  const getOpenWindows = () => {
    //console.log(`getOpenWindows`, _openWindows)
    return getSortedWindows()
  }

  const getGroupedWindows = () => {
    const _openWindows = getSortedWindows()
    let _groups = []
    _openWindows.forEach(item => {
      const existingGroup = _groups.find(group => group.nameSpace === objectData[item.obId]?.nameSpace)
      if (existingGroup) {
        existingGroup.items.push(item)
      } else {
        _groups.push({
          nameSpace: objectData[item.obId]?.nameSpace,
          items: [item]
        })
      }
    })
    //console.log('getGroupedWindows', _groups)
    return _groups
  }

  return (
    <div style={taskbarStyle}>
      <div style={{ display: 'flex', alignItems: 'center', flex: 1, justifyContent: 'center' }}>
        {taskBarGroup !== true ? (
          <>
            {getOpenWindows().map(item => {
              return <WindowManagerTaskItem win={item} key={`task-item-${item.id}`} />
            })}
          </>
        ) : (
          <>
            {getGroupedWindows().map(item => {
              return (
                <>
                  {item.items.length > 1 ? (
                    <WindowManagerTaskGroup group={item} key={`task-item-${item.nameSpace}`} />
                  ) : (
                    <WindowManagerTaskItem win={item.items[0]} key={`task-item-${item.items[0].id}`} />
                  )}
                </>
              )
            })}
          </>
        )}
      </div>

      {/* Additional Buttons Container */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px' // Space between buttons
        }}
      >
        {/* Conditionally render buttons that depend on having windows */}
        {windowList.length > 0 && (
          <>
            <Tooltip
              key={`tooltip-minimize-all`}
              title={'Minimize all windows'}
              PopperProps={toolTipModifier}
              placement='top'
            >
              <IconButton
                sx={{
                  color: getManagedWindowCount() === 0 ? 'gray' : 'white'
                }}
                onClick={handleMinimiseAll}
                disabled={getManagedWindowCount() === 0}
              >
                <Icon icon={'la:window-minimize-solid'} />
              </IconButton>
            </Tooltip>
            <Tooltip
              key={`tooltip-close-all`}
              title={'Close all windows'}
              PopperProps={toolTipModifier}
              placement='top'
            >
              <IconButton
                sx={{
                  color: getManagedWindowCount() === 0 ? disabledButtonColor : 'white',
                  marginLeft: '-8px'
                }}
                onClick={handleCloseAll}
                disabled={getManagedWindowCount() === 0}
              >
                <Icon icon={'codicon:close-all'} />
              </IconButton>
            </Tooltip>
          </>
        )}
        <Tooltip
          key={`tooltip-group`}
          title={!taskBarGroup ? 'Group window types' : 'Ungroup window types'}
          PopperProps={toolTipModifier}
          placement='top'
        >
          <IconButton sx={{ color: 'white', marginLeft: '-8px' }} onClick={handleGroupToggle}>
            <Icon icon={!taskBarGroup ? 'fluent:stack-vertical-24-regular' : 'ix:line-dash'} />
          </IconButton>
        </Tooltip>
        <Tooltip key={`tooltip-tile`} title={'View modes'} PopperProps={toolTipModifier} placement='top'>
          <IconButton sx={{ color: 'white', marginLeft: '-8px' }} onClick={togglePanelMode}>
            <Icon icon={!panelMode ? 'qlementine-icons:ui-panel-left-16' : 'fluent-mdl2:tiles'} />
          </IconButton>
        </Tooltip>
        <DevModeSwitch />
      </div>
    </div>
  )
}

export default WindowManagerTaskBar
