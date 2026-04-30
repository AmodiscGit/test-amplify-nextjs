import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { logd, loge } from './helperFuncs/logFuncs'
import * as objectStoreFuncs from 'src/s48/Store/slices/objects'
import * as moduleStoreFuncs from 'src/s48/Store/slices/modules'
import { openWindow } from 'src/s48/Store/slices/windowmanager'
import { setMetaData } from 'src/s48/Store/slices/metaData'
//import * as globalStoreFuncs from 'src/s48/Store/slices/global'
import * as workflowStoreFuncs from 'src/s48/Store/slices/workflow'
import { handleObjectEmissionLists } from 'src/s48/Store/slices/lists'

import { makeEmptyObject } from 'src/s48/Core/s48Object/objects/objectFactory'
import { getId } from 'src/s48/Core/s48Utilities/idGenerator'

import { makeMetaDataObjectFromData, fetchMetaData } from 'src/s48/Core/s48MetaData/metaDataManager'
import { renderTemplate } from 'src/s48/Admin/s48Templating/templateRenderer'
import { emitterWorkerServiceInst } from 'src/s48/Core/s48WorkerServices/workerServices'
import { validateObjectFromList } from './validation/dataInputValidator'
import { computeDefaultsFromMeta, applyDefaultsToObject } from 'src/s48/Core/s48MetaData/defaultsEvaluator'
//import { setWfRootLogsState } from '../s48Store/common'
import { batch } from 'react-redux'

// Enable verbose diagnostics when either NEXT_PUBLIC_S48_VERBOSE is truthy
// or localStorage.S48_VERBOSE is set to '1'|'true'|'yes'. No behavior changes—logs only.
const enableDebug = (() => {
  try {
    if (typeof window !== 'undefined') {
      const v = window?.localStorage?.getItem('S48_VERBOSE')
      if (v) return v === '1' || v === 'true' || v === 'yes'
    }
  } catch (e) {
    // ignore
  }
  const env = (typeof process !== 'undefined' && process?.env?.NEXT_PUBLIC_S48_VERBOSE) || ''
  return env === '1' || env === 'true' || env === 'yes'
})()

const log = (action, message, object) => {
  if (enableDebug) {
    logd(action, message, object)
  }
}

// Centralized helper: resolve a module object for emit handling and update module config in state
const applyModuleEmit = async (dispatch, getState, emitData) => {
  try {
    const state = getState()
    const objects = state.objects
    const obId = emitData?.obId || emitData?.object?.obId
    if (!obId) return

    // Resolve a candidate object from emit or store
    let modObj = emitData?.object || objects?.objectData?.[obId]

    // For MODULE emits, always fetch a fresh copy to ensure we apply persisted changes (e.g., renamed subnav)
    // If we don't yet know the namespace, do a lightweight fetch which we re-use
    if (!modObj || modObj?.nameSpace === 'S48.SYS.MODULE') {
      const refreshed = await gqlAPI.gqlAPIGetById(obId, false, true, true)
      modObj = refreshed?.object || modObj
    }

    if (modObj?.nameSpace === 'S48.SYS.MODULE') {
      dispatch(moduleStoreFuncs.updateModule({ object: modObj }))
    }
  } catch (e) {
    loge('applyModuleEmit', 'Failed to apply module emit', e?.message)
  }
}

