import { useState, useEffect } from 'react'
// MUI Imports
import Grid from '@mui/material/Grid'
import FormGroup from '@mui/material/FormGroup'
import FormControlLabel from '@mui/material/FormControlLabel'

import SubNavActionsAvailable from './SubNavActionsAvailable'
import SubNavActionsUsed from './SubNavActionsUsed'

export const SubNavActionList = props => {
  console.log(`SubNavActionList props`, props)
  const { formObject, item, handleActionChange } = props
  const [availableList, setAvailableList] = useState([])
  const [selectedList, setSelectedList] = useState([])

  useEffect(() => {
    if (formObject?.moduleactiondefs) {
      try {
        const availableParse = JSON.parse(formObject?.moduleactiondefs)
        setAvailableList(availableParse)
      } catch (error) {}
    }
  }, [formObject?.moduleactiondefs])

  useEffect(() => {
    if (item?.actions) {
      try {
        setSelectedList(item.actions)
      } catch (error) {}
    }
  }, [item.actions])

  const addToSelected = id => {
    const existing = selectedList.find(tid => tid === id) //check already doesnt exist
    if (!existing) {
      const list = [...selectedList]
      list.push(id)
      handleActionChange(list)
      setSelectedList(list)
    }
  }

  const removeFromSelected = id => {
    const list = selectedList.filter(tid => tid !== id)
    handleActionChange(list)
    setSelectedList(list)
  }

  return (
    <Grid container>
      <Grid item xs={6}>
        <SubNavActionsUsed
          selectedList={selectedList}
          availableList={availableList}
          removeFromSelected={removeFromSelected}
        />
      </Grid>
      <Grid item xs={6}>
        <SubNavActionsAvailable
          addToSelected={addToSelected}
          removeFromSelected={removeFromSelected}
          selectedList={selectedList}
          availableList={availableList}
        />
      </Grid>
    </Grid>
  )
}

export default SubNavActionList
