import React, { useState, useEffect } from 'react'
import { Box, Typography, IconButton, Tooltip, Collapse, Stack, Badge } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { useTheme } from '@mui/material/styles'

import { useLinks, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import PropertyGenericEditorModal from '../../../windows/devComponents/PropertyGenericEditorModal'
import LinkLineItem from './LinkLineItem'
import LinkEditDialog from './LinkEditDialog'

const LinkerControl = props => {
  //console.log(`LinkerControl props`, props?.linkList)
  const { prop, formObject } = props
  const linkList = prop?.linkList ?? prop?.links
  const direction = linkList?.direction || 'children' // Default to 'children' if not specified
  const theme = useTheme()
  const [expanded, setExpanded] = useState(true)
  //const [filteredList, setFilteredList] = useState(null)
  const { filteredLinks } = useLinks({ direction, obId: formObject?.obId, reason: linkList.reason })
  const { devMode } = useWindowManager()
  useEffect(() => {
    //console.log(`LinkGroupHeader linkList for ${linkList?.name}`, filteredLinks)
    //setFilteredList(filteredLinks)
  }, [filteredLinks])

  const handleLinkDialog = () => {
    props.openModal({
      component: <LinkEditDialog linkList={filteredLinks} linkGroup={linkList} {...props} />,
      width: 98,
      height: 90
    })
  }

  const handlePropEditOpenModal = () => {
    props.openModal({
      component: (
        <PropertyGenericEditorModal
          formObject={props.formObject}
          nameSpace={props.formObject.nameSpace}
          closeModal={props.closeModal}
          prop={prop}
        />
      ),
      width: 95,
      height: 90
    })
  }

  return (
    <Box
      sx={{
        width: '100%',

        bgcolor: 'background.paper',
        marginBottom: '0px'
      }}
    >
      <Box
        sx={{
          backgroundColor: theme.palette.secondary.light,
          color: theme.palette.secondary.contrastText,
          borderRadius: 1,
          p: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: 40
        }}
      >
        {/* Left side - expand button and title */}
        <Stack direction='row' alignItems='center' spacing={2} sx={{ flexGrow: 1 }}>
          <IconButton size='small' onClick={() => setExpanded(e => !e)} sx={{ color: 'inherit' }}>
            <Icon icon={expanded ? 'raphael:arrowup' : 'raphael:arrowdown'} />
          </IconButton>
          <Box sx={{ marginTop: '2px' }}>
            <Typography variant='subtitle1' sx={{ fontWeight: 400, whiteSpace: 'nowrap' }}>
              {linkList.name}
            </Typography>
          </Box>
          <Box>
            {filteredLinks?.length > 0 ? (
              <Badge sx={{ marginLeft: '15px' }} badgeContent={filteredLinks?.length} color='info' />
            ) : null}
          </Box>
          <Box sx={{ flexGrow: 1 }} />
          {!filteredLinks ? <Icon icon='line-md:loading-twotone-loop' /> : null}
          {devMode ? (
            <Stack direction='row' alignItems='center' spacing={1} sx={{ marginLeft: 2 }}>
              <Typography variant='caption'>{prop.key}</Typography>
              <IconButton size='small' onClick={handlePropEditOpenModal} sx={{ color: 'inherit' }}>
                <Icon icon='akar-icons:edit' fontSize={18} />
              </IconButton>
            </Stack>
          ) : null}
        </Stack>
        {/* Right side - add button */}
        <Tooltip title={linkList.toolTip || 'Add'}>
          <IconButton size='small' sx={{ color: 'inherit', flexShrink: 0 }} onClick={handleLinkDialog}>
            <Icon icon={'material-symbols:add'} />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Collapsible content below the header */}
      {filteredLinks?.length > 0 ? (
        <Collapse in={expanded}>
          <Box sx={{ mt: 1 }}>
            {filteredLinks.length > 0
              ? filteredLinks.map(item => (
                  <Box key={item} sx={{ mb: 1 }}>
                    {/* Render each linked item here */}
                    <LinkLineItem linkObj={item} config={linkList} direction={direction} />
                  </Box>
                ))
              : null}
          </Box>
        </Collapse>
      ) : null}
    </Box>
  )
}

export default LinkerControl

// {
//   allLinks.objects.length > 0 ? (
//     allLinks.objects.map(item => (
//       <>
//         <LinkLineItem
//           key={`linkLine-${item.obId}`}
//           obId={direction === 'parents' ? item.siloA : item.siloC}
//           config={props.prop?.linklist}
//           onViewClick={handleViewLinkedObjectClick}
//           //onEditClick={handleEditLink}
//         />
//       </>
//     ))
//   ) : (
//     <Alert severity='info'>No linked items found.</Alert>
//   )
// }
