import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { TabContext } from '@mui/lab'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import Icon from 'src/@core/components/icon'

import { useWindows, useObject, useWindowManager, useSecurity } from '../../s48Hooks/appHooks'

export const WindowBarTabs = React.memo(({ winId }) => {
  const { devMode } = useWindowManager()
  const windowHook = useWindows(winId)
  const formObject = useObject(winId)
  const { guiPerms } = useSecurity(winId)
  const iconFontSize = 18 // Default icon font size
  const tabPadding = '0px 15px' // Default padding for tabs
  const tabHeight = '15px'
  const tabFontSize = '0.7rem'

  const toolTipModifier = useMemo(
    () => ({
      name: 'zIndexModifier',
      enabled: true,
      phase: 'beforeWrite',
      requires: ['computeStyles'],
      fn: ({ state }) => {
        state.styles.popper.zIndex = 30003 // Example z-index; adjust as needed
      }
    }),
    []
  )

  const handleTabChange = useCallback(
    (e, newValue) => {
      windowHook.setWindowBarTab(newValue)
    },
    [windowHook]
  )

  return (
    <TabContext value={windowHook.selectedBarTab}>
      <TabList
        onMouseDown={e => {
          e.stopPropagation() // Prevent bringing window to front when clicking minimize
        }}
        onChange={handleTabChange}
        sx={{ marginLeft: '10px' }}
      >
        <Tab
          value='DATA'
          icon={<Icon icon='tdesign:form' fontSize={iconFontSize} />}
          sx={{
            minWidth: 0,
            padding: tabPadding,
            height: tabHeight,
            fontSize: tabFontSize,
            bgcolor: windowHook.selectedBarTab === 'DATA' ? 'white' : null
          }}
        />
        {guiPerms.canViewObjectHistory() ? (
          <Tab
            value='HISTORY'
            icon={<Icon icon='material-symbols:history' fontSize={iconFontSize} />}
            sx={{
              minWidth: 50,
              padding: tabPadding,
              height: tabHeight,
              fontSize: tabFontSize,
              bgcolor: windowHook.selectedBarTab === 'HISTORY' ? 'white' : null
            }}
          />
        ) : null}
        {guiPerms.canChat() ? (
          <Tab
            value='CHAT'
            icon={<Icon icon='tabler:messages' fontSize={iconFontSize} />}
            sx={{
              minWidth: 50,
              padding: tabPadding,
              height: tabHeight,
              fontSize: tabFontSize,
              bgcolor: windowHook.selectedBarTab === 'CHAT' ? 'white' : null
            }}
          />
        ) : null}
        <Tab
          value='PROPS'
          icon={<Icon icon='gg:list' fontSize={iconFontSize} />}
          sx={{
            minWidth: 50,
            padding: tabPadding,
            height: tabHeight,
            fontSize: tabFontSize,
            bgcolor: windowHook.selectedBarTab === 'PROPS' ? 'white' : null
          }}
        />
        {guiPerms.canViewObjectPerms() ? (
          <Tab
            value='SECURITY'
            icon={<Icon icon='material-symbols:security' fontSize={iconFontSize} />}
            sx={{
              minWidth: 50,
              padding: tabPadding,
              height: tabHeight,
              fontSize: tabFontSize,
              bgcolor: windowHook.selectedBarTab === 'SECURITY' ? 'white' : null
            }}
          />
        ) : null}
        {/* {devMode ? (

        ) : null} */}
        {formObject?.nodeId && (devMode || guiPerms.canViewObjectPerms()) ? (
          <Tab
            value='WORKFLOW'
            icon={<Icon icon='hugeicons:workflow-square-02' fontSize={iconFontSize} />}
            sx={{
              minWidth: 50,
              padding: tabPadding,
              height: tabHeight,
              fontSize: tabFontSize,
              bgcolor: windowHook.selectedBarTab === 'WORKFLOW' ? 'white' : null
            }}
          />
        ) : null}
      </TabList>
    </TabContext>
  )
})

export default WindowBarTabs
