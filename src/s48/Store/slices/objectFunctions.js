//import { useSelector } from 'react-redux';
import { makeEmptyObject, makeEmptyObjectV2 } from 'src/s48/Core/s48Object/objects/objectFactory'
import { saveObject, addObject, updateObject, revertObject, archiveObject } from 'src/s48/Store/slices/objects'
import { gqlAPIGetById, gqlAPIListByParentAndName } from 'src/s48/Core/s48GQL/gqlAPI'

/**
 *
 * These functions provide methods to create, fetch, update, clear, save, revert, and list child objects.
 * Note: Objects created or manipulated via these functions are ephemeral and are not stored permanently.
 *
 * @namespace objectFunctions
 *
 * @function createEmptyObject
 * @async
 * @description Creates an empty ephemeral object.
 * @param {string} parentId - The ID of the parent.
 * @param {string} nameSpace - The namespace identifier.
 * @param {string} name - The name of the object.
 * @param {any} siloA - Auxiliary data parameter.
 * @param {any} siloB - Auxiliary data parameter.
 * @param {any} siloC - Auxiliary data parameter.
 * @param {any} siloD - Auxiliary data parameter.
 * @returns {Promise<Object>} A promise that resolves with the new ephemeral object.
 *
 * @function createEmptyObjectV2
 * @async
 * @description Creates an empty ephemeral object using an options object.
 * @param {Object} options - The configuration options.
 * @param {string} options.parentId - The ID of the parent.
 * @param {string} options.nameSpace - The namespace identifier.
 * @param {string} options.name - The object name.
 * @param {any} options.siloA - Auxiliary data parameter.
 * @param {any} options.siloB - Auxiliary data parameter.
 * @param {any} options.siloC - Auxiliary data parameter.
 * @param {any} options.siloD - Auxiliary data parameter.
 * @returns {Promise<Object>} A promise that resolves with the new ephemeral object.
 *
 * @function fetchObject
 * @async
 * @description Fetches an object by ID, dispatching an action to add it to the state if not present.
 * @param {string} id - The object ID.
 * @returns {Function} A thunk that returns a promise resolving with the requested object.
 *
 * @function updateObject
 * @description Updates a property of an object by cloning and modifying it, then dispatching an update.
 * @param {Object} params - Parameters for update.
 * @param {Object} params.obj - The original ephemeral object.
 * @param {string} params.prop - The property to update.
 * @param {any} params.value - The new value for the property.
 * @returns {Function} A thunk that performs the update.
 *
 * @function clearState
 * @async
 * @description Clears the state for a specified object.
 * @param {Object} params - Parameters for clearing the state.
 * @param {string} params.obId - The object ID.
 * @returns {Function} A thunk to clear the state.
 *
 * @function saveObject
 * @async
 * @description Dispatches an action to save the object.
 * @param {Object} params - Parameters for saving.
 * @param {string} params.obId - The object ID.
 * @param {Object} params.object - The ephemeral object to be saved.
 * @returns {Function} A thunk that initiates the save action.
 *
 * @function revertEdit
 * @async
 * @description Dispatches an action to revert the edits made to the object.
 * @param {Object} params - Parameters for reverting.
 * @param {string} params.obId - The object ID.
 * @returns {Function} A thunk that reverts the object edit.
 *
 * @function listChildren
 * @async
 * @description Lists all the child objects for a given parent ID.
 * @param {Object} params - Parameters for listing children.
 * @param {string} params.obId - The parent object ID.
 * @returns {Promise<Array>} A promise that resolves with an array of child objects.
 */
export const objectFunctions = {
  createEmptyObject: async (parentId, nameSpace, name, siloA, siloB, siloC, siloD) => {
    let newObject = await makeEmptyObject(parentId, nameSpace, name, siloA, siloB, siloC, siloD)
    return newObject
  },
  createEmptyObjectV2: async ({ obId, parentId, nameSpace, name, siloA, siloB, siloC, siloD }) => {
    let newObject = await makeEmptyObjectV2({ obId, parentId, nameSpace, objName: name, siloA, siloB, siloC, siloD })
    return newObject
  },
  fetchObject: id => async (dispatch, getState) => {
    const state = getState()
    const objectStore = state.objects
    const storeObjectInstance = objectStore.objectData[id]
    if (!storeObjectInstance) {
      const response = await gqlAPIGetById(id, false)
      if (response?.object) {
        dispatch(addObject({ data: response.object }))
      }
      return response?.object
    }
    return storeObjectInstance
  },
  updateObject:
    ({ obj, prop, value }) =>
    (dispatch, getState) => {
      console.log('obj', obj)
      console.log('prop', prop)
      console.log('value', value)
      // const state = getState()
      // const objectStore = state.objects
      // const currentObject = objectStore.objectData[obj.obId]
      // if (!currentObject) {
      //   return
      // }
      console.log('Do we have props', obj?.buttontext)
      const objClone = obj.clone()
      objClone[prop] = value
      console.log('obj after edit', objClone)
      dispatch(updateObject({ data: objClone }))
      // Clone the current object and apply the updates
      //const editableObject = cloneDeep(obj)
      //console.log('editable', obj)

      // Object.assign(updatedObject, updates)
      // // Dispatch the updated object using setFormObjectState
      // dispatch(setFormObjectState({ data: updatedObject }))
      // return updatedObject
    },
  clearState:
    ({ obId }) =>
    async dispatch => {
      // dispatch(removeObject({ obId }))
    },
  saveObject:
    ({ obId, object }) =>
    async dispatch => {
      dispatch(saveObject({ obId, object }))
    },
  archiveObject:
    ({ object }) =>
    async dispatch => {
      dispatch(archiveObject({ object }))
    },
  revertEdit:
    ({ obId }) =>
    async dispatch => {
      dispatch(revertObject({ data: obId }))
    },
  listChildren:
    ({ obId }) =>
    async () => {
      try {
        const childrenQuery = await gqlAPIListByParentAndName(obId)
        return childrenQuery.objects
      } catch (error) {
        console.error('Error listing children', error)
      }
    }
}
