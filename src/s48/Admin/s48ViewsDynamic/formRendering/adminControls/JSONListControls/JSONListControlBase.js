import React, { useState, useEffect, useRef } from 'react'
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd'
import { Typography } from '@mui/material'
import { Button } from '@mui/material'
import Icon from 'src/@core/components/icon'
import _ from 'lodash'

import { getLineControl } from './Subcontrols/listControlLoader'

const generateRandomId = (length = 8) => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  const charactersLength = characters.length
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength))
  }
  return result
}

//Almost certainly not going to use this here...
const objectToArray = obj => {
  return Object.keys(obj).map(key => ({
    id: key,
    tid: `${generateRandomId()}`,
    ...obj[key]
  }))
}

const checkIds = array => {
  array.forEach(line => {
    if (!line?.tid) {
      line['tid'] = `${generateRandomId()}`
    }
  })
  return array
}

const arrayToObject = array => {
  const obj = {}
  array.forEach(item => {
    const { id, ...rest } = item
    obj[id] = rest
  })
  return obj
}

//Holds the list control and the raw JSON control
//This is where it will receive and hold the data
//It will always be converted into an array for the array editor
//If it was originally a set of objects it will convert to array then back again
export const JSONListControlBase = props => {
  const { store, prop, formObject, setProperty, storeGlobal, canUpdate, isDisabled, ability, isOver } = props

  console.log(`JSONListControlBase props`, props)

  const timerRef = useRef(null)
  const originalJSON = useRef(null)
  const originalIsArray = useRef(true) //we need to keep track if the original JSON is an array or object
  const editControl = useRef(null)
  const hasSaved = useRef(false)

  const [data, setData] = useState(null)
  const initialData = useRef(null)

  const baseType = prop?.editControl
  const controlVariant = prop?.controlVariant
  //const [propArrayState, setPropArrayState] = useState(null) //this is what is sent

  useEffect(() => {
    //1st get JSON. If its in object format convert to an array
    //this is now firing on a save....
    //console.log(`JSONListControlContainer use effect`)
    if (prop?.key && formObject) {
      //console.log(`useEffect [prop, formObject?.vid]`)
      const JSONValue = formObject[prop.key]
      if (!JSONValue) {
        //console.log(`JSONListControlContainer NO JSONValue`)
        setData([])
        return
      }

      originalJSON.current = JSONValue //this is immutable and will be used to compare
      editControl.current = prop?.editControl ?? 'generic'

      let parsedValue = null
      try {
        parsedValue = JSON.parse(JSONValue)
      } catch (error) {
        console.error(`JSONListControlContainer. Could not JSON parse prop value`)
      }
      if (parsedValue) {
        if (Array.isArray(parsedValue)) {
          parsedValue = checkIds(parsedValue)
          //console.log(`IS ARRAY ${prop.key}`, parsedValue)
          initialData.current = parsedValue
          setData(parsedValue)
          //setLoadControl(true)
          //setPropArrayState(parsedValue)
        } else {
          console.log(`IS NOT ARRAY ${prop.key}`)
          originalIsArray.current = false
          const derivedArray = objectToArray(parsedValue)
          initialData.current = derivedArray
          setData(derivedArray)
        }
      }
    } else {
      setData([])
      console.warn(`prop?.key && formObject`)
    }
  }, [prop.key, formObject?.vid])

  useEffect(() => {
    // Clear any existing timer each time data changes
    if (data) {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }

      // Set a new timer
      timerRef.current = setTimeout(() => {
        updateFormObject(data)
      }, 750) // Delay of 1 second
    }

    // Cleanup function to clear the timer when the component unmounts or data changes
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [data])

  const updateFormObject = data => {
    //console.log(`originalJSON.current`, originalJSON.current)
    // console.log(`updateFormObject`, data)
    const arraysAreEqual = _.isEqual(data, initialData.current)
    if (arraysAreEqual && hasSaved.current === false) {
      // console.log(`ARRAYS ARE EQUAL`)
      return
    }
    //console.log(`SAVING CHANGE...`)
    hasSaved.current = true
    if (originalIsArray.current === true) {
      const dataAsString = JSON.stringify(data)
      // console.log(`Array data to save`, dataAsString)
      setProperty(dataAsString, prop)
    } else {
      const objectified = arrayToObject(data)
      //console.log(`Rehydrated object`, objectified)
      const dataAsString = JSON.stringify(objectified)
      //console.log(`Object data to save`, dataAsString)
      setProperty(dataAsString, prop)
    }
  }

  const onDragEnd = result => {
    const { destination, source } = result
    if (!destination || destination.index === source.index) {
      return
    }

    // Use spread to create a new array for immutability
    const newItems = [...data]
    const [reorderedItem] = newItems.splice(source.index, 1)
    newItems.splice(destination.index, 0, reorderedItem)

    setData(newItems)
  }

  const handleUpdateItem = updatedItem => {
    const updatedItems = data.map(item => (item.tid === updatedItem.tid ? { ...item, ...updatedItem } : item))
    setData(updatedItems)
  }

  const handleDeleteItem = deletedItem => {
    const updatedItems = data.filter(item => item.tid !== deletedItem.tid)
    setData(updatedItems)
  }

  const addLineItem = () => {
    const newItem = {
      //Generate a unique ID for the new item
      tid: generateRandomId()
    }
    setData([...data, newItem])
  }

  if (!data) {
    return <Typography>Data loading...</Typography>
  }

  return (
    <>
      {data.length ? (
        <div>
          {data ? (
            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable droppableId='droppable'>
                {(provided, snapshot) => (
                  <div {...provided.droppableProps} ref={provided.innerRef}>
                    {data.map((item, index) => (
                      <Draggable key={item.tid} draggableId={item.tid} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={{
                              userSelect: 'none',
                              padding: 6,
                              margin: '0 0 8px 0',
                              backgroundColor: snapshot.isDragging
                                ? 'rgb(115 103 240 / 0.16)'
                                : 'rgb(128 131 144 / 0.08)',
                              color: 'white',
                              ...provided.draggableProps.style
                            }}
                          >
                            {React.createElement(getLineControl(item?.controlType, baseType), {
                              ...props,
                              controlVariant,
                              store,
                              item,
                              onUpdate: handleUpdateItem, // Correct way to pass the function
                              onDelete: handleDeleteItem
                            })}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          ) : null}
        </div>
      ) : (
        <Typography>No data</Typography>
      )}
      <div style={{ textAlign: 'right', marginTop: '10px' }}>
        <Button
          size='small'
          onClick={addLineItem}
          endIcon={<Icon icon='material-symbols:add' fontSize='small' />}
          variant='contained'
          color='primary'
          style={{ marginBottom: '10px' }}
        >
          Add
        </Button>
      </div>
    </>
  )
}

export default JSONListControlBase
