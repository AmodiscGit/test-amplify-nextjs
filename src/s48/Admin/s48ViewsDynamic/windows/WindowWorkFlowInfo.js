import { useState, useEffect } from 'react'
import { Typography, IconButton, Box, Stack } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { useObject } from '../../s48Hooks/appHooks'

export const WindowWorkflowInfo = props => {
  //console.log('WindowWorkflowInfo props', props)
  const [ntuPanelVisible, setNtuPanelVisible] = useState(false)
  const workflowNode = useObject(props.nodeId)

  // useEffect(() => {
  //   console.log('WindowWorkflowInfo workflowNode', workflowNode)
  // }, [workflowNode])

  return (
    <Stack direction='column' sx={{ width: '100%', alignItems: 'flex-start' }}>
      <Stack direction='row' sx={{ width: '100%' }}>
        <Box sx={{ marginTop: '3px', marginLeft: '10px' }}>
          <Icon icon='lucide:workflow' fontSize='18px' />
        </Box>
        <Typography sx={{ color: 'gray', marginLeft: '10px', display: 'inline-block' }}>
          {workflowNode?.objName}
        </Typography>
        {workflowNode?.ntu && (
          <IconButton
            onClick={() => setNtuPanelVisible(prev => !prev)}
            size='small'
            sx={{ marginLeft: '8px', marginTop: '-5px', color: 'gray' }}
          >
            <Icon icon={ntuPanelVisible ? 'material-symbols:help-center' : 'material-symbols:help-center-outline'} />
          </IconButton>
        )}
      </Stack>
      {ntuPanelVisible && (
        <Box sx={{ width: '100%', marginTop: '8px' }}>
          <Typography sx={{ color: 'gray', marginLeft: '10px', display: 'inline-block' }}>
            {workflowNode?.ntu}
          </Typography>
        </Box>
      )}
    </Stack>
  )
}

export default WindowWorkflowInfo
