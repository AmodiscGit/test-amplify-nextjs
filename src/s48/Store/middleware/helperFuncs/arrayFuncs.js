export const replaceObjectInArray = (array, newObject) => {
  //console.log("replaceObjectInArray", array, newObject)
  if (array && newObject.obId) {
    let found = false

    const newArray = array.map((obj) => {
      if (obj.obId === newObject.obId) {
        //console.log("replaceObjectInArray found obj")
        found = true
        return newObject
      }
      return obj
    })
    if (found === false) {
      newArray.push(newObject) //will happen with new object
    }
    return newArray
  }
  return []
}

export const removeObjectInArray = (array, obId) => {

  const index = array.findIndex(obj => obj.obId === obId);
  if (index !== -1) {
    array.splice(index, 1);
  }
  return array;
}

export const addDuplicateObjectToArray = (array, originObId, newObject) => {
  const index = array.findIndex(obj => obj.obId === originObId)
  if (index !== -1) {
    array.splice(index + 1, 0, newObject)
  }
  return [...array]
}


