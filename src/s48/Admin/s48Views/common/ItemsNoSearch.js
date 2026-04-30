import { Fragment, useState } from 'react'

// ** MUI Imports
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Button from '@mui/material/Button'
import Input from '@mui/material/Input'
import Avatar from '@mui/material/Avatar'
import Divider from '@mui/material/Divider'
import Tooltip from '@mui/material/Tooltip'
import Backdrop from '@mui/material/Backdrop'
import Checkbox from '@mui/material/Checkbox'
import { styled } from '@mui/material/styles'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'
import ListItem from '@mui/material/ListItem'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Third Party Imports
import PerfectScrollbar from 'react-perfect-scrollbar'

// ** Custom Components Imports
import OptionsMenu from 'src/@core/components/option-menu'

// ** Email App Component Imports
import { setTimeout } from 'timers'

// const ScrollWrapper = ({ children, hidden }) => {
//   if (hidden) {
//     return <Box sx={{ height: '100%', overflowY: 'auto', overflowX: 'hidden' }}>{children}</Box>
//   } else {
//     return <PerfectScrollbar options={{ wheelPropagation: false, suppressScrollX: true }}>{children}</PerfectScrollbar>
//   }
// }

const ItemsNoSearch = props => {
  console.log(`ItemsNoSearch props`, props)
  const { store, hidden, lgAbove, handleLeftSidebarToggle, Components } = props

  const appTypeName = 'objects'
  // ** State
  const [query, setQuery] = useState('') //TODO: move to store?
  const [refresh, setRefresh] = useState(false)

  return (
    <Box sx={{ width: '100%', overflow: 'hidden', position: 'relative', '& .ps__rail-y': { zIndex: 5 } }}>
      BOOOP
      <Box sx={{ height: '100%', backgroundColor: 'background.paper' }}>
        <Box sx={{ px: 5, py: 3.75 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
            <Grid container spacing={1}>
              <Grid item>
                {lgAbove ? null : (
                  <IconButton onClick={handleLeftSidebarToggle} sx={{ mr: 1, ml: -2 }}>
                    <Icon icon='tabler:menu-2' fontSize={20} />
                  </IconButton>
                )}
              </Grid>
              <Components.ItemMainButtons store={store} />
            </Grid>
          </Box>
        </Box>
        <Divider sx={{ m: '0 !important' }} />
        <Box sx={{ p: 0, position: 'relative', overflowX: 'hidden', height: 'calc(100% - 1.625rem)' }}>
          <Components.ContentAreaA {...props} />
          <Components.Drawer {...props} />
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
  )
}

export default ItemsNoSearch