// Middleware function
export const objectsMid = store => next => async action => {
  switch (action.type) {
    case 'objects/loadObject/pending':
      await handleLoadObject(store, action)
      break
    case 'objects/addObjectsToStore/pending':
      await handleAddObjectsToStore(store, action)
      break
    case 'objects/revertObject/pending':
      await handleRevertObject(store, action)
      break
    case 'objects/createObject/pending':
      return await handleCreateObject(store, action)
      break
    case 'objects/updateObject/pending':
      await handleUpdateObject(store, action)
      break
    case 'objects/moveObject/pending':
      await handleMoveObject(store, action)
      break
    case 'objects/loadMetaData/pending':
      throw new Error('objects/loadMetaData/pending is depricated. useMetadata hook instead')
      break

    case 'objects/createMetaData/pending':
      await handleCreateMetaData(store, action)
      break

    case 'objects/loadLookupList/pending':
      await handleLoadLookupList(store, action)
      break
    case 'objects/invalidateLookupList/pending':
      await handleInvalidateLookupList(store, action)
      break
    case 'objects/setProperty/pending':
      await handleSetProperty(store, action)
      break
    case 'objects/setProperties/pending':
      await handleSetProperties(store, action)
      break
    case 'objects/renderObjectTemplate/pending':
      //logd(action.type, 'objects/renderObjectTemplate', action)
      await handleRenderObjectTemplate(store, action)
      break
    case 'objects/renderTemplateMock/pending':
      //logd(action.type, 'objects/renderObjectTemplate', action)
      await handleRenderTemplateMock(store, action)
      break
    case 'objects/validateObject/pending':
      await handleValidateObject(store, action)
      break
    case 'objects/saveObject/pending':
      return await handleSaveObject(store, action)
      break
    case 'objects/archiveObject/pending':
      return await handleArchiveObject(store, action)
      break
    // RTU handling moved to rtuMid
    // When metadata is updated in the canonical slice, re-render any open windows using that namespace
    case 'metadata/setMetaData':
      await handleMetaDataSet(store, action)
      break
    default:
      break
  }

  return next(action)
}

// Helper function to handle loading an object
const handleLoadObject = async (store, action) => {
  try {
    //logd(action.type, 'FIRED', action)
    //const { dispatch } = store
    const { objects } = store.getState()

    const params = action.meta.arg
    const obId = params?.obId ?? params?.data
    const forceLoad = params?.forceLoad ?? false
    //logd(action.type, 'LOADING OBJECT params:', params)
    if (!obId) {
      throw new Error(`${action.type} an object id must be passed in as 'obId' or 'data'`)
    }

    if (!objects.objectData[obId] || forceLoad === true) {
      //logd(action.type, 'LOADING OBJECT:', objects)
      const objectQuery = await gqlAPI.gqlAPIGetById(obId, false)
      if (objectQuery.statusCode === 200 && objectQuery.object) {
        //logd(action.type, 'Object retrieved from API', objectQuery.object)
        await updateObjectImplementation(objectQuery.object, store, action)
      } else {
        loge(action.type, 'Failed to load object from API', objectQuery)
      }
    } else {
      //logd(action.type, 'OBJECT ALREADY IN STORE:', objects.objectData[obId])
    }
  } catch (error) {
    loge(action.type, 'Error in loadObject handler', error.message)
  }
}

const handleAddObjectsToStore = async (store, action) => {
  try {
    const { dispatch } = store
    const params = action.meta.arg
    const objectsToAdd = params?.objects ?? params?.data
    const deferOrigin = params?.deferOrigin === true
    const CHUNK_SIZE = params?.chunkSize ?? 75

    if (!objectsToAdd || !objectsToAdd.length) {
      return
      //return loge(action.type, 'NO OBJECTS TO ADD')
    }

    // Utility to yield to the event loop to keep UI responsive
    const yieldToBrowser = () => new Promise(res => setTimeout(res, 0))

    for (let i = 0; i < objectsToAdd.length; i += CHUNK_SIZE) {
      const slice = objectsToAdd.slice(i, i + CHUNK_SIZE)

      batch(() => {
        slice.forEach(object => {
          // Always set the live form object reference
          dispatch(objectStoreFuncs.setFormObjectState({ data: object }))

          if (!deferOrigin) {
            // Setting origin/hash eagerly can be expensive for large lists.
            // Only do this when not deferring (e.g., when opening/editing an object).
            try {
              dispatch(objectStoreFuncs.setObjectOriginHashState({ obId: object.obId, hash: object.hash }))
              dispatch(objectStoreFuncs.setOriginFormObjectState({ data: object }))
            } catch (e) {
              // If hash/clone access triggers heavy work, we silently skip to avoid jank
            }
          }
        })
      })

      // Yield after each chunk to avoid blocking the main thread
      // eslint-disable-next-line no-await-in-loop
      await yieldToBrowser()
    }
  } catch (error) {
    loge(action.type, 'Error in handleAddObjectsToStore handler', error.message)
  }
}

