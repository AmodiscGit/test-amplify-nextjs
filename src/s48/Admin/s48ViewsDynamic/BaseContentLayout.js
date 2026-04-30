import { useState, useEffect, useCallback, useRef } from 'react'
import { useSelector } from 'react-redux'
// ** MUI Imports
import Box from '@mui/material/Box'

import Divider from '@mui/material/Divider'

import Backdrop from '@mui/material/Backdrop'

import CircularProgress from '@mui/material/CircularProgress'
import ContentAreaHeader from './ContentAreaHeader'

import Alerts from '../s48Views/usernotification/Alerts'

import { activeSubnav } from 'src/s48/Store/slices/modules'
import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'

const BaseContentLayout = props => {
  //console.log(`BaseContentLayout ViewsDynamic props`, props)
  const { Components } = props

  const subNav = useSelector(activeSubnav)

  const [ContentArea, setContentArea] = useState(null)
  const [refresh, setRefresh] = useState(false)

  useEffect(() => {
    //console.log('BaseContentLayout [Components, localActiveSub] Components:', Components)
    if (Components && subNav) {
      //console.log('Components, ', Components)
      //console.log('Setting content area, ', localActiveSub?.contentAreaControl)
      switch (subNav?.contentAreaControl) {
        case undefined:
          setContentArea(() => Components['ContentAreaA'])
          break
        default:
          setContentArea(() => Components[subNav.contentAreaControl]) //string ref to control
          break
      }
    }
  }, [Components, subNav])

  return (
    <>
      <Box sx={{ width: '100%', overflow: 'hidden', position: 'relative', '& .ps__rail-y': { zIndex: 5 } }}>
        <Box sx={{ height: '100%', backgroundColor: 'background.paper' }}>
          <ContentAreaHeader {...props} />
          <Divider sx={{ m: '0 !important' }} />
          <Box sx={{ p: 0, position: 'relative', overflowX: 'hidden', height: 'calc(100% - 7.625rem)' }}>
            <div style={{ position: 'fixed', right: '1015px', width: '20%', top: '10px', zIndex: 130000 }}>
              <Alerts {...props} />
            </div>
            {subNav && ContentArea ? (
              <>
                {ContentArea ? (
                  <ErrorBoundary>
                    {/* <Components.ContentAreaA {...props} /> */}
                    <ContentArea {...props} />
                  </ErrorBoundary>
                ) : null}
              </>
            ) : null}
            <Backdrop
              open={refresh}
              onClick={() => setRefresh(false)}
              sx={{
                zIndex: 5,
                position: 'absolute',
                color: 'common.white',
                backgroundColor: 'action.disabledBackground'
              }}
            >
              <CircularProgress color='inherit' />
            </Backdrop>
          </Box>
        </Box>
      </Box>
    </>
  )
}

export default BaseContentLayout
