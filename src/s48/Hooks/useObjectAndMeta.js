/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
import chalk from 'chalk'
import { useMemo, useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { setProperty, addObject, removeObject } from 'src/s48/Store/slices/objects'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'
import { fetchMetaData, fetchBlankMetaData } from 'src/s48/Core/s48MetaData/metaDataManager'
import { setMetaData } from 'src/s48/Store/slices/metaData'
// Initialize origin when missing in this hook as well
import { setObjectOriginHashState, setOriginFormObjectState } from 'src/s48/Store/slices/objects'

export const useObjectAndMeta = (obId, extensionClass) => {
  const log = (message, ...args) => {
    console.log(chalk.black.bgWhiteBright(`📦 useObjectAndMeta: ${message}`), ...args)
  }

  // Intentionally do NOT use shallowEqual so reference changes always trigger updates
  const obj = useSelector(state => {
    try {
      return state?.objects?.objectData?.[obId] ?? null
    } catch {
      return null
    }
  })

  const metaData = useSelector(
    state => state?.metadata?.metaData?.[obj ? obj.nameSpace.split('>>')[0] : null] || null,
    shallowEqual
  )
  // Avoid shallowEqual here to ensure new clones update promptly
  const originObject = useSelector(state => state?.objects?.objectState[obId]?.originObject || null)
  // Track store-managed edited flag for canonical edit state
  const editedFlag = useSelector(state => state?.objects?.objectState?.[obId]?.edited ?? false)

  const dispatch = useDispatch()

  // If we have an object but no origin baseline yet, initialize it so edited comparisons are stable
  useEffect(() => {
    if (!obId) return
    if (obj && Object.keys(obj).length > 0 && !originObject) {
      try {
        dispatch(setObjectOriginHashState({ obId: obj.obId, hash: obj.hash }))
        dispatch(setOriginFormObjectState({ data: obj }))
      } catch (e) {
        console.warn('useObjectAndMeta: unable to initialize origin state', e?.message)
      }
    }
  }, [obId, obj, originObject, dispatch])

  const fetchObject = async ({ obId }) => {
    try {
      //log('Fetchin object in useObject')
      const obj = dispatch(objectFunctions.fetchObject(obId))
      console.log(`Fetched object in useObjectAndMeta result`, obj)
      return obj
    } catch (error) {
      console.error(`Error fetching object in useObject`, error.message)
      return null
    }
  }

  /**
   * Creates an empty object by invoking the object creation function and dispatching the new object.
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
  const createObject = async ({ parentId, nameSpace, name, siloA, siloB, siloC, siloD, siloE, siloF, siloG }) => {
    log('Creating empty object in hook', parentId, nameSpace, name, siloA, siloB, siloC, siloD, siloE, siloF, siloG)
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
    dispatch(addObject({ data: newObj }))
    return newObj.obId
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
    ...customProps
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
    for (const [key, value] of Object.entries(customProps)) {
      //dispatch(setProperty({ obId: newObId, key, value }))
      try {
        newObj[key] = value
      } catch (e) {
        console.error(`Error setting property ${key} on object`, e)
      }
    }
    //log(`createAndSave`, { customProps, newObj })
    dispatch(objectFunctions.saveObject({ object: newObj }))
    return newObj
  }

  const saveObject = ({ obId }) => {
    dispatch(objectFunctions.saveObject({ obId }))
  }

  const getObject = async obId => {}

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
    return { fetchObject, saveObject, createObject, createAndSave, newObject: obj, checkExistsOnServer }
  } else {
    try {
      // If the object isn't in the store, fetch it.
      useEffect(() => {
        if (obId && (!obj || Object.keys(obj).length === 0)) {
          dispatch(objectFunctions.fetchObject(obId))
        }
      }, [dispatch, obId, obj])

      useEffect(() => {
        if (obj && !metaData) {
          const fetchData = async () => {
            try {
              const ns = obj.nameSpace.split('>>')[0] || ''
              const data = await fetchMetaData(ns) // API call (will strip off the >>)
              //console.log(`useObjectAndMeta fetched metadata for ${ns}`, data)
              if (!data) {
                const blank = fetchBlankMetaData()
                dispatch(setMetaData({ nameSpace: ns, data: blank }))
              } else {
                dispatch(setMetaData({ nameSpace: ns, data })) //Store in the Redux store. Its automatically updated if edited.
              }
            } catch (error) {
              console.error(`Error fetching metadata for ${nameSpace}:`, error)
            }
          }
          fetchData()
        }
      }, [dispatch, obj])

      const save = useCallback(() => {
        log(`useObject save`, obj)
        dispatch(objectFunctions.saveObject({ obId: obj.obId }))
      }, [dispatch, obj])

      const revertEdits = useCallback(() => {
        log(`useObject revertEdits`, obj)
        dispatch(objectFunctions.revertEdit({ obId }))
      }, [dispatch, obId])

      const isEdited = () => {
        // Prefer the store-managed flag to avoid false positives from ephemeral property changes
        if (editedFlag === true) return true
        if (editedFlag === false) return false
        // Fallback: compare hashes when both are available
        if (!obj || !originObject) return false
        return originObject.hash !== obj.hash
      }

      const clearState = useCallback(() => {
        log(`useObject clearState`, obj)
        dispatch(objectFunctions.clearState({ obId }))
      })

      // Create and memoize a proxy so that property assignments automatically dispatch updates.
      // Defensive code for the proxy
      const proxiedObj = useMemo(() => {
        // Ensure `obj` is a valid object before creating the proxy
        const safeObj = obj || {} // Fallback to an empty object if `obj` is null or undefined

        return new Proxy(safeObj, {
          set(target, prop, value) {
            dispatch(setProperty({ obId, key: prop, value }))
            return true // Always return true to indicate success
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
            // if (prop === 'clearState' ) {
            //   return clearState
            // }

            return target[prop]
          }
        })
      }, [obj, originObject, editedFlag, dispatch, obId, save, revertEdits])
      if (obj) {
        return { formObject: proxiedObj, metaData: metaData }
      } else {
        return { formObject: null, metaData: null }
      }
    } catch (error) {
      console.error(`useObject error`, error.message)
      return null
    }
  }
}