const handleRevertObject = async (store, action) => {
  try {
    const { objects } = store.getState()
    const params = action.meta.arg
    const obId = params?.obId ?? params?.data
    log(action.type, 'handleRevertObject params', params)
    const originObject = objects.objectState[obId]?.originObject
    // logd(action.type, 'handleRevertObject objects (state)', objects)
    // logd(action.type, 'handleRevertObject originObject', originObject)
    await updateObjectImplementation(originObject, store, action)
  } catch (error) {
    loge(action.type, 'Error in handleRevertObject', error.message)
  }
}

const handleCreateObject = async (store, action) => {
  try {
    const { dispatch } = store
    const { metadata } = store.getState()
    const params = action.meta.arg
    log(action.type, 'params', params)
    const objectParamsIn = params?.objectParams ?? params?.data
    const objectIn = params?.object
    const openWindowIn = params?.openWindow ?? true
    const insertBefore = params?.insertBefore ?? null

    if (!objectParamsIn && !objectIn) {
      throw new Error(`${action.type} objectParams or object must be passed in as 'objectParams' or 'data' or 'object'`)
    }

    if (objectParamsIn) {
      //   log(action.type, 'Object params', objectParams)
      let newObject = await makeEmptyObject(
        params?.parentId ?? 'NONE',
        params?.nameSpace ?? 'NONE',
        params?.objName ?? 'New object'
      )

      //log(action.type, 'newObject', newObject)

      //if an object has been passed in...
      // Sanitize template-provided keys that must not override generated identity
      const sanitizedParams = { ...objectParamsIn }
      // obId: allow caller to supply a non-empty custom obId; ignore if empty string/null
      if (sanitizedParams && Object.prototype.hasOwnProperty.call(sanitizedParams, 'obId')) {
        const incomingId = sanitizedParams.obId
        if (typeof incomingId === 'string' && incomingId.trim() !== '') {
          newObject.obId = incomingId.trim()
        }
        delete sanitizedParams.obId
      }
      // Never accept client-provided version IDs for new object creation
      if (sanitizedParams && Object.prototype.hasOwnProperty.call(sanitizedParams, 'vid')) {
        delete sanitizedParams.vid
      }
      if (sanitizedParams && Object.prototype.hasOwnProperty.call(sanitizedParams, 'prvid')) {
        delete sanitizedParams.prvid
      }
      for (const key in sanitizedParams) {
        //iterate through the properties of a flat object
        newObject[key] = sanitizedParams[key] // This will invoke the proxy's set trap and assign them to the right places
      }

      // Final safety: ensure identity fields are valid after applying params
      try {
        if (typeof newObject.obId !== 'string' || newObject.obId.trim() === '') {
          newObject.obId = getId()
        }
      } catch (e) {
        newObject.obId = getId()
      }

      // Compute and apply metadata defaults BEFORE baselining (only for NEW objects)
      try {
        const ns = (newObject?.nameSpace || '').split('>>')[0]
        let meta = metadata?.metaData?.[ns]
        if (!meta) {
          meta = await fetchMetaData(ns)
        }
        if (meta && newObject?.vid === 'NEW') {
          const defaults = computeDefaultsFromMeta(meta, newObject)
          applyDefaultsToObject(newObject, defaults)
        }
      } catch (e) {
        // Non-fatal
      }

      // Ensure objName is always populated: prefer provided values, then metadata defaults, then final fallback
      try {
        const nameCandidate = (params?.objName || objectParamsIn?.objName || newObject?.objName || '').toString()
        if (!nameCandidate || nameCandidate.trim() === '') {
          newObject.objName = 'New Item'
        } else {
          newObject.objName = nameCandidate.trim()
        }
      } catch (e) {
        newObject.objName = newObject?.objName || 'New Item'
      }

      await updateObjectImplementation(newObject, store, action)
      if (openWindowIn) {
        dispatch(openWindow({ obId: newObject.obId, props: { insertBefore } }))
      }
    } else if (objectIn) {
      const savedObject = await gqlAPI.gqlAPISaveObjectAndEmit(objectIn, {})
      await updateObjectImplementation(savedObject, store, action)
      if (openWindowIn) {
        dispatch(openWindow({ obId: savedObject.obId, props: { insertBefore } }))
      }
      return savedObject
    } else {
      loge(action.type, 'NO OBJECT OR PARAMS PASSED IN:')
      return null
    }
  } catch (error) {
    loge(action.type, 'Error in handleCreateObject handler', error.message)
  }
}

