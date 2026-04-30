import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit'
import getDefaultConfig from 'src/s48/Admin/s48ViewsDynamic/windows/DevDefaultControlConfigs'
import { saveObject, setProperty } from 'src/s48/Store/slices/objects'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

const reducerName = 'metadata'

//thunkers that will be implemented in the middleware
export const createMetaData = createAsyncThunk(`${reducerName}/createMetaData`, async params => {
  try {
    throw new Error('createMetaData not implemented')
  } catch (error) {
    console.error(`Error creating metadata`, error.message)
  }
})

// Helper function to recursively find a control and its parent container
const findControlInNestedStructure = (controls, controlKey) => {
  //console.log(`Searching for control '${controlKey}' in controls:`, controls)

  if (!controls || !Array.isArray(controls)) {
    console.log(`Controls is not an array:`, controls)
    return null
  }

  for (let i = 0; i < controls.length; i++) {
    const control = controls[i]
    //console.log(`Checking control at index ${i}:`, control?.key, control?.type)

    // Check if this is the control we're looking for
    if (control.key === controlKey) {
      //console.log(`Found control '${controlKey}' at index ${i}`)
      return { control, parentControls: controls, index: i }
    }

    // Recursively search in nested controls
    if (control.controls && Array.isArray(control.controls)) {
      //console.log(
      // `Recursively searching in control '${control.key}' which has ${control.controls.length} nested controls`
      //)
      const found = findControlInNestedStructure(control.controls, controlKey)
      if (found) return found
    }
  }

  //console.log(`Control '${controlKey}' not found in this level`)
  return null
}

// Helper function to move a control within the nested structure
const moveControlInNestedStructure = (controls, dragControlKey, targetControlKey, position) => {
  // Find both controls
  const subjectResult = findControlInNestedStructure(controls, dragControlKey)
  const targetResult = findControlInNestedStructure(controls, targetControlKey)

  if (!subjectResult) {
    throw new Error(`Subject control '${dragControlKey}' not found in nested structure.`)
  }
  if (!targetResult) {
    throw new Error(`Target control '${targetControlKey}' not found in nested structure.`)
  }

  const subjectParentControls = subjectResult.parentControls
  const targetParentControls = targetResult.parentControls
  const subjectIdx = subjectResult.index
  const targetIdx = targetResult.index

  // If moving within the same container
  if (subjectParentControls === targetParentControls && subjectIdx === targetIdx) {
    // No move needed
    return
  }

  // Remove the subject control from its current location
  const [subjectControl] = subjectParentControls.splice(subjectIdx, 1)

  // Calculate new index for insertion in the target container
  let insertIdx = targetIdx
  if (position === 'after') {
    // If moving within same container and target was after subject, adjust for removal
    if (subjectParentControls === targetParentControls && targetIdx > subjectIdx) {
      insertIdx = targetIdx // No adjustment needed since we already removed subject
    } else {
      insertIdx = targetIdx + 1
    }
  } else if (position === 'before') {
    // If moving within same container and target was after subject, adjust for removal
    if (subjectParentControls === targetParentControls && targetIdx > subjectIdx) {
      insertIdx = targetIdx - 1
    } else {
      insertIdx = targetIdx
    }
  }

  // Clamp insertIdx to valid range for target container
  insertIdx = Math.max(0, Math.min(targetParentControls.length, insertIdx))

  // Insert the control at new position in target container
  targetParentControls.splice(insertIdx, 0, subjectControl)

  if (subjectParentControls === targetParentControls) {
    console.log(
      `Successfully moved control '${dragControlKey}' ${position} '${targetControlKey}' within same container`
    )
  } else {
    console.log(
      `Successfully moved control '${dragControlKey}' ${position} '${targetControlKey}' to different container`
    )
  }
}

