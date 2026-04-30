import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'

//structure of incoming action:
const actionExample = {
  //"text": "Archive",
  action: 'transform',
  //"color": "warning",
  //"saveMode": false,
  //"readMode": true,
  save: true,
  closeDraw: true,
  transform: {
    nameSpace: 'CENTRUS.CONTACT|ARCHIVE'
  },
  perms: [],
  showDialog: true,
  dialogText: 'Are you sure you want to archive'
}

export const executeTransform = async (object, action) => {
  if (action.action !== 'transform') {
    throw new Error(`executeTransform. Wrong type of dynamic action passed in.`, action)
  }
  if (!object) {
    throw new Error(`executeTransform. No object has been passed in to transform`)
  }
  const transform = action.transform
  if (!transform) {
    throw new Error(`executeTransform. A transform has not been supplied.`)
  }
  //console.log(`executeTransform transform:`, transform)

  const otherTransforms = []
  const transformedObject = objTransform(object, transform)

  if (action?.transformParent) {
    //console.log(`executeTransform transformParent:`, action.transformParent)
    const parentQuery = await gqlAPI.gqlAPIGetById(object.parentId)
    //console.log('Parent to transform', { name: parentQuery?.object.objName, nameSpace: parentQuery?.object?.nameSpace })
    if (parentQuery.object) {
      const transformParent = objTransform(parentQuery.object, action.transformParent)
      //console.log('Transformed parent', transformParent)
      otherTransforms.push(transformParent)
    }
  }
  return { transformedObject, otherTransforms }
}

const objTransform = (obj, transform) => {
  let props = []
  let parsedTransform = null
  //console.log(`objTo transform`, { name: obj.objName, nameSpace: obj.nameSpace })
  //1) parse the transform string into an object just in case
  try {
    parsedTransform = JSON.parse(transform)
  } catch (error) {
    parsedTransform = transform
    console.warn(`executeTransform transform is not valid JSON`, transform)
  }
  //2) iterate through the transform object and create an array of transforms
  try {
    for (const [key, value] of Object.entries(parsedTransform)) {
      //add transforms to the array...
      if (typeof value === 'string') {
        const transformProp = { key: key, value: value }
        props.push(transformProp)
      } else if (value && typeof value === 'object' && value.constructor === Object) {
        //console.log(`executeTransform value for key ${key} is an object`, value)
        const transValue = processAdvancedTransformValue(key, value, obj)
        //console.log(`executeTransform value for key ${key} transValue`, transValue)
        props.push({ key: key, value: transValue })
      }
    }
  } catch (error) {
    console.error('Error with property transforms', error.message)
  }
  //3) iterate through the array of transforms and set the properties on the object clone
  let transformedObject = null
  // console.log('transform props', props)
  try {
    if (props.length) {
      const objectClone = obj.clone() //directly cloning as it as the instance.clone() was not working
      props.forEach(prop => {
        try {
          objectClone[prop.key] = prop.value
        } catch (error) {
          console.error(`Could not set properties in setFormObjectProperties`, error.message)
        }
      })
      //  console.log('objectClone', objectClone)
      transformedObject = objectClone
    }
  } catch (error) {
    console.error('Error with object transform', error.message)
  }

  // console.log(`transformedObject ${transformedObject?.objName}`, transformedObject)
  return transformedObject
}

const processAdvancedTransformValue = (key, transform, obj) => {
  try {
    if (transform?.increment || transform?.decrement) {
      //   console.log(`processAdvancedTransform increment`, transform)
      //   console.log('Current value of the property', obj?.[key])
      let currentValue = +obj?.[key] ?? 0
      //  console.log('Incremtn / Decrement amount', transform?.decrement ?? transform?.increment)
      if (transform?.decrement && currentValue !== +transform?.minValue) {
        currentValue = +currentValue - +transform?.decrement
      }
      if (transform?.increment) {
        currentValue = currentValue + +transform?.increment
      }
      //    console.log('New value of the property', currentValue)
      return currentValue
    }
  } catch (error) {
    console.error(`Error in processAdvancedTransformValue`, error.message)
    return null
  }
}

const processTransform = (transform, data) => {}

const runLogic = (logic, data) => {}