const handleUpdateObject = async (store, action) => {
  const params = action.meta.arg
  const object = params?.data ?? params?.object ?? params?.formObject
  await updateObjectImplementation(object, store, action)
}

const handleMoveObject = async (store, action) => {
  try {
    const { dispatch } = store
    const { objects } = store.getState()
    const params = action.meta.arg
    const { parentId, obId } = params
    log(action.type, 'handleMoveObject', params)
    if (!obId) throw new Error(`${action.type} obId must be passed in as 'obId'`)
    if (!parentId) throw new Error(`${action.type} parentId must be passed in as 'parentId'`)

    let objToMove = null
    if (!objects.objectData[obId]) {
      //log(action.type, 'LOADING OBJECT:', objects)
      const objectQuery = await gqlAPI.gqlAPIGetById(obId, false)
      if (objectQuery.statusCode === 200 && objectQuery.object) {
        log(action.type, 'Object retrieved from API', objectQuery.object)
        objToMove = objectQuery.object
      } else {
        loge(action.type, 'Failed to load object from API', objectQuery)
      }
    } else {
      log(action.type, 'Got object form store', objects.objectData[obId])
      objToMove = objects.objectData[obId]
    }

    if (objToMove) {
      log(action.type, 'Calling gqlAPIMoveObject', objToMove)
      const moveResult = await gqlAPI.gqlAPIMoveObject(parentId, objToMove.obId)
      log(action.type, 'Move result', moveResult)
      const object = moveResult.object
      dispatch(objectStoreFuncs.setObjectOriginHashState({ obId: object.obId, hash: object.hash }))
      dispatch(objectStoreFuncs.setOriginFormObjectState({ data: object }))
      dispatch(objectStoreFuncs.setFormObjectState({ data: object }))
      // Do not update workflow tree here; rely on server emit post-move
    }
  } catch (error) {
    loge(action.type, 'Error in handleMoveObject handler', error.message)
  }
}

const updateObjectImplementation = async (object, store, action) => {
  //log('objects/...', 'updateObject = async (object, store)... called:', object, store)
  //log(action.type, `updateObjectImplementation for ${object.nameSpace}`, object.obId)
  try {
    if (!store) {
      throw new Error(`objects Mid updateObject() store must be passed in as 'store'`)
    }
    const { dispatch } = store
    const { objects } = store.getState()

    //  log('objects/...', 'updateObject = async (object, store)... object:', object)

    if (!object) {
      throw new Error(`objects Mid updateObject() an object must be passed in as 'object'`)
    }

    //load wf node if in workflow - this will also set the correct actions for the object in the workflow store
    if (object?.nodeId) {
      dispatch(workflowStoreFuncs.loadNode({ object: object }))
    }

    //log('objects/...', 'updateObject = async (object, store)... reset the origin states', 'pending')
    //resets the origin states
    dispatch(objectStoreFuncs.setObjectOriginHashState({ obId: object.obId, hash: object.hash }))
    dispatch(objectStoreFuncs.setOriginFormObjectState({ data: object }))
    //log('objects/...', 'updateObject = async (object, store) origin states set', 'success')

    //sets the working formObject (do NOT touch workflow tree here; wait for emits)
    dispatch(objectStoreFuncs.setFormObjectState({ data: object }))

    //validation is done at the renderTemplate stage as that is what determines the validity
  } catch (error) {
    loge(action.type, 'Error in updateObject handler', error.message)
  }
}

