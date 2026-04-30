import { useEffect, useState, useRef, useMemo } from 'react'
import debounce from 'lodash/debounce'
import isEqual from 'lodash/isEqual'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
// ** Icon Imports
import Icon from 'src/@core/components/icon'

import numeral from 'numeral' //http://numeraljs.com/
import jsonLogic from 'json-logic-js'
//https://jsonlogic.com/operations.html#if
//use this to calculate values///
//maths or string concat
//visible non vis
//persist / not persist

import InputEditButton from '../adminControls/InputEditButton'
import { ConsoleLogger } from '@aws-amplify/core'

export const CalcControl = props => {
  //console.log("useEffect TEXT control render")
  const { prop, setProperty, formObject, store, storeGlobal, canUpdate, designMode, ability } = props
  const [isHovered, setIsHovered] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [calcValue, setCalcValue] = useState('')
  const prevCalcResult = useRef()

  useEffect(() => {
    const calcResult = runLogic()
    //const logicFields = extractFieldsFromJsonLogic
    //console.log("CALC FOR", prop.key)
    //console.log("logicFields", logicFields)
    //console.log("useEffect CALC calcResult", calcResult)
    if (calcResult !== prevCalcResult.current) {
      prevCalcResult.current = calcResult
      let calcDisplay = calcResult
      if (prop?.calc?.format && !isNaN(calcResult)) {
        try {
          calcDisplay = `${prop?.calc?.currency ?? ''}${numeral(calcResult).format(prop.calc.format)}`
          //console.log("Formatted", calcDisplay)
        } catch (error) {
          console.error('Could not format calc number', error.message)
        }
      }
      setCalcValue(calcDisplay)

      if (prop?.calc?.persist === true && calcResult) {
        //console.log("useEffect CALC Persist true", prop.key)
        if (calcResult.toString() !== formObject[prop.key]) {
          //console.log("useEffect CALC Persist change so persist", prop.key, calcResult.toString())
          setProperty(prop.key, calcResult.toString(), prop)
        } else {
          //console.log("useEffect CALC Persist NO change")
        }
      }
      //console.log("useEffect CALC VALUE CHANGED")
    }
  }, [formObject])

  //expression must be passed in as an object
  const runLogic = () => {
    //console.log(`runLogic, action:`, action)
    if (prop?.calc?.logic && prop?.calc?.logic !== '{}') {
      //console.log("####### logic", prop?.calc?.logic)
      let parsedLogic = null
      try {
        parsedLogic = JSON.parse(prop.calc.logic)
        //console.log("####### parsed logic", parsedLogic)
      } catch (error) {
        parsedLogic = prop.calc.logic
      }

      //TODO: Extract the vars in the logic and only perform this if they change
      //this is becuause sometimes we want to save the calculated value
      //this would cause a race condition unless we check for values that have not changed....

      const data = {
        // ...store.formObject.props.reduce((acc, { key, value }) => {
        //   acc[key] = value
        //   return acc
        // }, {}),
        formData: store.formObject,
        node: store?.selectedWfNodeObject,
        wfRoot: store?.selectedWorkflowRoot
      }

      let result = null
      try {
        result = jsonLogic.apply(parsedLogic, data)
      } catch (error) {
        console.error(`Calc error ${parsedLogic}`, error.message)
      }
      //console.log("####Calc result", result)
      if (isNaN(result) || result === Infinity || result === -Infinity) {
        result = '---'
      }
      return result
    } else {
      return null
    }
  }

  return (
    <div
      style={{ display: 'flex', alignItems: 'center' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <TextField
        fullWidth
        //error={store?.formValidation?.propMessages?.[prop.key] !== undefined}
        label={`${prop?.label ?? prop.key}`}
        name={`input-${prop.key}`}
        variant='filled'
        size='small'
        inputProps={{
          readOnly: true,
          style: {
            fontWeight: prop?.style?.bold ? 'bold' : 'normal',
            color: prop?.calc?.color ?? 'black',
            textAlign: 'right' // This will align the text to the right
          }
        }}
        key={`calc-${prop.key}-${formObject.vid}`}
        data-key={`input-${prop.key}`}
        value={calcValue}
        // onChange={handleChange}
        // onFocus={handleFocus}
        helperText={store?.formValidation?.propMessages?.[prop.key] ?? prop?.helpertext}
      />
      {prop?.infotext ? (
        <Tooltip title={prop.infotext}>
          <IconButton color='primary' size='small' sx={{ mt: 4 }}>
            <Icon icon='clarity:info-solid' />
          </IconButton>
        </Tooltip>
      ) : null}
      {storeGlobal.devMode === true ? (
        <InputEditButton
          {...{ store, storeGlobal, prop, showEditDialog, setShowEditDialog, isHovered, ability }}
        />
      ) : null}
    </div>
  )
}

export default CalcControl
