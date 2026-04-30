import { use, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { Box, IconButton, Stack, Typography, TextField, Button } from '@mui/material'
import Tab from '@mui/material/Tab'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'
import Icon from 'src/@core/components/icon'

import { useObjectAndMeta, useListByParent, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import { handleDynamicAction } from 'src/s48/Store/slices/global'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

import WorkflowSidePanelItems from './WorkflowSidePanelItems'

const WorkflowSidePanel = props => {
  const { tab, drawerOpen, setDrawerOpen, selectedNode, focusNode } = props
  //console.log('WorkflowSidePanel selectedNode', selectedNode)
  const dispatch = useDispatch()
  const { openWindow } = useWindowManager()
  //const [children, setChildren] = useState(null)
  const [addMode, setMode] = useState(null)
  const [tabValue, setTabValue] = useState(tab ?? 'INFO')
  // Local draft state for debounced edits
  const [draftValues, setDraftValues] = useState({})
  const commitTimerRef = useRef(null)

  const { formObject, metaData } = useObjectAndMeta(selectedNode?.key != null ? String(selectedNode.key) : undefined)
  const selectedObject = formObject
  const children = useListByParent({ parentId: selectedNode?.key != null ? String(selectedNode.key) : undefined })

  // const targetWorkflow = useObject(selectedObject?.gotowf || '')

  useEffect(() => {
    if (children && metaData) {
      //console.log(`WorkflowSidePanel children, metaData`, { children })
      if (+metaData?.childLimit < 1) {
        setMode('NOADD')
      } else if (children.count >= +metaData?.childLimit) {
        setMode('INSERT')
        // console.log('INSERT')
      } else {
        setMode('ADD')
        //console.log('ADD')
      }
    }
  }, [children, metaData])

  // useEffect(() => {
  //   console.log(`WorkflowSidePanel addMode`, { addMode })
  // }, [addMode])

  // Seed draft values when selection changes (or when panel opens)
  useEffect(() => {
    if (!selectedObject) return
    setDraftValues({
      objName: selectedObject?.objName ?? '',
      buttontext: selectedObject?.buttontext ?? '',
      notes: selectedObject?.notes ?? ''
    })
  }, [selectedObject, selectedObject?.obId])

  // Debounced commit of draft values to the underlying object
  useEffect(() => {
    if (!selectedObject) return
    if (commitTimerRef.current) clearTimeout(commitTimerRef.current)
    commitTimerRef.current = setTimeout(() => {
      try {
        // Only assign when values differ
        Object.entries(draftValues || {}).forEach(([key, value]) => {
          if (value !== undefined && selectedObject[key] !== value) {
            selectedObject[key] = value
          }
        })
      } catch (err) {
        // swallow assignment errors (e.g., read-only props)
      }
    }, 500) // 500ms debounce

    return () => {
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current)
    }
  }, [draftValues, selectedObject])

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue)
  }

  const handleOnChange = e => {
    const { name, value } = e.target
    // Update local draft immediately for smooth typing; commit is debounced
    setDraftValues(prev => ({ ...prev, [name]: value }))
  }

  const handleSave = () => {
    const fallbackObId = selectedObject?.obId ?? (selectedNode?.key != null ? String(selectedNode.key) : undefined)
    if (selectedObject?.save) {
      selectedObject.save()
    } else if (fallbackObId) {
      dispatch(objectFunctions.saveObject({ obId: fallbackObId }))
    }
  }

  const handleSaveAndClose = () => {
    const fallbackObId = selectedObject?.obId ?? (selectedNode?.key != null ? String(selectedNode.key) : undefined)
    if (selectedObject?.save) {
      selectedObject.save()
    } else if (fallbackObId) {
      dispatch(objectFunctions.saveObject({ obId: fallbackObId }))
    }
    setDrawerOpen(false)
  }

  const handleCancel = () => {
    if (selectedObject?.cancel) {
      selectedObject.cancel()
    } else {
      const obId = selectedObject?.obId ?? (selectedNode?.key != null ? String(selectedNode.key) : undefined)
      if (obId) dispatch(objectFunctions.revertEdit({ obId }))
    }
  }

  const handleNewObject = dynamicAction => {
    console.log('handleNewObject', dynamicAction)
    const obj = { ...dynamicAction.object, parentId: selectedObject.obId }
    const action = { ...dynamicAction, object: obj }
    if (addMode === 'INSERT') {
      action['insertBefore'] = children[0]?.obId
    }
    console.log(`New object...`, obj)
    dispatch(handleDynamicAction({ dynamicAction: action, object: obj }))
  }

  const handleOpenWorkflow = () => {
    //console.log('handleOpenWorkflow', targetWorkflow) // Open the workflow in a new tab.

    openWindow(selectedObject?.gotowf)
  }

  const handleGotoClick = () => {
    focusNode(selectedObject?.gotonode)
  }

  const getButtonText = buttontext => {
    if (addMode === 'INSERT') {
      return buttontext.replace('Add', 'Insert')
    } else return buttontext
  }

  return (
    <>
      {drawerOpen && metaData && addMode ? (
        <Box
          sx={{
            position: 'absolute',
            top: -80,
            right: 10,
            width: 400,
            padding: '15px',
            height: '100%',
            bgcolor: 'background.paper',
            //boxShadow: 3,
            //p: 2,
            zIndex: 10,
            opacity: 0.9
          }}
        >
          <Stack direction='row' spacing={2} alignItems='center' sx={{ backgroundColor: 'primary' }}>
            {/* <Typography variant='caption' sx={{ marginTop: '65px' }}>
              {addMode} ... Children: {children?.length} ... Limit: {metaData?.childLimit}
            </Typography> */}
            <Typography variant='caption' sx={{ marginTop: '65px' }}>
              {selectedObject?.obId}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <IconButton size='small' onClick={() => setDrawerOpen(false)} sx={{ alignSelf: 'flex-end' }}>
              <Icon icon='material-symbols:close-rounded' />
            </IconButton>
          </Stack>
          <Stack direction='row' spacing={2}>
            <Icon icon={metaData?.icon} />
            <Typography>{selectedObject?.objName}</Typography>
          </Stack>
          <TabContext value={tabValue}>
            <TabList onChange={handleTabChange}>
              <Tab value='INFO' label='Info' />
              <Tab value='ADD' label='Add' />
              {selectedObject?.nameSpace === 'S48.SYS.WF.NODE' ? <Tab value='ITEMS' label='Items' /> : null}
            </TabList>
            <TabPanel value='INFO' sx={{ padding: 1, marginTop: 2 }}>
              <Stack direction='column' spacing={4}>
                <TextField
                  variant='standard'
                  label='Name'
                  name='objName'
                  value={draftValues?.objName ?? selectedObject?.objName ?? ''}
                  onChange={handleOnChange}
                />
                {selectedObject.nameSpace === 'S48.SYS.WF.ACTION' ? (
                  <TextField
                    variant='standard'
                    label='Button text'
                    name='buttontext'
                    value={draftValues?.buttontext ?? selectedObject?.buttontext ?? ''}
                    onChange={handleOnChange}
                  />
                ) : null}
                {selectedObject.nameSpace === 'S48.SYS.WF.GOTOWORKFLOW' ? (
                  <Stack direction={'row'} spacing={2}>
                    <TextField
                      variant='standard'
                      label='Target Workflow'
                      name='notes'
                      inputProps={{ readOnly: true }}
                      value={selectedObject?.gotowf ?? ''}
                    />
                    <IconButton size='small' onClick={handleOpenWorkflow}>
                      <Icon icon='material-symbols:open-in-new' />
                    </IconButton>
                  </Stack>
                ) : null}
                {selectedObject.nameSpace === 'S48.SYS.WF.GOTO' ? (
                  <Stack direction={'row'} spacing={2}>
                    <TextField
                      variant='standard'
                      label='Target Workflow'
                      name='notes'
                      inputProps={{ readOnly: true }}
                      value={selectedObject?.gotonode ?? ''}
                    />
                    <IconButton size='small' onClick={handleGotoClick}>
                      <Icon icon='hugeicons:node-move-up' />
                    </IconButton>
                  </Stack>
                ) : null}
                <TextField
                  variant='standard'
                  label='Notes'
                  name='notes'
                  multiline
                  rows={4}
                  value={draftValues?.notes ?? selectedObject?.notes ?? ''}
                  onChange={handleOnChange}
                />
                {selectedObject.isEdited ? (
                  <Stack direction={'row'} spacing={2}>
                    <Button onClick={handleCancel}>Cancel</Button>
                    <Button onClick={handleSave}>Save</Button>
                    <Button onClick={handleSaveAndClose}>Save & Close</Button>
                  </Stack>
                ) : null}
              </Stack>
            </TabPanel>
            <TabPanel value='ADD'>
              {/* Render the stack of action buttons from metaData.actions */}
              {metaData?.actions && (
                <Stack direction='column' spacing={2} sx={{ marginTop: 2 }}>
                  {metaData.actions.map((action, index) => (
                    <Button
                      key={index}
                      variant='contained'
                      color={action.color ? action.color : 'primary'}
                      onClick={() => {
                        handleNewObject(action)

                        // Place your action creation logic here. For example:
                        // createNewAction(action.object, selectedObject)
                      }}
                      title={action.tooltip || ''}
                    >
                      {getButtonText(action.buttontext)}
                    </Button>
                  ))}
                </Stack>
              )}
            </TabPanel>
            <TabPanel value='ITEMS' sx={{ padding: 1, marginTop: 2 }}>
              <WorkflowSidePanelItems node={selectedObject} />
            </TabPanel>
          </TabContext>
        </Box>
      ) : (
        <Typography variant='caption'>Loading node info...</Typography>
      )}
    </>
  )
}

export default WorkflowSidePanel