const handleCreateMetaData = async (store, action) => {
  const { dispatch } = store
  const params = action.meta.arg
  const { object } = params
  // Normalize NS and avoid using cache so we get an accurate existence check
  const ns = (object?.nameSpace || '').split('>>')[0]
  const metaObId = `METADATA||${ns}`
  const checkExists = await gqlAPI.gqlAPIGetById(metaObId, false)
  log(action.type, 'createMetadataMutation exists already?', checkExists)
  if (checkExists?.object) {
    // No direct store write; emits will refresh metadata slice.
    if (params?.openWindow === true && checkExists.object) {
      dispatch(openWindow({ obId: checkExists.object.obId }))
    }
  } else {
    const createMetadataMutation = await gqlAPI.gqlAPICreateMetaData({ ...object, nameSpace: ns })
    log(action.type, 'createMetadataMutation result', createMetadataMutation)
    // No direct store write; rely on emit pipeline (local/remote) to update metadata slice.
    if (params?.openWindow === true && createMetadataMutation?.object) {
      dispatch(openWindow({ obId: createMetadataMutation.object.obId }))
    }
  }
}

const handleInvalidateLookupList = async (store, action) => {
  throw new Error('handleInvalidateLookupList Depricated')
  const { dispatch } = store
  const { objects } = store.getState()
  const params = action.meta.arg
  const lookupKey = params?.lookupKey
  const reload = params?.reloadList
  if (lookupKey) {
    const existing = objects.lookupLists[lookupKey]
    if (existing) {
      if (reload !== true) {
        dispatch(objectStoreFuncs.setLookupList({ key: lookupKey, data: [], filterType: 'NAMESPACE' }))
      } else {
        dispatch(objectStoreFuncs.loadLookupList({ data: { lookup: { nameSpace: lookupKey } }, forceReload: true }))
      }
    }
  }
}

//currently only by namespace
//so we can invalidate if the nameSpace is updated
const handleLoadLookupList = async (store, action) => {
  const { dispatch } = store
  const { objects } = store.getState()
  const params = action.meta.arg
  //log(action.type, 'handleLookupList params', params)
  //INITIALLY WE ARE ONLY DOING BY NAMESPACE BUT WILL MOVE TO DIFFERENT
  try {
    const searchTerm = params?.data?.lookup?.nameSpace
    const forceReload = params?.forceReload ?? false
    if (searchTerm) {
      const existing = objects.lookupLists[searchTerm]
      if (existing && forceReload !== true) {
        log(action.type, 'List already in state', action)
        return
      }
      //log(action.type, 'handleLookupList search term', searchTerm)
      const queryResult = await gqlAPI.gqlAPIListByNameSpaceAndName(searchTerm, '', true)
      //log(action.type, 'lookup  queryResult', queryResult)
      //now process the result
      const optionsTemplate = params?.optionTemplate
      let lookupListArray = []
      //log(action.type, 'optionsTemplate', optionsTemplate)
      if (optionsTemplate) {
        lookupListArray = queryResult.objects.map(item => {
          const newObj = {}
          for (const [key, value] of Object.entries(optionsTemplate)) {
            //looks at each key in the which is typically:  {value: 'fieldname', label: 'field / names'}
            try {
              const regex = /\$\{.*?\}/
              if (regex.test(value) === false) {
                newObj[key] = item[value]
              } else {
                //log("Lookup list complex template present")
                const processedValue = processLookupOptionsTemplate(value, item)
                //console.log('processedValue', processedValue)
                newObj[key] = processedValue
              }
            } catch (error) {
              console.error('Error processing list generation', error.message)
            }
          }

          return newObj
        })
      }
      //    logd(action.type, 'lookupListArray', lookupListArray)
      dispatch(objectStoreFuncs.setLookupList({ key: searchTerm, data: lookupListArray, filterType: 'NAMESPACE' }))
    }
  } catch (error) {}
}

const processLookupOptionsTemplate = (template, data) => {
  const regex = /\$\{(.*?)\}/g
  return template.replace(regex, (match, key) => {
    return data[key.trim()] ?? match
  })
}

