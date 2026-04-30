import { Stack, Typography, Box } from '@mui/material'
import { useWorkflowNodeList, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

export const WorkflowSidePanelItems = props => {
  const { openWindow } = useWindowManager()
  //const wfNodeLists = useListByWorkflowNode({ nodeId: props.node?.obId })

  const nodeItems = useWorkflowNodeList({ nodeId: props.node.obId })

  // useEffect(() => {
  //   console.log('wfNodeLists', wfNodeLists)
  // }, [wfNodeLists])

  const handleRowClick = obj => {
    //console.log('Row clicked:', obj)
    openWindow(obj.obId)
  }

  return (
    <>
      <Typography display='inline'>Items in node: {nodeItems?.count ?? '0'}</Typography>
      <Stack spacing={1} mt={2} padding={0}>
        {nodeItems?.objects?.map((obj, index) => (
          <div
            key={index}
            onClick={() => handleRowClick(obj)}
            style={{ padding: '1px', cursor: 'pointer' }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f5f5f5')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <Box>
              <Typography display='inline' variant='body1'>
                {obj.objName}
              </Typography>
            </Box>
          </div>
        ))}
      </Stack>
    </>
  )
}

export default WorkflowSidePanelItems
