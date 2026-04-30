import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { useDispatch } from 'react-redux'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'

import Tooltip from '@mui/material/Tooltip'

import { useObjectAndMeta, useMetaData, useWindows, useWindowManager } from '../../s48Hooks/appHooks'

import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'

import WindowBarTabs from './WindowBarTabs'
//import WatchingGroupSmall from 'src/s48/Admin/s48ViewsDynamic/userNotification/WatchingGroupSmall'

export const WindowBar = props => {
  const dispatch = useDispatch()
  //console.log('WindowBar: props', props)
  const { id, windowHeaderStyle, closeWindowFrame, isInPanel } = props

  const { formObject, metaData } = useObjectAndMeta(id)

  // const windowHook = useWindows(id)
  const {
    windowFrame,
    openWindow,
    maximizeWindow,
    unMaximizeWindow,
    minimizeWindow,
    minimizeAllWindows,
    minimizeOtherWindows,
    togglePin,
    devMode,
    panelMode
  } = useWindowManager(id)

  // const localProcessingMessage = null //TEMP FOR DEV
  const position = 700
  const localZIndex = 700
  const iconFontSize = 18 // Default icon font size

  const barStyle = windowHeaderStyle ?? { backgroundColor: 'primary.light' }

  // useEffect(() => {
  //   console.log('>>> WindowBar: useEffect for id', id) // If the windowFrame is null, it means the window has not been initialized yet.
  //   if (windowFrame) {
  //     console.log('>>>> WindowBar: windowFrame ', windowFrame)
  //     // Initialize the windowFrame with the provided id and default values.
  //   }
  // }, [windowFrame])

  const handleMinimize = () => {
    console.log('WindowBar: handleMinimize', id)
    minimizeWindow(id)
  }

  const toggleMaximize = () => {
    if (windowFrame?.isMaximized === true) {
      unMaximizeWindow(id)
    } else {
      maximizeWindow(id)
    }
  }

  const handleOpenMetaDataClick = useCallback(() => {
    console.log('handleOpenMetaDataClick metaData', metaData)
    if (formObject && metaData && metaData.obId !== 'BLANK_METADATA') {
      let ns = formObject.nameSpace
      if (ns.indexOf('>>') !== -1) {
        ns = ns.split('>>')[0]
      }
      openWindow(`METADATA||${ns}`)
    } //else if (formObject) {
    //   console.log('CREATE METADATA FOR ', formObject.nameSpace)
    //   dispatch(objectStoreFuncs.createMetaData({ object: formObject, openWindow: true }))
    // }
  }, [formObject, metaData, dispatch, position])

  const handleWFNodeTemplateClick = useCallback(async () => {
    if (formObject) {
      // Opens the workflow node in a separate window
      if (formObject.nodeId) {
        const wfNode = await gqlAPI.gqlAPIGetById(formObject.nodeId)
        if (wfNode.object) {
          const templateId = wfNode.object?.layout
          if (templateId) {
            openWindow(templateId)
          }
        }
      }
    }
  }, [formObject, dispatch, position])

  const handleWFNodeClick = useCallback(() => {
    if (formObject) {
      // Opens the workflow node in a separate window

      openWindow(formObject.nodeId)
    }
  }, [formObject, dispatch, position])

  const handleWFClick = useCallback(() => {
    if (formObject) {
      // Opens the workflow in a separate window
      console.log('handleWFClick', formObject.wfId)
      openWindow(formObject.wfId)
    }
  }, [formObject, dispatch, position])

  const handleBarDoubleClick = () => {
    console.log('WindowBar header double clicked')
    minimizeOtherWindows(id)
  }

  const handleWindowRefresh = () => {
    console.log('WINDOW REFRESH')
  }

  const handleDismissPanel = () => {
    hidePanel()
    setPanelDismissed(true)
  }

  const handleClose = () => {
    if (!windowFrame?.pinned) {
      closeWindowFrame(id)
    } else {
      handleMinimize()
    }
  }

  const handlePin = id => {
    console.log('WindowBar: handlePin', id)
    togglePin(id)
  }

  const toolTipSlot = {
    popper: {
      sx: { zIndex: 9999999999 },
      modifiers: [
        {
          name: 'offset',
          options: {
            offset: [0, -10]
          }
        }
      ]
    }
  }

  // height: '34px',
  // padding: '1px',
  // cursor: 'move',
  // display: 'flex',
  // overflow: 'hidden',
  // justifyContent: 'space-between',
  // alignItems: 'center',
  // flexShrink: 0,
  // transition: 'background-color 0.3s ease' // Optional: Smooth transition

  const buttonMargin = `3px`

  return (
    <Box
      className='window-header'
      sx={{
        ...barStyle,
        height: '32px',
        padding: '0px',
        cursor: 'move',
        display: 'flex',
        overflow: 'hidden',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexShrink: 0,
        transition: 'background-color 0.3s ease'
      }}
      onDoubleClick={handleBarDoubleClick}
    >
      {formObject ? (
        <>
          <WindowBarTabs winId={id} />
        </>
      ) : null}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        {formObject ? (
          <>
            {/* {devMode && formObject?.nodeId && (
              <>
                <Tooltip title='Show workflow node template' placement='top' slotProps={toolTipSlot}>
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      handleWFNodeTemplateClick()
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon icon='gg:template' fontSize={iconFontSize} />
                  </IconButton>
                </Tooltip>
                <Tooltip title='open the workflow node in a window' slotProps={toolTipSlot}>
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      handleWFNodeClick()
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon icon='hugeicons:node-edit' fontSize={iconFontSize} />
                  </IconButton>
                </Tooltip>
                <Tooltip title='Open workflow in a window' placement='top' slotProps={toolTipSlot}>
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      handleWFClick()
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon icon='hugeicons:workflow-square-01' fontSize={iconFontSize} />
                  </IconButton>
                </Tooltip>
              </>
            )} */}
            {formObject?.nameSpace?.indexOf('S48.SYS') !== 0 && (
              <Tooltip placement='top' title='Open metadata in a window' slotProps={toolTipSlot}>
                <IconButton
                  size='small'
                  onClick={e => {
                    e.stopPropagation()
                    handleOpenMetaDataClick()
                  }}
                  style={{
                    marginRight: buttonMargin,
                    color: metaData === null || metaData?.obId === 'BLANK_METADATA' ? 'red' : 'inherit'
                  }}
                >
                  <Icon icon='gravity-ui:code' fontSize={iconFontSize} />
                </IconButton>
              </Tooltip>
            )}
            <IconButton
              size='small'
              onClick={e => {
                e.stopPropagation()
                handleWindowRefresh()
              }}
              style={{ marginRight: buttonMargin }}
            >
              <Icon icon='material-symbols:star-outline-rounded' fontSize={iconFontSize} />{' '}
              {/* material-symbols:star-rounded */}
            </IconButton>
            {/* <IconButton
              onClick={e => {
                e.stopPropagation()
                handleWindowRefresh()
              }}
              style={{ marginRight: '2px' }}
            >
              <Icon icon='material-symbols:refresh' />
            </IconButton> */}
            {isInPanel ? (
              <Tooltip title='Open in a window' placement='top' slotProps={toolTipSlot}>
                <IconButton
                  size='small'
                  onClick={e => {
                    e.stopPropagation()
                    openWindow(id)
                  }}
                  style={{ marginRight: buttonMargin }}
                >
                  <Icon icon={'bx:window-open'} fontSize={iconFontSize} />
                </IconButton>
              </Tooltip>
            ) : null}
            {!isInPanel ? (
              <>
                <Tooltip title='Maximise' placement='top' slotProps={toolTipSlot}>
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      toggleMaximize()
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon
                      icon={
                        windowFrame?.isMaximized === true
                          ? 'solar:minimize-square-bold'
                          : 'solar:maximize-square-minimalistic-broken'
                      }
                      fontSize={iconFontSize}
                    />
                  </IconButton>
                </Tooltip>
                <Tooltip title='Minimize All Windows' placement='top' slotProps={toolTipSlot}>
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      minimizeAllWindows()
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon icon='tabler:file-stack' fontSize={iconFontSize} />
                  </IconButton>
                </Tooltip>
                <Tooltip title='Minimise this window' placement='top' slotProps={toolTipSlot}>
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      handleMinimize()
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon icon='la:window-minimize' fontSize={iconFontSize} />
                  </IconButton>
                </Tooltip>
                <Tooltip
                  title={windowFrame?.pinned ? 'Unpin this window' : 'Pin this window'}
                  placement='top'
                  slotProps={toolTipSlot}
                >
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      handlePin(id)
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon icon={windowFrame?.pinned ? 'ri:unpin-line' : 'f7:pin'} fontSize={16} />
                  </IconButton>
                </Tooltip>
                <Tooltip
                  title={windowFrame?.pinned ? 'Hide this window' : 'Close this window'}
                  placement='top'
                  slotProps={toolTipSlot}
                >
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      handleClose(id)
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon
                      icon={windowFrame?.pinned ? 'basil:eye-closed-solid' : 'ic:baseline-close'}
                      fontSize={iconFontSize}
                    />
                  </IconButton>{' '}
                </Tooltip>
              </>
            ) : (
              <>
                <Tooltip
                  title={windowFrame?.pinned ? 'Unpin this window' : 'Pin this window'}
                  placement='top'
                  slotProps={toolTipSlot}
                >
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      handlePin(id)
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon icon={windowFrame?.pinned ? 'ri:unpin-line' : 'f7:pin'} fontSize={16} />
                  </IconButton>
                </Tooltip>
                <Tooltip
                  title={windowFrame?.pinned ? 'Hide this window' : 'Close this window'}
                  placement='top'
                  slotProps={toolTipSlot}
                >
                  <IconButton
                    size='small'
                    onClick={e => {
                      e.stopPropagation()
                      handleClose(id)
                    }}
                    style={{ marginRight: buttonMargin }}
                  >
                    <Icon
                      icon={windowFrame?.pinned ? 'basil:eye-closed-solid' : 'ic:baseline-close'}
                      fontSize={iconFontSize}
                    />
                  </IconButton>{' '}
                </Tooltip>
              </>
            )}
          </>
        ) : null}
      </div>
    </Box>
  )
}

export default WindowBar
