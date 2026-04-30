import { Typography } from '@mui/material'
import useWindowStyles from './WindowStyles'
import { useObject, useWindowManager } from '../../s48Hooks/appHooks'

export const WindowDebugInfo = props => {
  const { windowDebugStyle } = useWindowStyles({})
  const formObject = useObject(props?.id)
  const { devMode } = useWindowManager(props?.id)

  return (
    <>
      {devMode ? (
        <div style={windowDebugStyle}>
          <Typography variant='caption' sx={{ color: 'white' }}>
            {`obId: ${formObject?.obId} | vid: ${formObject?.vid} | parentId: ${formObject?.parentId} | nodeId: ${formObject?.nodeId} | nameSpace: ${formObject?.nameSpace}`}
          </Typography>
        </div>
      ) : null}
    </>
  )
}

export default WindowDebugInfo
