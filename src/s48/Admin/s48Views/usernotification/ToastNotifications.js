import React, { useEffect } from 'react'
// ** MUI Imports
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Avatar from '@mui/material/Avatar'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import MuiAvatar from '@mui/material/Avatar'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

// ** Third Party Components
import toast from 'react-hot-toast'

import { stringToColor } from 'src/s48/Core/s48Utilities/colorUtils'

const ToastNotifications = (props) => {
  const { store } = props

  useEffect(() => {
    if (store?.toastEvent) {
      //console.log("TOAST TIME!!!", store?.toastEvent)
      handleTrigger()
    }

  }, [store?.toastEvent])

  const getInitials = (name) => {
    const parts = name.split(' ');
    return parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0][0];
  };

  const AvatarComponent = ({ name, tooltip }) => {
    const color = stringToColor(name, 'light'); // or 'dark' as needed
    const userAvatarStyle = { marginRight: 3, width: 40, height: 40, fontSize: '14px', backgroundColor: color };
    return (
      <MuiAvatar sx={userAvatarStyle}>{getInitials(name)}</MuiAvatar>
    );
  };

  const handleTrigger = () => {
    return toast(
      t => (
        <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {store?.toastEvent?.userName ? (
              <AvatarComponent key={`toast-${store?.toastEvent?.timestamp}`} name={store?.toastEvent?.userName} />
            ) : null}
            <div>
              {store?.toastEvent?.userName ? (
                <Typography>{store?.toastEvent?.userName}</Typography>) : null}
              <Typography variant='caption'>{store?.toastEvent.message}</Typography>
            </div>
          </Box>
          <IconButton onClick={() => toast.dismiss(t.id)}>
            <Icon icon='tabler:x' fontSize={20} />
          </IconButton>
        </Box>
      ),
      {
        duration: 5000 // 5 seconds
      },
      {
        style: {
          minWidth: '300px'
        }
      }
    )
  }

  return (
    <>
    </>
  )
}

export default ToastNotifications