export const modifyMetaData = createAsyncThunk(`${reducerName}/modifyMetaData`, async (params, { dispatch }) => {
  try {
    const { nameSpace, controlModification } = params
    // Normalize namespace to base (strip any '>>STATE' suffix) for metadata operations
    const ns = (nameSpace || '').split('>>')[0]
    const metaDataObId = `METADATA||${ns}`
    const metaData = await dispatch(objectFunctions.fetchObject(metaDataObId))

    console.log(`Modifying metadata for obId: ${metaDataObId}. object:`, metaData)
    console.log(`Control modification:`, controlModification)
    if (metaData) {
      let props = metaData.properties || {}
      //console.log(`Current properties:`, props)

      // Check if properties is a JSON string and parse it
      if (typeof props === 'string') {
        try {
          props = JSON.parse(props)
          //console.log(`Parsed properties from JSON string:`, props)
        } catch (error) {
          console.error(`Failed to parse properties JSON:`, error)
          throw new Error(`Invalid JSON in metadata properties: ${error.message}`)
        }
      }

      if (controlModification) {
        // Update properties of an existing control by key (e.g., label)
        if (controlModification.type === 'UPDATE_CONTROL') {
          const { subject: controlKey, data } = controlModification

          const controls = Array.isArray(props) ? props : props.controls || []
          const found = findControlInNestedStructure(controls, controlKey)
          if (!found) {
            console.warn(`UPDATE_CONTROL: control ${controlKey} not found`)
          } else if (data && typeof data === 'object') {
            Object.assign(found.control, data)
          }

          // Persist
          let updatedProperties
          if (Array.isArray(props)) updatedProperties = controls
          else {
            props.controls = controls
            updatedProperties = props
          }
          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          await dispatch(saveObject({ object: metaDataClone }))
          return { data: 'SUCCESS' }
        }
        //here we have to find the control by key (subject) and move it in front or after the target control 'targetControlKey'
        //input for move existing control: { type: 'MOVE_CONTROL', target: 'targetControlKey', subject: 'dragControlKey', position: 'after' }
        // Handle inserting a new (non-layout) control relative to a target
        if (controlModification.type === 'INSERT_CONTROL') {
          const { target: targetControlKey, position, controlType, label, key, colsize, prop } = controlModification

          console.log(`🎯 Inserting control type ${controlType} ${position} target ${targetControlKey}`)

          // props is the array of controls, not an object with a controls property
          const controls = Array.isArray(props) ? props : props.controls || []

          // Create new input/control (non-layout)
          const defaults = getDefaultConfig?.(controlType) || {}

          const newControl = {
            key: key || `${(controlType || 'field').toLowerCase()}_${Date.now()}`,
            type: controlType,
            label: label || `New ${controlType}`,
            visible: true,
            // Prefer top-level colsize; keep backward-compat if callers still send prop.colsize
            ...(typeof colsize === 'number' ? { colsize } : {}),
            ...(prop ? { prop } : {}),
            ...defaults
          }

          if (position === 'child') {
            // Insert as a child of target control
            const targetResult = findControlInNestedStructure(controls, targetControlKey)
            if (targetResult && targetResult.control) {
              if (!Array.isArray(targetResult.control.controls)) targetResult.control.controls = []
              targetResult.control.controls.push(newControl)
            } else {
              console.warn(`Target control ${targetControlKey} not found; appending to root`)
              controls.push(newControl)
            }
          } else {
            // Insert before/after target among siblings
            const targetResult = findControlInNestedStructure(controls, targetControlKey)
            if (!targetResult) {
              console.warn(`Target control ${targetControlKey} not found; appending to root`)
              controls.push(newControl)
            } else {
              const { parentControls, index: targetIdx } = targetResult
              let insertIdx = targetIdx
              if (position === 'after') insertIdx = targetIdx + 1
              else if (position === 'before') insertIdx = targetIdx
              else insertIdx = Math.min(targetIdx + 1, parentControls.length)
              parentControls.splice(insertIdx, 0, newControl)
            }
          }

          // Update the properties with the modified controls
          let updatedProperties
          if (Array.isArray(props)) {
            updatedProperties = controls
          } else {
            props.controls = controls
            updatedProperties = props
          }

          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          // Reflect locally for open metadata editors
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          console.log(`Control inserted:`, newControl)
          await dispatch(saveObject({ object: metaDataClone }))
          return { data: metaDataClone }
        }

        // Insert a new layout control into a target container (as last child)
        if (controlModification.type === 'INSERT_LAYOUT_CONTROL_INTO') {
          const { target: targetControlKey, controlType, label, key } = controlModification

          const controls = Array.isArray(props) ? props : props.controls || []

          // Create the new layout control object
          const defaults = getDefaultConfig?.(controlType) || {}

          const newControl = {
            key: key || `${(controlType || 'layout').toLowerCase()}_${Date.now()}`,
            type: controlType,
            label: label || `New ${controlType}`,
            controls: [],
            visible: true,
            ...defaults
          }

          const targetResult = findControlInNestedStructure(controls, targetControlKey)
          if (!targetResult || !targetResult.control) {
            console.warn(`INSERT_LAYOUT_CONTROL_INTO: Target ${targetControlKey} not found; appending to root`)
            controls.push(newControl)
          } else {
            if (!Array.isArray(targetResult.control.controls)) targetResult.control.controls = []
            targetResult.control.controls.push(newControl)
          }

          // Persist
          let updatedProperties
          if (Array.isArray(props)) updatedProperties = controls
          else {
            props.controls = controls
            updatedProperties = props
          }
          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          await dispatch(saveObject({ object: metaDataClone }))
          return { data: 'SUCCESS' }
        }

        if (controlModification.type === 'MOVE_CONTROL') {
          const { target: targetControlKey, subject: dragControlKey, position } = controlModification

          // props is the array of controls, not an object with a controls property
          const controls = Array.isArray(props) ? props : props.controls || []

          //console.log(`Looking for dragControl '${dragControlKey}' and targetControl '${targetControlKey}'`)
          //console.log(`Properties structure:`, JSON.stringify(props, null, 2))
          //console.log(`Controls array length:`, controls.length)

          // Use the new nested structure helper
          moveControlInNestedStructure(controls, dragControlKey, targetControlKey, position)

          // Update the properties with the modified controls
          // If props was an array, replace it entirely; if it was an object, update the controls property
          let updatedProperties
          if (Array.isArray(props)) {
            updatedProperties = controls // The modified controls array becomes the new properties
          } else {
            props.controls = controls
            updatedProperties = props
          }

          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties) // Update the properties in the metadata object
          // Immediately reflect locally so open metadata window JSON editor updates without waiting for emits
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          console.log(`>>>> METADATA SAVING CHANGES: Updated metaDataClone:`, metaDataClone) //ok so this alters the existing metadata...
          console.log(`>>>> METADATA SAVING CHANGES:ORIGINAL METADATA VID`, metaDataClone?.vid)
          await dispatch(saveObject({ object: metaDataClone }))

          // await objectFunctions.saveObject({ object: metaDataClone }) // Save the modified metadata back
          return { data: 'SUCCESS' }
        }

        // Move an existing control into a target container (as last child)
        if (controlModification.type === 'MOVE_CONTROL_INTO') {
          const { target: targetControlKey, subject: dragControlKey } = controlModification

          const controls = Array.isArray(props) ? props : props.controls || []

          // Locate subject and target (target must be a container with controls array)
          const subjectResult = findControlInNestedStructure(controls, dragControlKey)
          const targetResult = findControlInNestedStructure(controls, targetControlKey)
          if (!subjectResult || !targetResult) {
            console.warn(`MOVE_CONTROL_INTO: subject or target not found`, {
              subject: dragControlKey,
              target: targetControlKey
            })
          } else {
            const [subjectControl] = subjectResult.parentControls.splice(subjectResult.index, 1)
            if (!Array.isArray(targetResult.control.controls)) targetResult.control.controls = []
            targetResult.control.controls.push(subjectControl)
          }

          // Persist
          let updatedProperties
          if (Array.isArray(props)) updatedProperties = controls
          else {
            props.controls = controls
            updatedProperties = props
          }
          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          await dispatch(saveObject({ object: metaDataClone }))
          return { data: 'SUCCESS' }
        }

        // Delete an existing control by key (non-layout or layout) from wherever it exists in the nested structure
        if (controlModification.type === 'DELETE_CONTROL') {
          const { subject: controlKey } = controlModification
          const controls = Array.isArray(props) ? props : props.controls || []

          const found = findControlInNestedStructure(controls, controlKey)
          if (!found) {
            console.warn(`DELETE_CONTROL: control ${controlKey} not found`)
          } else {
            found.parentControls.splice(found.index, 1)
          }

          // Persist
          let updatedProperties
          if (Array.isArray(props)) updatedProperties = controls
          else {
            props.controls = controls
            updatedProperties = props
          }
          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          await dispatch(saveObject({ object: metaDataClone }))
          return { data: 'SUCCESS' }
        }

        // Handle layout control insertion between two controls
        if (controlModification.type === 'INSERT_LAYOUT_CONTROL_BETWEEN') {
          const { beforeControl, afterControl, controlType, label, key } = controlModification

          console.log(`🎯 Inserting ${controlType} layout control between ${beforeControl} and ${afterControl}`)

          const controls = Array.isArray(props) ? props : props.controls || []

          // Create new layout control
          const defaults = getDefaultConfig?.(controlType) || {}

          const newControl = {
            key: key || `${controlType.toLowerCase()}_${Date.now()}`,
            type: controlType,
            label: label || `New ${controlType}`,
            controls: [],
            visible: true,
            ...defaults
          }

          // Find insertion position
          let insertIndex = controls.length // Default to end
          if (afterControl) {
            const afterIndex = controls.findIndex(c => c.key === afterControl)
            if (afterIndex !== -1) {
              insertIndex = afterIndex
            }
          } else if (beforeControl) {
            const beforeIndex = controls.findIndex(c => c.key === beforeControl)
            if (beforeIndex !== -1) {
              insertIndex = beforeIndex + 1
            }
          }

          // Insert the new control
          controls.splice(insertIndex, 0, newControl)

          // Update the properties
          let updatedProperties
          if (Array.isArray(props)) {
            updatedProperties = controls
          } else {
            props.controls = controls
            updatedProperties = props
          }

          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          console.log(`Layout control inserted:`, newControl)
          dispatch(saveObject({ object: metaDataClone }))
          return { data: metaDataClone }
        }

        // Handle layout control move between two controls
        if (controlModification.type === 'MOVE_LAYOUT_CONTROL_BETWEEN') {
          const { beforeControl, afterControl, subject: dragControlKey } = controlModification

          console.log(`🔄 Moving layout control ${dragControlKey} between ${beforeControl} and ${afterControl}`)

          const controls = Array.isArray(props) ? props : props.controls || []

          // Generalized: move subject relative to either afterControl (before) or beforeControl (after)
          if (afterControl) {
            moveControlInNestedStructure(controls, dragControlKey, afterControl, 'before')
          } else if (beforeControl) {
            moveControlInNestedStructure(controls, dragControlKey, beforeControl, 'after')
          } else {
            console.warn('MOVE_LAYOUT_CONTROL_BETWEEN called without before/after control; no move performed')
          }

          // Persist
          let updatedProperties
          if (Array.isArray(props)) {
            updatedProperties = controls
          } else {
            props.controls = controls
            updatedProperties = props
          }

          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          await dispatch(saveObject({ object: metaDataClone }))
          return { data: metaDataClone }
        }

        // Handle layout control insertion around existing control
        if (controlModification.type === 'INSERT_LAYOUT_CONTROL') {
          const { target: targetControlKey, position, controlType, label, key } = controlModification

          console.log(`🎯 Inserting ${controlType} layout control ${position} target ${targetControlKey}`)

          const controls = Array.isArray(props) ? props : props.controls || []

          // Create new layout control
          const defaults = getDefaultConfig?.(controlType) || {}

          const newControl = {
            key: key || `${controlType.toLowerCase()}_${Date.now()}`,
            type: controlType,
            label: label || `New ${controlType}`,
            controls: [],
            visible: true,
            ...defaults
          }

          // Find insertion position
          const targetIndex = controls.findIndex(c => c.key === targetControlKey)
          let insertIndex = controls.length // Default to end

          if (targetIndex !== -1) {
            insertIndex = position === 'before' ? targetIndex : targetIndex + 1
          }

          // Insert the new control
          controls.splice(insertIndex, 0, newControl)

          // Update the properties
          let updatedProperties
          if (Array.isArray(props)) {
            updatedProperties = controls
          } else {
            props.controls = controls
            updatedProperties = props
          }

          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          console.log(`Layout control inserted:`, newControl)
          dispatch(saveObject({ object: metaDataClone }))
          return { data: metaDataClone }
        }

        // Handle layout control move around existing control
        if (controlModification.type === 'MOVE_LAYOUT_CONTROL') {
          const { target: targetControlKey, subject: dragControlKey, position } = controlModification

          console.log(`🔄 Moving layout control ${dragControlKey} ${position} target ${targetControlKey}`)

          const controls = Array.isArray(props) ? props : props.controls || []

          // Generalized nested move: allow moving across containers (including nested → root)
          moveControlInNestedStructure(controls, dragControlKey, targetControlKey, position)

          // Persist
          let updatedProperties
          if (Array.isArray(props)) {
            updatedProperties = controls
          } else {
            props.controls = controls
            updatedProperties = props
          }

          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          await dispatch(saveObject({ object: metaDataClone }))
          return { data: metaDataClone }
        }

        // Handle tab reordering within a TABS control
        if (controlModification.type === 'REORDER_TAB_CONTROLS') {
          const { target: tabControlKey, newOrder } = controlModification

          console.log(`🔄 Reordering tabs in ${tabControlKey} to:`, newOrder)

          const controls = Array.isArray(props) ? props : props.controls || []

          // Find the tab control to reorder
          const tabControl = controls.find(c => c.key === tabControlKey)
          if (!tabControl || !tabControl.controls) {
            console.warn(`Tab control ${tabControlKey} not found or has no controls`)
            return
          }

          // Create new controls array in the specified order
          const newTabControls = []
          newOrder.forEach(key => {
            const tab = tabControl.controls.find(t => t.key === key)
            if (tab) {
              newTabControls.push(tab)
            }
          })

          // Update the tab control's controls array
          tabControl.controls = newTabControls

          // Update the properties
          let updatedProperties
          if (Array.isArray(props)) {
            updatedProperties = controls
          } else {
            props.controls = controls
            updatedProperties = props
          }

          const metaDataClone = metaData.clone()
          metaDataClone.properties = JSON.stringify(updatedProperties)
          dispatch(
            setProperty({ obId: metaDataClone.obId, value: metaDataClone.properties, prop: { key: 'properties' } })
          )
          console.log(`Tabs reordered in ${tabControlKey}:`, newOrder)
          dispatch(saveObject({ object: metaDataClone }))
          return { data: metaDataClone }
        }
      }
    } else {
      console.warn(`No metadata found for nameSpace: ${nameSpace}`)
    }
  } catch (error) {
    console.error(`Error modifying metadata`, error.message)
    throw error // Re-throw the error to be handled by the thunk middleware
  }
})