const handleSetProperty = async (store, action) => {
  const { dispatch } = store
  const { objects } = store.getState()
  const params = action.meta.arg

  const { obId, object, prop, value, key } = params
  //logd(action.type, `{ obId, object, prop, value, key }`, { obId, object, prop, value, key })
  try {
    if (!obId && !object) {
      throw new Error(`${action.type} obId or object cannot be null`)
    }
    if (!prop && !key) {
      throw new Error(
        `${action.type} prop or key cannot be null. The full property metadata or just the filed key can be passed in`
      )
    }

    const propKey = prop?.key ?? key
    let objInState = objects.objectData[obId]
    if (!objInState) {
      //logd(action.type, `Object not in state... try object param...`, obId)
      if (object) {
        //logd(action.type, `Has object`, obId)
        objInState = object
      } else {
        logd(action.type, `No object in state or passed in. Property cannot be set`, obId)
        return
      }
    }

    // Ensure origin baseline exists BEFORE first edit so first keystroke marks edited
    const hasOrigin =
      objects.originHashes?.[objInState.obId] !== undefined && objects.originHashes?.[objInState.obId] !== null
    if (!hasOrigin) {
      try {
        dispatch(objectStoreFuncs.setObjectOriginHashState({ obId: objInState.obId, hash: objInState.hash }))
        dispatch(objectStoreFuncs.setOriginFormObjectState({ data: objInState }))
      } catch (e) {
        // non-fatal; proceed with edit
      }
    }

    //logd(action.type, `Object in state`, objInState)
    const objectClone = objInState.clone()

    objectClone[propKey] = value
    if (prop?.setname === true || (prop?.setName === true && propKey !== 'objName')) {
      objectClone.objName = value
    }
    //logd(action.type, `Edited form prop`, objectClone)

    dispatch(objectStoreFuncs.setFormObjectState({ data: objectClone }))
    //logd(action.type, `formObject to edit`, formObject)
  } catch (error) {
    logd(action.type, `Error`, error.message)
  }
}

const handleSetProperties = async (store, action) => {
  const { dispatch } = store
  const { objects } = store.getState()
  const params = action.meta.arg
  //logd(action.type, 'handleSetProperties', params)
  const { obId, data } = params
  const sourcePropMeta = params?.prop // metadata of the initiating field (may carry setname)
  try {
    if (!obId) {
      throw new Error(`${action.type} obId cannot be null`)
    }
    if (!data) {
      throw new Error(`${action.type} data cannot be null, It should be and array of properties to change`)
    }
    const objInState = objects.objectData[obId]

    // Ensure origin baseline exists BEFORE first edit so first change marks edited
    const hasOrigin = objects.originHashes?.[obId] !== undefined && objects.originHashes?.[obId] !== null
    if (!hasOrigin && objInState) {
      try {
        dispatch(objectStoreFuncs.setObjectOriginHashState({ obId, hash: objInState.hash }))
        dispatch(objectStoreFuncs.setOriginFormObjectState({ data: objInState }))
      } catch (e) {
        // ignore
      }
    }

    const formObject = objInState.clone()
    data.forEach(prop => {
      formObject[prop.key] = prop.value
    })
    // If the initiating property is flagged to set name, mirror its value to objName
    try {
      if (
        sourcePropMeta &&
        (sourcePropMeta.setname === true || (sourcePropMeta.setName === true && sourcePropMeta.key !== 'objName'))
      ) {
        const srcKey = sourcePropMeta.key
        // Find the value that was set for the source key in this batch
        const srcEntry = Array.isArray(data) ? data.find(d => d && d.key === srcKey) : null
        if (srcEntry) formObject.objName = srcEntry.value
      }
    } catch {}
    dispatch(objectStoreFuncs.setFormObjectState({ data: formObject }))
  } catch (error) {
    loge(action.type, 'handleSetProperties', error.message)
  }
}

