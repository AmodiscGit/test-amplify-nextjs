import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import Switch from '@mui/material/Switch'
import Tooltip from '@mui/material/Tooltip'
import FormControlLabel from '@mui/material/FormControlLabel'

import useWindowManager from '../../../s48Hooks/hookImplementations/useWindowManager'

// const styles = {
//   marginTop: '-5px',
//   px: 4,
//   width: '100%',
//   display: 'flex',
//   alignItems: 'center',
//   //color: 'text.primary',
//   textDecoration: 'none',
//   '& svg': {
//     mr: 2.5,
//     //color: 'text.primary'
//   }
// }

export const DevModeSwitch = () => {
  const store = useSelector(state => state.global)
  const { devMode, setDevModeOff, setDevModeOn } = useWindowManager()

  const handleDevModeChange = event => {
    if (event.target.checked === true) {
      setDevModeOn()
    } else {
      setDevModeOff()
    }
  }

  return (
    <Box>
      <Tooltip title={`Toggle dev mode`}>
        <FormControlLabel control={<Switch checked={devMode} onChange={handleDevModeChange} />} />
      </Tooltip>
    </Box>
  )
}

export default DevModeSwitch
