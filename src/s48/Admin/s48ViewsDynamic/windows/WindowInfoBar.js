import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { Typography, IconButton, Stack, Tooltip } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { useObjectAndMeta } from '../../s48Hooks/appHooks'
import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

const WindowInfoBar = props => {
  const { id } = props
  const router = useRouter()
  const { formObject, metaData } = useObjectAndMeta(id)
  const { panelObId, devMode } = useWindowManager(id)
  const [barObjectTitle, setBarObjectTitle] = useState('Loading ...')

  const windowInfoStyle = {
    display: 'flex',
    alignItems: 'left',
    justifyContent: 'left',
    color: 'white',
    height: '45px',
    padding: '5px 5px 5px 15px',
    transition: 'background-color 2s ease'
  }

  useEffect(() => {
    if (formObject && metaData) {
      if (metaData?.titledisplay) {
        const title = renderTemplateString(metaData.titledisplay, formObject)
        setBarObjectTitle(`${metaData?.taskbartip ?? ''} :: ${title}`)
      } else {
        setBarObjectTitle(`${metaData?.taskbartip ?? ''} :: ${formObject?.objName ?? ''} `)
      }
    }
  }, [formObject, metaData])

  const renderTemplateString = (template, obj) => {
    if (!template || !obj) return ''
    return template.replace(/\$\{([^}]+)\}/g, (_, key) => obj[key] ?? '')
  }

  const getIcon = () => {
    if (metaData) {
      return metaData?.icon ?? 'gg:file-document'
    } else {
      return 'svg-spinners:180-ring'
    }
  }

  const handleNavigate = () => {
    if (metaData?.moduleURL && router.asPath != metaData.moduleURL) {
      router.push(metaData.moduleURL)
    }
  }

  return (
    <div
      style={{
        ...windowInfoStyle,
        backgroundColor: metaData?.infoColor ?? 'gray',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        {metaData?.moduleURL ? (
          <div onClick={() => router.push(metaData.moduleURL)} style={{ cursor: 'pointer' }}>
            <Icon icon={getIcon()} fontSize={'30'} />
          </div>
        ) : (
          <Icon icon={getIcon()} fontSize={'30'} />
        )}
        <Typography sx={{ color: 'white', marginLeft: '10px', marginTop: '0px' }}>{barObjectTitle}</Typography>
        {devMode ? (
          <Typography variant='caption' sx={{ color: 'white', marginLeft: '20px', marginTop: '5px' }}>
            {formObject?.middlename} {`obid:${formObject?.obId} pid:${formObject?.parentId} panelId:${panelObId}`}
          </Typography>
        ) : null}
      </div>

      {/* Fixed the structure here - properly nesting the Typography elements */}
      <Stack direction='row'>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: 120 }}>
          <Typography
            variant='caption'
            sx={{
              color: 'rgba(255,255,255,0.7)',
              marginTop: '3px',
              marginRight: '10px',
              whiteSpace: 'nowrap',
              textAlign: 'right'
            }}
          >
            {formObject?.editor}
          </Typography>
          <Typography
            variant='caption'
            sx={{
              color: 'rgba(255,255,255,0.7)',
              marginTop: '-5px',
              marginRight: '10px',
              whiteSpace: 'nowrap',
              textAlign: 'right'
            }}
          >
            {formObject?.updatedAtRelative}
          </Typography>
        </div>
        {metaData?.moduleURL && router.asPath !== metaData.moduleURL ? (
          <Tooltip title='Navigate to Module' placement='right'>
            <IconButton
              onClick={handleNavigate}
              variant='outlined'
              size='small'
              sx={{
                color: 'white',
                height: '40px',
                width: '40px',
                borderColor: 'white',
                '&:hover': {
                  borderColor: 'white',
                  backgroundColor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              <Icon icon='mdi:arrow-right' />
            </IconButton>
          </Tooltip>
        ) : null}
      </Stack>
    </div>
  )
}

export default WindowInfoBar