const handleRenderObjectTemplate = async (store, action) => {
  try {
    //logd(action.type, 'Start template rendering process', action)
    //Will render template and store in objectTemplates in objects state
    //Templates consist of control and property definitions which are then rendered by the control renderer
    //this will be rerendered many times due to validation and templates being dynamic based on the objectsData

    const { dispatch } = store
    const { objects, metadata, windowmanager } = store.getState()

    const params = action.meta.arg
    //logd(action.type, 'params', params)
    const formObject = params?.data ?? params?.formObject ?? params?.object

    const metaDataIn = params?.metaData
    if (!formObject) {
      loge(action.type, 'no formObject was passed in to render a template:', error.message)
      throw new Error(`no formObject was passed in to render a template`)
    }

    //logd(action.type, 'handleRenderObjectTemplate objectsStore', objects)

    const ns = (formObject?.nameSpace || '').split('>>')[0]
    const metaData = metaDataIn ?? metadata?.metaData?.[ns]
    log(action.type, 'TEMPLATE_RENDER start', {
      obId: formObject?.obId,
      nameSpace: formObject?.nameSpace,
      metaVid: metaData?.vid,
      devMode: windowmanager?.devMode === true
    })
    //logd(action.type, `${formObject.nameSpace} - metaData.properties`, metaData.properties)

    // Disable devMode for system namespaces
    const isSysNs = typeof ns === 'string' && ns.startsWith('S48.SYS')
    const effectiveDevMode = windowmanager?.devMode === true && isSysNs !== true
    const templateBuild = await renderTemplate({ formObject, metaData, devMode: effectiveDevMode })
    //logd(action.type, `templateBuild for ${formObject.objName}`, templateBuild)
    dispatch(objectStoreFuncs.setObjectTemplateState({ obId: formObject.obId, data: templateBuild }))
    log(action.type, 'TEMPLATE_RENDER end', {
      obId: formObject?.obId,
      controls: Array.isArray(templateBuild?.templateBuild?.controls)
        ? templateBuild.templateBuild.controls.length
        : undefined,
      valid: templateBuild?.validationProps ? 'hasValidation' : 'noValidationProps'
    })

    //logd(action.type, 'handleRenderObjectTemplate Template build', templateBuild)
    await handleValidateObject(store, action, formObject, templateBuild?.validationProps)
  } catch (error) {
    loge(action.type, 'handleRenderObjectTemplate error:', error.message)
  }
}

// Re-render all open windows that use the updated metadata namespace
const handleMetaDataSet = async (store, action) => {
  try {
    const { dispatch } = store
    const { windowmanager, objects } = store.getState()
    const nameSpace = action?.payload?.nameSpace
    const metaData = action?.payload?.data
    if (!nameSpace || !metaData) return

    const wmState = windowmanager?.windowManagerState || {}
    const openWindows = Object.values(wmState).filter(w => w?.open === true)
    // Trigger targeted template re-renders for objects whose namespace matches
    let count = 0
    for (const win of openWindows) {
      const obj = objects?.objectData?.[win.obId]
      if (!obj) continue
      const objNs = (obj?.nameSpace || '').split('>>')[0]
      if (objNs === nameSpace) {
        count += 1
        dispatch(objectStoreFuncs.renderObjectTemplate({ formObject: obj, metaData }))
      }
    }
    // Additionally, if the metadata object window is open (METADATA||ns), refresh that object and re-render
    const metaObId = `METADATA||${nameSpace}`
    const metaWinOpen = openWindows.some(w => w.obId === metaObId)
    if (metaWinOpen) {
      try {
        // Force a fresh fetch to avoid stale local cache
        const fetched = await gqlAPI.gqlAPIGetById(metaObId, false, true, true)
        const refreshedObj = fetched?.object
        if (refreshedObj) {
          await updateObjectImplementation(refreshedObj, store, action)
          dispatch(objectStoreFuncs.renderObjectTemplate({ formObject: refreshedObj }))
        }
      } catch (e) {
        // non-fatal
      }
    }
    log('metadata/setMetaData', 'Triggered template re-render(s)', { nameSpace, count })
  } catch (error) {
    loge('metadata/setMetaData', 'Error handling metadata update trigger', error?.message)
  }
}

