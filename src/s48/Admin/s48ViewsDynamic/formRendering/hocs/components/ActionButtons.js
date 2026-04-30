import React from 'react'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import Icon from 'src/@core/components/icon'

const ActionButtons = ({ prop, formObject, isHovered, devMode, isMock, actionHandlers }) => {
  return (
    <>
      {/* Info button */}
      {(prop?.infotext || prop?.info) && isHovered ? (
        <Tooltip title={prop?.infotext ?? prop?.info}>
          <IconButton color='primary' size='small' sx={{ mt: 4 }}>
            <Icon icon='clarity:info-solid' />
          </IconButton>
        </Tooltip>
      ) : null}

      {/* Web search button */}
      {formObject[prop.key] && (prop?.webSearch || prop?.websearch) && !prop.openWeb ? (
        <Tooltip title={'Search web'}>
          <IconButton color='primary' size='small' sx={{ mt: 4 }} onClick={actionHandlers.handleWebSearch}>
            <Icon icon='lineicons:www-cursor' />
          </IconButton>
        </Tooltip>
      ) : null}

      {/* Open web button */}
      {formObject[prop.key] && prop.openWeb ? (
        <Tooltip title={prop?.openWeb?.toolTip ?? 'Open web page'}>
          <IconButton color='primary' size='small' sx={{ mt: 4 }} onClick={actionHandlers.handleOpenWeb}>
            <Icon icon={prop?.openWeb?.icon ?? 'humbleicons:url'} />
          </IconButton>
        </Tooltip>
      ) : null}

      {/* Open maps button */}
      {formObject[prop.key] && prop.openMap ? (
        <Tooltip title={'Open map'}>
          <IconButton color='primary' size='small' sx={{ mt: 4 }} onClick={actionHandlers.handleOpenMaps}>
            <Icon icon='lets-icons:map' />
          </IconButton>
        </Tooltip>
      ) : null}

      {/* Dev mode buttons */}
      {devMode === true && isHovered && isMock !== true ? (
        <Stack
          direction='column'
          sx={{
            position: 'absolute',
            right: '0px',
            marginTop: '0px',
            backgroundColor: 'rgba(255, 255, 255, 0.86)',
            borderRadius: '6px'
          }}
        >
          <Tooltip title='Open property info'>
            <IconButton color='primary' size='small' onClick={actionHandlers.handleOpenModal}>
              <Icon icon='akar-icons:edit' fontSize='18px' />
            </IconButton>
          </Tooltip>
          <Tooltip title='Create new field'>
            <IconButton
              color='primary'
              size='small'
              sx={{ marginTop: '-6px' }}
              onClick={actionHandlers.handleOpenAddModal}
            >
              <Icon icon='akar-icons:plus' fontSize='18px' />
            </IconButton>
          </Tooltip>
        </Stack>
      ) : null}

      {/* Object lookup/ref popup button */}
      {(prop?.type === 'OBJLOOKUP' || prop?.type === 'OBJREF') &&
      prop?.lookup?.showpop !== false &&
      formObject[prop.key] &&
      ((prop.lookup.showpop && isHovered) || prop?.lookup?.popPinned === true || prop?.lookup?.pinPop === true) ? (
        <Tooltip title='Show details'>
          <IconButton color='primary' size='small' sx={{ mt: 4 }} onClick={actionHandlers.handleOpenWindowEdit}>
            <Icon icon='fluent:open-12-regular' />
          </IconButton>
        </Tooltip>
      ) : null}
    </>
  )
}

export default ActionButtons
