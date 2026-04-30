/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
import chalk from 'chalk'
import { useMemo, useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { setProperty, addObject, removeObject } from 'src/s48/Store/slices/objects'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'
// Initialize origin when missing
import { setObjectOriginHashState, setOriginFormObjectState } from 'src/s48/Store/slices/objects'

export const useObject = (obId, extensionClass) => {
  const log = (message, ...args) => {
    console.log(chalk.black.bgWhiteBright(`📦 useObject: ${message}`), ...args)
  }

  // Don't use shallowEqual here; we want a rerender whenever the reference changes
  const obj = useSelector(state => {
    try {
      return state?.objects?.objectData?.[obId] ?? null
    } catch {
      return null
    }
  })

  const originObject = useSelector(state => state?.objects?.objectState?.[obId]?.originObject || null)
  // Track edited flag directly from store to avoid hash comparison timing issues
  const editedFlag = useSelector(state => state?.objects?.objectState?.[obId]?.edited ?? false)

  const dispatch = useDispatch()

  const fetchObject = async ({ obId }) => {
    try {
      //log('Fetchin object in useObject')
      const obj = dispatch(objectFunctions.fetchObject(obId))
      //console.log(`Fetched object in useObject result`, obj)
      return obj
    } catch (error) {
      console.error(`Error fetching object in useObject`, error.message)
      return null
    }
  }

  /**
   * Creates an empty object by invoking the object creation function and dispatching the new object.
   * The object will come back with a valid and unique obId
   *
   * @async
   * @function createObject
   * @param {Object} options - The options for creating the object.
   * @param {string|number} options.parentId - The identifier of the parent object.
   * @param {string} options.nameSpace - The namespace to which the object belongs.
   * @param {string} options.name - The name of the new object.
   * @param {*} options.siloA - Additional parameter for siloA.
   * @param {*} options.siloB - Additional parameter for siloB.
   * @param {*} options.siloC - Additional parameter for siloC.
   * @param {*} options.siloD - Additional parameter for siloD.
   * @param {*} options.siloE - Additional parameter for siloE.
   * @param {*} options.siloF - Additional parameter for siloF.
   * @param {*} options.siloG - Additional parameter for siloG.
   * @returns {Promise<string>} A promise that resolves to the identifier (obId) of the new object.
   */
  const createObject = async ({ obId, parentId, nameSpace, name, siloA, siloB, siloC, siloD, siloE, siloF, siloG }) => {
    log('Creating empty object in hook', parentId, nameSpace, name, siloA, siloB, siloC, siloD, siloE, siloF, siloG)

    const newObj = await objectFunctions.createEmptyObjectV2({
      obId,
      parentId,
      nameSpace,
      name,
      siloA,
      siloB,
      siloC,
      siloD,
      siloE,
      siloF,
      siloG
    })
    dispatch(addObject({ data: newObj }))
    return newObj
  }

  const createAndSave = async ({
    parentId,
    nameSpace,
    name,
    siloA,
    siloB,
    siloC,
    siloD,
    siloE,
    siloF,
    siloG,
    customProps
  }) => {
    // Create an empty object first.
    const newObj = await objectFunctions.createEmptyObjectV2({
      parentId,
      nameSpace,
      name,
      siloA,
      siloB,
      siloC,
      siloD,
      siloE,
      siloF,
      siloG
    })
    // Apply any custom properties.
    if (customProps) {
      for (const [key, value] of Object.entries(customProps)) {
        //dispatch(setProperty({ obId: newObId, key, value }))
        try {
          newObj[key] = value
        } catch (e) {
          console.error(`Error setting property ${key} on object`, e)
        }
      }
    }
    //log(`createAndSave`, { customProps, newObj })
    dispatch(objectFunctions.saveObject({ object: newObj }))
    return newObj
  }

  const saveObject = ({ obId, object }) => {
    dispatch(objectFunctions.saveObject({ obId, object }))
  }

  const archiveObject = ({ object }) => {
    dispatch(objectFunctions.archiveObject({ object }))
  }

  const changeNameSpace = async (obId, newNameSpace) => {
    const obj = await fetchObject({ obId })
    const clone = obj.clone()
    clone.nameSpace = newNameSpace
    dispatch(objectFunctions.saveObject({ object: clone }))
  }

  const checkExistsOnServer = async obId => {
    const objectExists = await gqlAPI.gqlAPIGetByIdCheck(obId)
    // console.log(`checkExistsOnServer`, { obId, objectExists })
    if (objectExists.statusCode === 404) {
      return false
    }
    return true
  }

  if (!obId) {
    //log(`######## useObject obId is NULL`)
    return {
      fetchObject,
      saveObject,
      createObject,
      createAndSave,
      archiveObject,
      newObject: obj,
      checkExistsOnServer,
      changeNameSpace
    }
  } else {
    try {
      // If the object isn't in the store, fetch it (unless it's a sentinel placeholder).
      useEffect(() => {
        if (!obId || obId === '__default__') return; // Skip fetch for placeholder
        if (!obj || Object.keys(obj).length === 0) {
          Promise.resolve(dispatch(objectFunctions.fetchObject(obId))).catch(error => {
            const message = error?.message || '';
            // Expected while auth is bootstrapping or user is signed out.
            if (error?.name === 'NoSignedUser' || /No current user/i.test(message)) {
              return;
            }
            console.error('useObject: failed to fetch object', obId, error);
          });
        }
      }, [dispatch, obId, obj]);

      const save = useCallback(() => {
        dispatch(objectFunctions.saveObject({ obId: obj.obId }))
      }, [dispatch, obj])

      const revertEdits = useCallback(() => {
        dispatch(objectFunctions.revertEdit({ obId }))
      }, [dispatch, obId])

      const isEdited = () => {
        // Prefer the store flag when explicitly false to avoid races after remote baseline resets
        if (editedFlag === false) return false
        // Prefer precise hash comparison when both objects are available
        if (originObject && obj) {
          return originObject.hash !== obj.hash
        }
        // Fall back to store-managed flag
        return !!editedFlag
      }

      const clearState = useCallback(() => {
        log(`useObject clearState`, obj)
        dispatch(objectFunctions.clearState({ obId }))
      })

      // Create and memoize a proxy so that property assignments automatically dispatch updates.
      const proxiedObj = useMemo(() => {
        const safeObj = obj || {}

        return new Proxy(safeObj, {
          set(target, prop, value) {
            dispatch(setProperty({ obId, key: prop, value }))
            return true
          },
          get(target, prop) {
            if (prop === 'isEdited') {
              return isEdited()
            }
            if (prop === 'save') {
              return save
            }
            if (prop === 'revertEdits' || prop === 'cancel') {
              return revertEdits
            }
            return target[prop]
          }
        })
      }, [obj, originObject, editedFlag, dispatch, obId, save, revertEdits])

      // If we have an object but no origin baseline, initialize it so edited can work
      useEffect(() => {
        if (!obId) return
        if (obj && Object.keys(obj).length > 0 && !originObject) {
          try {
            dispatch(setObjectOriginHashState({ obId: obj.obId, hash: obj.hash }))
            dispatch(setOriginFormObjectState({ data: obj }))
          } catch (e) {
            console.warn('useObject: unable to initialize origin state', e?.message)
          }
        }
      }, [obId, obj, originObject, dispatch])

      if (obj) {
        return proxiedObj
      } else {
        return null
      }
    } catch (error) {
      console.error(`useObject error`, error.message)
      return null
    }
  }
}
