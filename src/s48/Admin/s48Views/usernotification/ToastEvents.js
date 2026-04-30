import React, { useEffect } from 'react'

import { appMessageEmitter } from 'src/s48/Admin/s48Emitters/toastEmitters';
import chalk from 'chalk'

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

const ToastEvents = (props) => {
  let messageId = ''

  useEffect(() => {
    // Define the event handler inside useEffect
    const handleToastMessage = (data) => {
      //console.log("-->> EVENT SUB: toastMessage..", data)
      handleTrigger(data);
    }

    const handleToastMessageDismiss = (data) => {
      //console.log("-->> EVENT SUB: toastMessageDismiss..", data)
      handleDismiss(data);
    }


    // Subscribe to the event
    appMessageEmitter.on('toastMessage', handleToastMessage)
    appMessageEmitter.on('toastMessageDismiss', handleToastMessageDismiss)

    // Cleanup: Unsubscribe from the event when the component unmounts
    return () => {
      appMessageEmitter.off('toastMessage', handleToastMessage)
      appMessageEmitter.off('toastMessageDismiss', handleToastMessageDismiss)
    }
  }, [])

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

  const handleDismiss = (data) => {
    //console.log(chalk.black.bgBlueBright("-->> toastMessage dismiss"), data)
    toast.dismiss(data.id)
  }


  const handleTrigger = (data) => {
    //console.log(chalk.black.bgBlueBright("-->> toastMessage triggered"), data)
    if (!data?.type) {
      return toast(
        t => (
          <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {data?.userName ? (
                <AvatarComponent key={`toast-${data.messageId}`} name={data?.userName} />
              ) : null}
              <div>
                {data?.userName ? (
                  <Typography>{data?.userName}</Typography>) : null}
                <Typography variant='caption'>{data.message}</Typography>
              </div>
            </Box>
            <IconButton onClick={() => toast.dismiss(t.id)}>
              <Icon icon='tabler:x' fontSize={20} />
            </IconButton>
          </Box>
        ),
        { id: data?.customId ?? data.messageId },
        { position: 'bottom-right' },
        {
          duration: data?.duration ?? 5000 // 5 seconds
        },
        {
          style: {
            minWidth: '300px'
          }
        }
      )
    } else if (data.type === 'success') {
      return (
        toast.success(data?.message ?? 'Success', { id: data?.customId ?? data.messageId, position: 'bottom-right' })
      )
    } else if (data.type === 'loading') {
      toast.loading(data?.message ?? 'Loading', { id: data?.customId ?? data.messageId, position: 'bottom-right' })
    }
  }

  return (
    <>
    </>
  )
}

export default ToastEvents