const handleRenderTemplateMock = async (store, action) => {
  try {
    //This is to render a template for editing...
    //Mock data can exist in the metaData  / workflow template
    //we will create an ephemeral s48Object it can work with...
    //either with nameSpace or nodeId
    const { dispatch } = store
    const { objects } = store.getState()
    const params = action.meta.arg
    let mockObject = params?.mockObject
    const nameSpace = params?.nameSpace
    const template = params?.template
    const nodeId = params?.nodeId
    //create the ephemeral form object...
    // if (!mockObject) {
    //   mockObject = await makeEmptyObject('NONE', nameSpace, 'Mock object')
    //   mockObject.nodeId = nodeId
    //   mockObject.obId = `MOCK||${nameSpace}`
    //   //NEED TO ADD TO STATE...
    //   dispatch(objectStoreFuncs.setFormObjectState({ data: mockObject }))
    // }
    // logd(action.type, `mock object`, mockObject)

    //const metaData = objects.metaData[mockObject.nameSpace]

    //logd(action.type, `mock object metadata`, metaData)

    const templateBuild = await renderTemplate({ template, isMock: true })
    logd(action.type, `templateBuild for ${mockObject?.objName ?? 'No Name'}`, templateBuild)

    dispatch(objectStoreFuncs.setObjectTemplateState({ obId: mockObject.obId, data: templateBuild }))

    //logd(action.type, 'handleRenderObjectTemplate Template build', templateBuild)
    //await handleValidateObject(store, action, mockObject, templateBuild?.validationProps)
  } catch (error) {
    loge(action.type, 'handleRenderTemplateMock', error.message)
  }
}

const handleValidateObject = async (store, action, formObject, validationProps) => {
  //this very much depends on the template that is rendered...
  //just need the obId... a template and object should be in place at this point...
  try {
    const { dispatch } = store

    if (!formObject) {
      throw new Error('handleValidateObject. formObject cannot be null')
    }

    //logd(action.type, 'validationProps...', validationProps)
    if (validationProps && validationProps.length) {
      const validationResult = validateObjectFromList(validationProps, formObject)
      //logd(action.type, '??????? validationResult', validationResult)
      dispatch(objectStoreFuncs.setObjectValidationState({ obId: formObject.obId, data: validationResult }))
    } else {
      dispatch(
        objectStoreFuncs.setObjectValidationState({ obId: formObject.obId, data: { valid: true, propMessages: {} } })
      )
      //logd(action.type, 'NO VALIDAITON PROPS', action)
    }
  } catch (error) {
    loge(action.type, 'handleRenderObjectTemplate', error.message)
  }
}

const handleSaveObject = async (store, action) => {
  const { dispatch } = store
  const { objects } = store.getState()
  const params = action.meta.arg
  //logd(action.type, `SAVE params`, params)
  const { obId, object } = params

  const formObjectToSave = object ?? objects.objectData[obId]

  //TODO: handle metadata change? Or does it handle on the fly
  if (formObjectToSave) {
    const savedObject = await gqlAPI.gqlAPISaveObjectAndEmit(formObjectToSave, {})

    if (savedObject) {
      try {
        // Always fetch fresh from server after save to ensure UI reflects persisted data
        const refreshed = await gqlAPI.gqlAPIGetById(savedObject.obId, false, true, true) // useCache=false, wrap=true, clearCache=true
        if (refreshed?.statusCode === 200 && refreshed?.object) {
          await updateObjectImplementation(refreshed.object, store, action)
        } else {
          await updateObjectImplementation(savedObject, store, action)
        }
      } catch (e) {
        await updateObjectImplementation(savedObject, store, action)
      }
    }
  }
}

const handleArchiveObject = async (store, action) => {
  const { dispatch } = store
  const { objects } = store.getState()
  const params = action.meta.arg
  logd(action.type, `ARCHIVE params`, params)
  const { object } = params
  const archiveResult = await gqlAPI.gqlAPIArchiveObject(object)

  if (archiveResult.statusCode === 200) {
    logd(action.type, `Removing object from store`, params)
    dispatch(objectStoreFuncs.removeObject({ obId: object.obId }))
  }
}

// RTU helpers/handlers moved to rtuMid
