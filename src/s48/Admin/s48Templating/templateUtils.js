//used to manage template JSON when nesting is inside the controls property
export const moveOrInsertProp = ({
  jsonArray,
  movingKey, //the key of the item to move
  targetKey = null, //the key of the item to move after or before
  parentKey = null, //optional when an item needs to be inserted or moved to an empty controls array
  position, //after, before, child
  newObject = null
}) => {
  console.log('moveOrInsertProp jsonArray', jsonArray)
  console.log('moveOrInsertProp movingKey', movingKey)
  console.log('moveOrInsertProp targetKey', targetKey)

  const parseTemplate = properties => {
    try {
      const parsed = JSON.parse(properties)

      // If the first level is an array and contains only one element that is another array, flatten it
      if (Array.isArray(parsed) && parsed.length === 1 && Array.isArray(parsed[0])) {
        return parsed[0] // Return the inner array
      }

      // Otherwise, return the parsed object as is
      return parsed
    } catch (error) {
      console.error('Failed to parse properties:', error)
      return []
    }
  }

  const findAndRemoveByKey = (objArray, key) => {
    // Recursively traverse the JSON array to find and remove the object by key
    console.log('moveOrInsertProp findAndRemoveByKey objArray', objArray, key)
    if (Array.isArray(objArray)) {
      for (let i = 0; i < objArray.length; i++) {
        if (objArray[i].key === key) {
          return objArray.splice(i, 1)[0] // Remove and return the object
        } else if (objArray[i].controls) {
          const result = findAndRemoveByKey(objArray[i].controls, key)
          if (result) return result
        }
      }
    } else {
      console.log('moveOrInsertProp findAndRemoveByKey objArray is NOT an array')
    }
    return null
  }

  const findAndInsert = (objArray, targetKey, item, position) => {
    // Recursively traverse the JSON array to find where to insert
    if (Array.isArray(objArray)) {
      for (let i = 0; i < objArray.length; i++) {
        if (objArray[i].key === targetKey) {
          if (position === 'before') {
            objArray.splice(i, 0, item)
          } else if (position === 'after') {
            objArray.splice(i + 1, 0, item)
          } else if (position === 'child') {
            if (item.key === targetKey) {
              throw new Error('Cannot move an object into itself')
            }
            objArray[i].controls = objArray[i].controls || []
            objArray[i].controls.push(item)
          }
          return true
        } else if (objArray[i].controls) {
          const inserted = findAndInsert(objArray[i].controls, targetKey, item, position)
          if (inserted) return true
        }
      }
    }
    return false
  }

  const findParentAndInsert = (parentArray, parentKey, item) => {
    // Find the parentKey and insert directly into its controls
    for (let i = 0; i < parentArray.length; i++) {
      if (parentArray[i].key === parentKey) {
        parentArray[i].controls = parentArray[i].controls || []
        parentArray[i].controls.push(item)
        return true
      } else if (parentArray[i].controls) {
        const inserted = findParentAndInsert(parentArray[i].controls, parentKey, item)
        if (inserted) return true
      }
    }
    return false
  }

  // Step 0: Parse JSON
  let propertiesArray = parseTemplate(jsonArray)

  // Step 1: Determine the item to move
  let itemToMove
  if (newObject) {
    itemToMove = newObject
  } else {
    itemToMove = findAndRemoveByKey(propertiesArray, movingKey)
    if (!itemToMove) {
      throw new Error(`Object with key ${movingKey} not found`)
    }
  }

  // Step 2: Insert into parent or globally based on parentKey
  let inserted
  if (parentKey && !targetKey) {
    inserted = findParentAndInsert(propertiesArray, parentKey, itemToMove)
  } else if (parentKey) {
    inserted = findParentAndInsert(propertiesArray, parentKey, itemToMove, targetKey, position)
  } else {
    inserted = findAndInsert(propertiesArray, targetKey, itemToMove, position)
  }

  if (!inserted) {
    throw new Error(`Target object with key ${targetKey || parentKey} not found`)
  }

  return propertiesArray
}
