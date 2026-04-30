import React, { use, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'

// ** MUI Imports
import Box from '@mui/material/Box'
import Alert from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Components
import Autocomplete from 'src/layouts/components/Autocomplete'
import ModeToggler from 'src/@core/layouts/components/shared-components/ModeToggler'
import UserDropdown from 'src/@core/layouts/components/shared-components/UserDropdown'
// import LanguageDropdown from 'src/@core/layouts/components/shared-components/LanguageDropdown'
import NotificationDropdown from 'src/@core/layouts/components/shared-components/NotificationDropdown'
import ShortcutsDropdown from 'src/@core/layouts/components/shared-components/ShortcutsDropdown'

// ** Hook Import
import { useAuth } from 'src/s48/Hooks/useAuth'
// Toast viewport is mounted by ToastProvider; use the hook to trigger toasts
import { useToasts } from 'src/s48/Admin/s48Hooks/appHooks'
import { ToastHost } from 'src/s48/Admin/s48Hooks/providers/ToastProvider'
import { activeModuleConfig } from 'src/s48/Store/slices/modules'
import { useModules } from 'src/s48/Admin/s48Hooks/hookImplementations/useModules'
import { appMessageEmitter } from 'src/s48/Admin/s48Emitters/toastEmitters'

const notifications = [
  {
    meta: 'Today',
    avatarAlt: 'Flora',
    title: 'Congratulation Flora! 🎉',
    avatarImg: '/images/avatars/4.png',
    subtitle: 'Won the monthly best seller badge'
  },
  {
    meta: 'Yesterday',
    avatarColor: 'primary',
    subtitle: '5 hours ago',
    avatarText: 'Robert Austin',
    title: 'New user registered.'
  },
  {
    meta: '11 Aug',
    avatarAlt: 'message',
    title: 'New message received 👋🏻',
    avatarImg: '/images/avatars/5.png',
    subtitle: 'You have 10 unread messages'
  },
  {
    meta: '25 May',
    title: 'Paypal',
    avatarAlt: 'paypal',
    subtitle: 'Received Payment',
    avatarImg: '/images/misc/paypal.png'
  },
  {
    meta: '19 Mar',
    avatarAlt: 'order',
    title: 'Received Order 📦',
    avatarImg: '/images/avatars/3.png',
    subtitle: 'New order received from John'
  },
  {
    meta: '27 Dec',
    avatarAlt: 'chart',
    subtitle: '25 hrs ago',
    avatarImg: '/images/misc/chart.png',
    title: 'Finance report has been generated'
  }
]

const AppBarContent = props => {
  //console.log('AppBarContent RERENDER src/s48Admin/s48Admin/Controls/AppBarContent.js', props)
  const store = useSelector(state => state.global)
  // ** Props
  const { selectedSubNav, selectedModule } = useModules()
  const { hidden, settings, saveSettings, toggleNavVisibility } = props
  const [isConnected, setIsConnected] = useState(true)
  const { showToast } = useToasts()

  // ** Hook
  const auth = useAuth()

  useEffect(() => {
    //to rerender
    //console.log("App bar useEffect store", store)
    //console.log('App bar useEffect selectedSubNav', selectedSubNav, selectedModule)
    // Example: showToast('Welcome', { color: 'success', severity: 'success' })
  }, [store, store.appTitle, selectedSubNav, selectedModule])

  // Bridge legacy toast emitter events to the ToastProvider so middleware-triggered toasts render
  useEffect(() => {
    const handleToastMessage = data => {
      try {
        const msg = data?.message || ''
        const duration = data?.duration ?? 5000
        const type = String(data?.type || '').toLowerCase()
        let severity = 'info'
        if (type === 'success') severity = 'success'
        else if (type === 'warning') severity = 'warning'
        else if (type === 'error') severity = 'error'
        else if (type === 'loading') severity = 'info'
        if (msg) showToast(msg, { severity, duration })
      } catch {}
    }

    appMessageEmitter.on('toastMessage', handleToastMessage)
    return () => appMessageEmitter.off('toastMessage', handleToastMessage)
  }, [showToast])

  useEffect(() => {
    console.log(`CONNECTION: `, isConnected)

    const updateOnlineStatus = () => {
      const online = navigator.onLine
      if (online !== isConnected) {
        setIsConnected(online)
      }
    }

    // Set initial connection status
    setIsConnected(navigator.onLine)

    // Add event listeners for online and offline events
    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)

    // Cleanup function to remove event listeners when component unmounts
    return () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
    }
  }, [isConnected])

  return (
    <>
      {isConnected ? (
        <Box
          sx={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative'
          }}
        >
          {/* Toasts overlay across the full app bar width */}
          <ToastHost />
          <Box className='actions-left' sx={{ mr: 2, display: 'flex', alignItems: 'center', position: 'relative' }}>
            {hidden && !settings.navHidden ? (
              <IconButton color='inherit' sx={{ ml: -2.75 }} onClick={toggleNavVisibility}>
                <Icon fontSize='1.5rem' icon={'tabler:menu-2'} />
              </IconButton>
            ) : (
              <>
                <Icon fontSize='1.8rem' icon={store.appIcon} sx={{ mr: 2 }} />
                <Typography variant='h6' sx={{ marginLeft: '5px' }}>
                  {store.appTitle}
                </Typography>
              </>
            )}
          </Box>

          <Box className='actions-right' sx={{ display: 'flex', alignItems: 'center' }}>
            {/* <LanguageDropdown settings={settings} saveSettings={saveSettings} /> */}

            {auth.user && (
              <>
                <Autocomplete hidden={hidden} settings={settings} />
                <ModeToggler settings={settings} saveSettings={saveSettings} />
                {/* <ShortcutsDropdown settings={settings} shortcuts={shortcuts} /> */}
                {/* <NotificationDropdown settings={settings} notifications={notifications} /> */}
                <UserDropdown settings={settings} />
              </>
            )}
          </Box>
        </Box>
      ) : (
        <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Alert severity='warning'>There is no connection to the internet</Alert>
        </Box>
      )}
    </>
  )
}

export default AppBarContent
