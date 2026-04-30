//Every page in the application should use this component as a base.
import React, { useState, useEffect, useRef, useContext } from 'react'
import Head from 'next/head'
import { useDispatch, useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import { AbilityContext } from 'src/layouts/components/acl/Can'
import { useSettings } from 'src/@core/hooks/useSettings'
import { useAuth } from 'src/s48/Hooks/useAuth'
import { useModules } from '../s48Hooks/appHooks'
import {
  emitterWorkerServiceInst,
  emitterObjectSubscriberWorkerServiceInst,
  gqlSubscriptionWorkerServiceInst
} from 'src/s48/Core/s48WorkerServices/workerServices'
import { StoreObjectSubscriptionClass } from 'src/s48/Store/slices/common/storeObjectSubscriptionsClass'
import WindowManager from 'src/s48/Admin/s48ViewsDynamic/windows/WindowManager'
import * as moduleFuncs from 'src/s48/Store/slices/modules'

const CommonPage = props => {
  //console.log('CommonAppPage RERENDER', props)
  const { config, query, Components } = props
  const theme = useTheme()
  const { settings } = useSettings()
  const dispatch = useDispatch()
  const { user } = useAuth()
  //const { selectedModule, selectedSubNav } = useModules()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true)
  gqlSubscriptionWorkerServiceInst.initiateGQLSubscription()
  const storeEventSubscriber = StoreObjectSubscriptionClass.getInstance(dispatch)
  const storeGlobal = useSelector(state => state.global)
  //const modulesStore = useSelector(state => state.modules)
  const windowManagerRef = useRef()

  useEffect(() => {
    // For /app routes, config is undefined -> dispatch immediately
    // For /sy routes, wait until a non-null config is provided to avoid stale/lagging module loads
    if (!query?.appname) return
    if (typeof config === 'undefined' || config) {
      dispatch(moduleFuncs.loadModule({ appName: query.appname, config }))
    }
  }, [query?.appname, config])

  const openNewWindow = obId => {
    if (windowManagerRef.current) {
      windowManagerRef.current.openWindow(obId)
    }
  }

  const ability = useContext(AbilityContext)

  const abilitiesCan = abilitiesList => {
    try {
      const listAsObj = JSON.parse(abilitiesList)
      abilitiesList = listAsObj
    } catch (e) {
      console.error('abilitiesCan', e.message)
    }
    if (abilitiesList && abilitiesList.length) {
      for (const abilityRow of abilitiesList) {
        try {
          const action = abilityRow?.action
          const subject = abilityRow?.subject
          const can = ability.can(action, subject)
          if (can === true) {
            return true
          }
        } catch (e) {
          console.error('abilitiesCan', e.message)
        }
      }
      return false
    }
  }

  const lgAbove = useMediaQuery(theme.breakpoints.up('lg'))
  const mdAbove = useMediaQuery(theme.breakpoints.up('md'))
  const smAbove = useMediaQuery(theme.breakpoints.up('sm'))
  const hidden = useMediaQuery(theme.breakpoints.down('lg'))
  const leftSidebarWidth = 260
  const { skin, direction } = settings

  const handleLeftSidebarToggle = () => setLeftSidebarOpen(!leftSidebarOpen)

  return (
    <>
      <Head>
        <title>{storeGlobal?.appTitle ?? 'Loading'}</title>
      </Head>

      <Box
        sx={{
          width: '100%',
          display: 'flex',
          borderRadius: 0,
          overflow: 'hidden',
          position: 'relative',
          boxShadow: skin === 'bordered' ? 0 : 6,
          ...(skin === 'bordered' && { border: `1px solid ${theme.palette.divider}` })
        }}
      >
        <Components.SidebarLeft
          key={`sidebar-${query?.appname || 'na'}`}
          dispatch={dispatch}
          hidden={hidden}
          lgAbove={lgAbove}
          detailsOpen={detailsOpen}
          leftSidebarOpen={leftSidebarOpen}
          leftSidebarWidth={leftSidebarWidth}
          setDetailsOpen={setDetailsOpen}
          openNewWindow={openNewWindow}
          handleLeftSidebarToggle={handleLeftSidebarToggle}
          Components={Components}
          user={user}
          ability={ability}
          abilitiesCan={abilitiesCan}
        />
        <Components.Items
          key={`items-${query?.appname || 'na'}`}
          storeGlobal={storeGlobal}
          user={user}
          ability={ability}
          lgAbove={lgAbove}
          direction={direction}
          hidden={hidden}
          abilitiesCan={abilitiesCan}
          Components={Components}
        />
      </Box>
      <WindowManager
        ref={windowManagerRef}
        storeGlobal={storeGlobal}
        user={user}
        ability={ability}
        abilitiesCan={abilitiesCan}
        hidden={hidden}
        direction={direction}
        lgAbove={lgAbove}
        Components
        openNewWindow={openNewWindow}
        isWindow={true}
      />
    </>
  )
}

// Memoize the component based on config and query props
export default React.memo(CommonPage, (prevProps, nextProps) => {
  const prevName = prevProps?.query?.appname
  const nextName = nextProps?.query?.appname
  if (prevName !== nextName) return false
  if (prevProps.config !== nextProps.config) return false
  // If query reference changed but appname same and config same, allow skip
  return true
})