export const metaData = createSlice({
  name: 'metadata',
  initialState: {
    metaData: {}
  },
  reducers: {
    setMetaData: (state, action) => {
      try {
        //console.log(`######### Setting metadata store for ${action.payload.nameSpace}`, action.payload.data)
        const { nameSpace, data } = action.payload
        let ns = nameSpace
        if (!ns || ns === '') {
          console.warn(`No nameSpace provided for metadata, using 'default'`)
          ns = 'default'
        }
        if (ns.indexOf('>>') > -1) {
          ns = ns.split('>>')[0]
        }
        const existingMetaData = state.metaData[ns] || {}
        if (existingMetaData?.vid !== data?.vid || !data?.vid) {
          //console.log(`######### Setting metadata store for ${ns}`, action.payload.data)
          state.metaData[ns] = data //creates the property if it doesn't exist
        }
        // else {
        //   console.log(`######### Skipping setting metadata store for ${ns} as vid is the same`, action.payload.data)
        // }
      } catch (error) {
        console.error(`Error setting metadata`, error.message)
      }
    }
  },
  extraReducers: builder => {
    builder.addCase(modifyMetaData.fulfilled, (state, action) => {
      console.log(`>>> METADATA SAVING: (modifyMetaData.fulfilled) BUT WE ARE NOT UPDATING STATE HERE`)
      console.log(
        `>>> METADATA SAVING: Updating of the metadata will be executed on the remoteEmitHandling on objectsMid`
      )
      //this is just in place to report a successful fulfillment
    })
  }
})

export const { setMetaData } = metaData.actions

export default metaData.reducer
