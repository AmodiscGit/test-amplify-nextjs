import { useState, useEffect } from 'react'

import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'

import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'



//Used to lookup workflow roots
//Requires a value and set value input as props
export const WorkflowLookup = (props) => {
  const { value, setValue } = props
  const [workflowList, setWorkflowList] = useState([])

  console.log(`WorkflowLookup value`, value)

  useEffect(() => {
    const getWorkflowList = async (params) => {
      const workflowQuery = await gqlAPI.gqlAPIListByNameSpaceAndName('S48.SYS.WF.ROOT')
      //console.log(`WorkflowLookup workflowQuery`, workflowQuery)
      if (workflowQuery?.objects) {
        setWorkflowList(workflowQuery?.objects)
      }
    }
    getWorkflowList()
  }, [])

  const setWorkflowIdValue = (event) => {
    if (event?.target?.value) {
      //console.log(`setWorkflowIdValue event`, event.target)
      setValue(event.target.value)
    }
  }

  return (
    <>
      {workflowList?.length ? (
        <TextField
          name={'workflowSelect'}
          fullWidth
          select
          variant="standard"
          label={'Select workflow'}
          value={value}
          onChange={setWorkflowIdValue}
          style={{
            position: 'relative',
            "&::before": {
              content: "'▼'",
              position: "absolute",
              right: "25px",
              pointerEvents: "none"
            }
          }}
        >
          {
            workflowList.map((option, index) => (
              <MenuItem key={index} value={option.obId}>
                {option.objName}
              </MenuItem>
            )
            )}
        </TextField >
      ) : (<Typography>There are no workflows defined</Typography>)
      }</>
  )

}

export default WorkflowLookup
