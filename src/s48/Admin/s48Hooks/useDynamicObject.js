import { useSelector, useDispatch } from 'react-redux'
import { saveObject } from 'src/s48/Store/slices/objects'
import { objectFunctions, createEmptyObject as createObject } from 'src/s48/Store/slices/objectFunctions'

const useDynamicObject = () => {
  const dispatch = useDispatch()
  const objectStore = useSelector(state => state.objects)

  // Create a save function that dispatches a save for a given object id.
  const save = ({ obId, object }) => {
    dispatch(saveObject({ obId, object }))
  }

  // Explicitly define the createEmptyObject function.
  const createEmptyObject = async (parentId, nameSpace, name) => {
    console.log('Creating empty object in hook', parentId, nameSpace, name)
    return await createObject(parentId, nameSpace, name)
  }

  const getAsync = async key => {
    // Check if we already have the object in state...
    if (objectStore.objectData[key]) {
      return objectStore.objectData[key]
    }
    // Otherwise, fetch it and wait for the promise to resolve.
    const fetched = await dispatch(objectFunctions.fetchObject(key))
    return fetched
  }

  const getAsyncMutable = async key => {
    // Check if we already have the object in state...
    if (objectStore.objectData[key]) {
      return objectStore.objectData[key].clone()
    }
    // Otherwise, fetch it and wait for the promise to resolve.
    const fetched = await dispatch(objectFunctions.fetchObject(key))
    return fetched.clone()
  }

  const listChildrenAsync = async key => {
    return await dispatch(objectFunctions.listChildren({ obId: key }))
  }

  // Create a base object with the explicit functions
  const baseObject = {
    save,
    getAsync,
    createEmptyObject,
    getAsyncMutable,
    listChildrenAsync
  }

  // Create our proxy for dynamic objects, with a custom get trap.
  const proxyObject = new Proxy(baseObject, {
    get(target, property) {
      // If the property is "save", return the save function.
      // If the property exists on our base object (like save, getAsync, etc.) return it.
      if (property in target) {
        return target[property]
      }

      const obj = objectStore.objectData[property]
      if (!obj) {
        // Fetch the object if it doesn't exist in state.
        dispatch(objectFunctions.fetchObject(property))
        return null
      }
      // Return a proxy around the object to allow setting properties.
      return new Proxy(obj, {
        set(target, prop, value) {
          if (!prop) {
            console.error('Invalid property', prop)
            return false
          }
          console.log('Setting', prop, 'to', value)
          // Dispatch an update action for the property change.
          dispatch(objectFunctions.updateObject({ obj, prop, value }))
          return true
        }
      })
    }
  })

  // Attach the createEmptyobject function onto the proxy.
  // This method dispatches the action and returns its result (typically a promise).
  proxyObject.createEmptyobject = (parentId, nameSpace, name) => {
    return dispatch(objectFunctions.createEmptyobject({ parentId, nameSpace, name }))
  }

  return proxyObject
}

export default useDynamicObject
