//Control to repeat a template of sub objects...
//need the Add text...
//where the repeat data is coming from... (subObs.XXX)// array name...
//will create array if it does not exist...
//max items
import { useEffect, useState } from 'react'
import { cloneDeep } from 'lodash'
// ** MUI Imports
import Stack from '@mui/material/Stack'
import Card from '@mui/material/Card'
import Box from '@mui/material/Box'
import CardActions from '@mui/material/CardActions'
import CardContent from '@mui/material/CardContent'
import Collapse from '@mui/material/Collapse'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import ControlRenderer from '../ControlRenderer'
import { useDispatch } from 'react-redux'

// ** Icon Imports
import Icon from 'src/@core/components/icon'
//import { Typo } from '../ControlRendererDesign';

//a read only repeater that dedupes based on a property
const SubDedupeRepeaterControl = props => {
  const { store, setProperty, setProperties, storeGlobal, prop, ability, abilitiesCan, Components } = props
  const { formObject, selectedWfNodeObject, selectedWfLayoutObject, wfLayout } = store
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const dispatch = useDispatch()

  useEffect(() => {
    //console.log("Repeater for array", prop?.repGroupName)
    //console.log("Repeater formObject", formObject)
    if (prop?.repeater?.repGroupName) {
      if (!formObject.subObs[prop?.repeater?.repGroupName]) {
        setProperty(`subObs.${prop?.repeater?.repGroupName}`, {})
      }
    }
    //console.log("Repeater formObject", formObject)
  }, [prop?.repeater?.repGroupName])

  // useEffect(() => {
  //   //console.log("prop.repGroupName", prop.repGroupName)
  //   //console.log("formObject.subObs", formObject.subObs)
  //   //console.log("formObject.subObs[prop.repGroupName]", formObject.subObs[prop.repGroupName])
  // }, [formObject.subObs[prop?.repeater?.repGroupName]])

  const getNewId = () => {
    let dateNum = Date.now()
    let result = ''
    while (dateNum > 0) {
      // Calculate the character position and prepend it to the result
      let charCode = 65 + (--dateNum % 26) // 65 is the charCode for 'A'
      result = String.fromCharCode(charCode) + result
      dateNum = Math.floor(dateNum / 26)
    }
    return result
  }

  const removeItem = params => {
    console.log('Remove item', params.key)
    console.log('prop?.repeater?.repGroupName', prop?.repeater?.repGroupName)

    setDeleteConfirm(null)
  }

  const currentLength = () => {
    return Object.keys(formObject.subObs[prop?.repeater?.repGroupName])?.length ?? 0
  }

  const getItemProps = params => {
    //Builds each individual rep control array
    //correctly defines the key of the property by adding the
    //repGroupName and the objectkey
    //parses the logic to correct the keys
    const controls = []
    if (prop?.repcontrols) {
      prop.repcontrols.forEach(control => {
        let newPropdef = cloneDeep(control)
        newPropdef.key = `subObs.${prop.repeater.repGroupName}.${params.key}.${control.key}`
        if (control.type === 'CALC' || control.type === 'CALCTEXT') {
          let logic = control?.calc?.logic
          if (logic) {
            if (prop?.repeater?.repGroupName) {
              logic = logic.replace(/\[REPGROUP\]/g, prop?.repeater?.repGroupName)
            }
            if (params.key) {
              logic = logic.replace(/\[REPID\]/g, params.key)
            }
            //console.log("Parsed logic", logic)
            //console.log("Existing control array", newPropdef)
            newPropdef.calc.logic = logic
          }
        }
        controls.push(newPropdef)
      })
    }
    //console.log("Panel props", controls)
    return controls
  }

  const itemControl = params => {
    //params.key is the objectId and the property name
    const controls = getItemProps({ key: params.key })
    console.log(`Repeater row ${prop.key}`, prop)
    return (
      <Card key={`subcard-${params.key}`}>
        {/* {prop?.repeater?.showHeader !== false && deleteConfirm === params.key ? (
          <CardActions disableSpacing sx={{ marginBottom: '30px', backgroundColor: '#ff5c64', height: '30px', display: 'flex', justifyContent: 'flex-end' }}>

            <Button sx={{ marginTop: '12px', color: 'white' }} variant='outline' size='small' onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button sx={{ marginTop: '12px', color: 'white' }} variant='outline' size='small' onClick={() => removeItem(params)}>Confirm delete</Button>
          </CardActions>
        ) : null} */}
        {prop?.repeater?.showHeader !== false && deleteConfirm !== params.key ? (
          <CardActions
            disableSpacing
            sx={{
              marginBottom: '30px',
              backgroundColor: '#f5f5f5',
              height: '30px',
              display: 'flex',
              justifyContent: 'flex-end'
            }}
          >
            {prop?.repeater?.showDelete !== false ? (
              <IconButton aria-label='delete' sx={{ marginTop: '8px' }} onClick={() => setDeleteConfirm(params.key)}>
                <Icon icon='tabler:trash' />
              </IconButton>
            ) : null}
            {prop?.repeater?.showCollapse !== false ? (
              <IconButton aria-label='share' sx={{ marginTop: '8px', marginRight: '-20px' }}>
                <Icon icon='octicon:chevron-up-12' />
              </IconButton>
            ) : null}
          </CardActions>
        ) : null}

        <CardContent>
          {/* <Grid container spacing={0} sx={{ marginTop: '-30px' }} >
            <Grid item xs={12} sx={{ width: '120%', display: 'flex', justifyContent: 'flex-end', backgroundColor: 'lightblue' }}>
              <IconButton
                size='small'
                aria-label='collapse'
                sx={{ color: 'text.secondary' }}
                onClick={() => removeItem(params.key)}
              >
                <Icon fontSize={20} icon={'mi:delete'} />
              </IconButton>
            </Grid>
          </Grid> */}
          <Grid container spacing={2} sx={{ marginTop: '-30px' }}>
            {controls.map((propDef, index) => (
              <ControlRenderer
                key={`grd-${propDef.key}|${index}`}
                prop={propDef}
                setProperty={setProperty}
                setProperties={setProperties}
                formObject={formObject}
                store={store}
                storeGlobal={storeGlobal}
                dispatch={dispatch}
                layoutObject={selectedWfLayoutObject}
                Components={Components}
                ability={ability}
                abilitiesCan={abilitiesCan}
              />
            ))}
          </Grid>
        </CardContent>
      </Card>
    )
  }

  const addNewItem = () => {
    const newId = getNewId()
    setProperty(`subObs.${prop.repeater.repGroupName}.${newId}.id`, newId)
  }

  return (
    <Stack spacing={2} key={`subrep-${prop.key}`}>
      {formObject.subObs &&
        formObject.subObs[prop?.repeater?.repGroupName] &&
        Object.keys(formObject.subObs[prop?.repeater?.repGroupName]).map(
          (
            key,
            index //key will be the id of the object
          ) => itemControl({ key, index })
        )}
      {prop?.repeater?.showAdd !== false ? <Button onClick={addNewItem}>Add item</Button> : null}
    </Stack>
  )
}

export default SubDedupeRepeaterControl
