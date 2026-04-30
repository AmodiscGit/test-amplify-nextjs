// This store is responsible for managing lists of objects based on various criteria such as
// namespace, parent, workflow node, and silos.
// It handles the addition, removal, and updates of objects in these lists. Based on emits

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { cloneDeep } from 'lodash'
import chalk from 'chalk'
import { LoggingClass } from './common/LoggingClass'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'

import * as objectFuncs from 'src/s48/Store/slices/objects'
import { enableMapSet } from 'immer'
enableMapSet()

const reducerName = 'lists'

const enableLogging = false
const enableDebugLogging = true
const enableVerboseLogging = false

const log = new LoggingClass({
  prefix: 'LISTS',
  textColor: chalk.black,
  bgColor: chalk.bgGreenBright,
  enableLogging,
  enableVerboseLogging,
  enableDebugLogging
})

const getReffedData = objects => {
  // Add the objects to the centralized store
  const mapping = objects.reduce((acc, obj) => {
    // Instead of storing the data directly, save a reference.
    // the latest version of the object from the store by its id.
    acc.set(obj.obId, {
      obId: obj.obId,
      vid: obj.vid,
      nameSpace: obj.nameSpace,
      parentId: obj.parentId,
      nodeId: obj?.nodeId,
      objName: obj.objName,
      props: obj.props
    })
    return acc
  }, new Map())

  return {
    persist: false,
    list: mapping,
    count: mapping.size,
    reffed: true
  }
}

export const handleObjectEmissionLists = createAsyncThunk(
  `${reducerName}/handleObjectEmission`,
  async (params, { dispatch, getState }) => {
    const emitData = params.emitData
    log.debug(`================ handleObjectEmissionLists emitData`, emitData)
    //const scope = emitData.scope
    const obId = emitData?.obId ?? emitData?.object?.obId
    const objectsState = getState().objects
    let JSONData = {}

    if (emitData.type === 'archive') {
      log.debug(`================ handleObjectEmissionLists ARCHIVE`, emitData)
      const listsState = getState().lists
      processListItemArchive(dispatch, listsState, obId, 'nameSpaceLists')
      processListItemArchive(dispatch, listsState, obId, 'parentLists')
      processListItemArchive(dispatch, listsState, obId, 'parentListsNameSpace')
      processListItemArchive(dispatch, listsState, obId, 'wfNodeLists')
      processListItemArchive(dispatch, listsState, obId, 'siloALists')
      processListItemArchive(dispatch, listsState, obId, 'siloBLists')
      processListItemArchive(dispatch, listsState, obId, 'siloCLists')
      processListItemArchive(dispatch, listsState, obId, 'siloDLists')
      processListItemArchive(dispatch, listsState, obId, 'siloELists')
      processListItemArchive(dispatch, listsState, obId, 'siloFLists')
      processListItemArchive(dispatch, listsState, obId, 'siloGLists')
      processListItemArchive(dispatch, listsState, obId, 'assignedToLists')
      processListItemArchive(dispatch, listsState, obId, 'assignedFromLists')
      return
    }

    if (emitData.scope === 'remote' && emitData?.jsonData) {
      try {
        JSONData = JSON.parse(emitData?.jsonData)
      } catch (error) {
        console.error('Error parsing JSON data in handleObjectEmissionLists:', error)
      }
    }

    const objectInfo = {
      obId: emitData?.obId ?? emitData?.object?.obId,
      vid: emitData?.vid ?? emitData?.object?.vid,
      nameSpace: emitData?.nameSpace ?? emitData?.object?.nameSpace,
      parentId: emitData?.parentId ?? emitData?.object?.parentId,
      nodeId: emitData?.nodeId ?? emitData?.object?.nodeId,
      siloA: JSONData?.siloA ?? emitData?.object?.siloA, //TODO: Have to look in JSON Data
      siloB: JSONData?.siloB ?? emitData?.object?.siloB,
      siloC: JSONData?.siloC ?? emitData?.object?.siloC,
      siloD: JSONData?.siloD ?? emitData?.object?.siloD,
      siloE: JSONData?.siloE ?? emitData?.object?.siloE,
      siloF: JSONData?.siloF ?? emitData?.object?.siloF,
      siloG: JSONData?.siloG ?? emitData?.object?.siloG
    }

    if (emitData?.scope === 'remote') {
      log.debug(`================ handleObjectEmissionLists remote objectInfo`, objectInfo)
    }

    //log.debug('================ handleObjectEmissionLists objectInfo', { emitData, objectInfo })
    //log.debug('############## handleObjectEmission objects state', objects.objectData)

    const obInState = objectsState.objectData[obId]
    const inState = obInState ? true : false
    //log.debug('############ Object in state', obInState)
    // if (!obInState) {
    //   log.debug('############ Remote RTU. Object is not open anywhere so ignore')
    //   return
    // }
    // else {
    //   log.debug('############ RTU. Object is in state')
    // }

    await Promise.all([
      dispatch(handleObjectEmissionNameSpaces({ objectInfo, inState })),
      dispatch(handleObjectEmissionParents({ objectInfo, inState })),
      dispatch(handleObjectEmissionParentNameSpaces({ objectInfo, inState })),
      dispatch(handleObjectEmissionSilos({ objectInfo, inState })),
      dispatch(handleObjectEmissionWFNodes({ objectInfo, inState })),
      dispatch(handleObjectEmissionAssigned({ objectInfo, inState }))
      //####################################
    ])
    dispatch(handleObjectEmissionListRemovals({ objectInfo, inState })) //THIS WILL REMOVE THE OBJECT FROM ANY LISTS IT NO LONGER BELONGS TO
    return
  }
)

export const getListKey = (listName, objectInfo) => {
  switch (listName) {
    case 'nameSpaceLists': {
      const ns = objectInfo?.nameSpace ?? objectInfo?.primaryKey
      const nm = objectInfo?.name ?? objectInfo?.secondaryKey ?? ''
      return `${ns}_${nm}`
    }
    case 'parentLists': {
      const pid = objectInfo?.parentId ?? objectInfo?.primaryKey ?? objectInfo?.obId ?? objectInfo?.id
      const nm = objectInfo?.name ?? objectInfo?.secondaryKey ?? ''
      return `${pid}_${nm}`
    }
    case 'parentListsNameSpace': {
      const pid = objectInfo?.parentId ?? objectInfo?.primaryKey ?? objectInfo?.obId
      const ns = objectInfo?.nameSpace ?? objectInfo?.ns
      return `${pid}_${ns}`
    }
    case 'wfNodeLists': {
      const nid = objectInfo?.nodeId ?? objectInfo?.primaryKey
      return `${nid}`
    }
    case 'siloALists':
      return `${objectInfo.nameSpace}_${objectInfo?.siloValue ?? objectInfo?.siloA}A`
    case 'siloBLists':
      return `${objectInfo.nameSpace}_${objectInfo?.siloValue ?? objectInfo?.siloB}B`
    case 'siloCLists':
      return `${objectInfo.nameSpace}_${objectInfo?.siloValue ?? objectInfo?.siloC}C`
    case 'siloDLists':
      return `${objectInfo.nameSpace}_${objectInfo?.siloValue ?? objectInfo?.siloD}D`
    case 'siloELists':
      return `${objectInfo.nameSpace}_${objectInfo?.siloValue ?? objectInfo?.siloE}E`
    case 'siloFLists':
      return `${objectInfo.nameSpace}_${objectInfo?.siloValue ?? objectInfo?.siloF}F`
    case 'siloGLists':
      return `${objectInfo.nameSpace}_${objectInfo?.siloValue ?? objectInfo?.siloG}G`
    case 'assignedToLists': {
      const ns = objectInfo?.nameSpace ?? objectInfo?.ns
      const assignedToId = objectInfo?.assignedToId ?? objectInfo?.primaryKey
      if (!assignedToId) return null
      return ns ? `${ns}_${assignedToId}` : `${assignedToId}`
    }
    case 'assignedFromLists': {
      const ns = objectInfo?.nameSpace ?? objectInfo?.ns
      const assignedById = objectInfo?.assignedById ?? objectInfo?.primaryKey
      if (!assignedById) return null
      return ns ? `${ns}_${assignedById}` : `${assignedById}`
    }
    default:
      return null
  }
}

const applyChangesToList = async (listName, dispatch, listsState, objectInfo, inState) => {
  //THE LIST HAS THE PRIMARY AND SECONDARY KEY THAT WERE USED TO LOAD IT AS PROPERTIES....
  // log.debug(`listsStates`, listsState)

  //we can get the specific list to update / insert
  //this funciton is called for each list type - but will only update or insert if the list is there

  const _listKey = getListKey(listName, objectInfo) //OK THIS COULD BE OUR ISSUE... FR REMOVING. THE KEY CHANGES SO WONT APPEAR IN THE LIST... SO WE DONT KNOW TO REMOVE IT
  const list = listsState[listName][_listKey] //SO THIS FINDS A SPECIFIC LIST BASED ON THE KEY (WHICH IS THE CONFIGURATION ON WHAT TO DISPLAY IN THE LIST)

  if (list) {
    // log.debug(`LIST for ${listName}`, list)
    const objectEntry = list._root.get(objectInfo.obId)
    if (objectEntry) {
      //log.debug(`^^^^^^^^ Updating object in ${listName}`, { listName, _listKey })
      //check it still matches the key of the list
      dispatch(
        updateListEntry({
          listName,
          listKey: _listKey,
          obId: objectInfo.obId,
          obInfo: objectInfo
        })
      )
    } else {
      //log.debug(`+++++++ Adding object to ${listName}`, { listName, _listKey })
      if (!inState) {
        //log.debug(`Processing list object entry:`, objectEntry)
        dispatch(objectFuncs.loadObject({ obId: objectInfo.obId }))
      }
      dispatch(
        addListEntry({
          listName,
          listKey: _listKey,
          obId: objectInfo.obId,
          obInfo: objectInfo
        })
      )
    }
  } else {
    log.debug(`List ${listName} does not exist for key ${_listKey}, so not adding object`, { listName, _listKey })
    // If the list does not exist, we do not add the object to it
    // This is to prevent adding objects to lists that are not loaded or do not exist
  }
}

// Consolidated handler for simple list types (nameSpace, parent, parentNameSpace)
const handleListEmission = async (listName, params, { getState, dispatch }) => {
  try {
    const objectInfo = params.objectInfo
    const inState = params.inState
    log.debug(`handleSimpleListEmission for ${listName}`, objectInfo)
    const listsState = getState().lists
    applyChangesToList(listName, dispatch, listsState, objectInfo, inState)
    return
  } catch (error) {
    console.error(`Error in handleSimpleListEmission for ${listName}`, error.message)
    return
  }
}

export const handleObjectEmissionListRemovals = createAsyncThunk(
  `${reducerName}/handleObjectEmissionListRemovals`,
  async (params, { getState, dispatch }) => {
    try {
      const objectInfo = params.objectInfo
      //const inState = params.inState
      const listsState = getState().lists
      //log.debug(`=========== handleObjectEmissionListRemovals`, { listsState, objectInfo, inState })
      processListItemRemovals(dispatch, listsState, objectInfo, 'nameSpaceLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'parentLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'parentListsNameSpace')
      processListItemRemovals(dispatch, listsState, objectInfo, 'wfNodeLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'siloALists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'siloBLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'siloCLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'siloDLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'siloELists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'siloFLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'siloGLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'assignedToLists')
      processListItemRemovals(dispatch, listsState, objectInfo, 'assignedFromLists')
      //console.log(`nameSpaceLists`, _nameSpaceLists)
    } catch (error) {
      log.error('Error in handleObjectEmissionListRemovals', error.message)
    }
  }
)

const getPrimaryKeyName = listName => {
  //gets the vale to compare in the lists to see if there is a match
  switch (listName) {
    case 'nameSpaceLists':
      return 'nameSpace'
    case 'parentLists':
      return 'parentId'
    case 'parentListsNameSpace':
      return 'parentId'
    case 'wfNodeLists':
      return 'nodeId'
    case 'siloALists':
      return 'siloA'
    case 'siloBLists':
      return 'siloB'
    case 'siloCLists':
      return 'siloC'
    case 'siloDLists':
      return 'siloD'
    case 'siloELists':
      return 'siloE'
    case 'siloFLists':
      return 'siloF'
    case 'siloGLists':
      return 'siloG'
    case 'assignedToLists':
      return 'assignedToId'
    case 'assignedFromLists':
      return 'assignedById'
    default:
      return null
  }
}

const processListItemArchive = (dispatch, listsState, obId, listsName) => {
  const listGroup = listsState?.[listsName]
  //log.debug(`::::: findListsWithObId listGroup`, listGroup)
  if (listGroup) {
    // log.debug(`::::: ------ ARCHIVING OBJECT ${listsName} GROUP EXISTS IN STATE`, listGroup)

    const _lists = Object.entries(listGroup)
      .filter(([name, list]) => list._root?.has(obId))
      .map(([name, list]) => ({ name, list }))

    if (_lists.length > 0) {
      //log.debug(`::::: ------ ARCHIVING OBJECT ${obId} EXISTS IN ${listGroup.name}`)
      for (const { name, list } of _lists) {
        const objectEntry = list._root.get(obId)
        if (objectEntry) {
          log.debug(`::::: ------ ARCHIVING OBJECT ${obId} from list ${listsName} with key ${name}`)
          dispatch(removeListEntry({ listName: listsName, listKey: name, obId: obId }))
        }
      }
    }
  }
}

const processListItemRemovals = (dispatch, listsState, objectInfo, listsName) => {
  //returns any list that contains the obId
  const listGroup = listsState?.[listsName]
  //log.debug(`::::: findListsWithObId listGroup`, listGroup)
  if (listGroup) {
    const _lists = Object.entries(listGroup)
      .filter(([name, list]) => list._root?.has(objectInfo.obId))
      .map(([name, list]) => ({ name, list }))

    if (_lists.length > 0) {
      //log.debug(`::::: findListsWithObId found the following lists with the obj`, _lists)
      const primaryKeyName = getPrimaryKeyName(listsName)
      //log.debug(`::::: processListItemRemovals primaryKeyName`, primaryKeyName)

      // Iterate the items in the _lists array
      for (const { name, list } of _lists) {
        //log.debug(`::::: Processing list for removal of ${objectInfo}:`, { name, list })
        const objectEntry = list._root.get(objectInfo.obId)
        if (objectEntry) {
          const expectedKey = getListKey(listsName, objectInfo)

          // log.debug(`::::: Found object in list... ${objectInfo.obId}:`, {
          //   expectedKey,
          //   name
          // })

          if (expectedKey !== name) {
            log.debug(
              `::::: ------ REMOVING OBJECT ${objectInfo.obId} from list ${listsName} with key ${name} because ${primaryKeyName} does not match`
            )
            // You need access to dispatch here, so pass it as an argument if needed

            dispatch(
              removeListEntry({
                listName: listsName,
                listKey: name,
                obId: objectInfo.obId
              })
            )
          } else {
            log.debug(`::::: Leaving object ${objectInfo.obId} from list ${listsName} with key ${name} IT MATCHES`)
          }
        }

        // You can access list._root (which is a Map) and name (the key)
        // Example: const item = list._root.get(objectInfo.obId);
        // Add your removal logic here
      }
    }
  }
}

export const handleObjectEmissionNameSpaces = createAsyncThunk(
  `${reducerName}/handleObjectEmissionNamespaces`,
  async (params, thunkAPI) => {
    // Use consolidated handler
    return handleListEmission('nameSpaceLists', params, thunkAPI)
  }
)

export const handleObjectEmissionParents = createAsyncThunk(
  `${reducerName}/handleObjectEmissionParents`,
  async (params, thunkAPI) => {
    // Use consolidated handler
    return handleListEmission('parentLists', params, thunkAPI)
  }
)

export const handleObjectEmissionParentNameSpaces = createAsyncThunk(
  `${reducerName}/handleObjectEmissionParentNameSpaces`,
  async (params, thunkAPI) => {
    // Use consolidated handler
    return handleListEmission('parentListsNameSpace', params, thunkAPI)
  }
)

export const handleObjectEmissionSilos = createAsyncThunk(
  `${reducerName}/handleObjectEmissionSilos`,
  async (params, { getState, dispatch }) => {
    try {
      //log.debug(`handleObjectEmissionSilos`, params)
      const objectInfo = params.objectInfo
      const inState = params.inState
      const listsState = getState().lists
      if (objectInfo.siloA) {
        applyChangesToList('siloALists', dispatch, listsState, objectInfo, inState)
      }
      if (objectInfo.siloB) {
        applyChangesToList('siloBLists', dispatch, listsState, objectInfo, inState)
      }
      if (objectInfo.siloC) {
        applyChangesToList('siloCLists', dispatch, listsState, objectInfo, inState)
      }
      if (objectInfo.siloD) {
        applyChangesToList('siloDLists', dispatch, listsState, objectInfo, inState)
      }
      if (objectInfo.siloE) {
        applyChangesToList('siloELists', dispatch, listsState, objectInfo, inState)
      }
      if (objectInfo.siloF) {
        applyChangesToList('siloFLists', dispatch, listsState, objectInfo, inState)
      }
      if (objectInfo.siloG) {
        applyChangesToList('siloGLists', dispatch, listsState, objectInfo, inState)
      }
    } catch (error) {
      log.error('Error in handleObjectEmissionSilos', error.message)
      return []
    }
  }
)

export const handleObjectEmissionWFNodes = createAsyncThunk(
  `${reducerName}/handleObjectEmissionWFNodes`,
  async (params, { getState, dispatch }) => {
    try {
      const objectInfo = params.objectInfo
      const inState = params.inState
      const listsState = getState().lists
      // If there are wfNodeLists in state keyed by nodeId, add/update this object in the matching list
      if (!objectInfo?.nodeId) return []
      applyChangesToList('wfNodeLists', dispatch, listsState, objectInfo, inState)
      return []
    } catch (error) {
      log.error('Error in handleObjectEmissionWFNodes', error.message)
      return []
    }
  }
)

export const handleObjectEmissionAssigned = createAsyncThunk(
  `${reducerName}/handleObjectEmissionAssigned`,
  async (params, { getState, dispatch }) => {
    try {
      const objectInfo = params.objectInfo
      const inState = params.inState
      const listsState = getState().lists
      if (objectInfo.assignedToId) {
        applyChangesToList('assignedToLists', dispatch, listsState, objectInfo, inState)
      }
      if (objectInfo.assignedById) {
        applyChangesToList('assignedFromLists', dispatch, listsState, objectInfo, inState)
      }
    } catch (error) {
      log.error('Error in handleObjectEmissionAssigned', error.message)
      return []
    }
  }
)

export const loadByNameSpaceList = createAsyncThunk(
  `${reducerName}/loadNameSpaceList`,
  async (params, { getState, dispatch }) => {
    try {
      //log.debug(`######### loadNameSpaceList createAsyncThunk`, params)
      if (!params.nameSpace) {
        throw new Error(`loadNameSpaceList requires a nameSpace`)
      }
      const nameSpace = params.nameSpace
      const name = params?.name
      const forceLoad = params?.forceLoad ?? false
      const extensionClass = params?.extension

      const state = getState().lists
      const key = `${nameSpace}_${name ?? ''}`
      const exists = state.nameSpaceLists[key]
      const isLoaded = exists?.loaded === true
      // Only fetch if not existing, not yet loaded, or forced
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceAndNameV2({
          nameSpace,
          name,
          extensionClass
        })
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)

        const forFulfillment = {
          key: key,
          data,
          primaryKey: nameSpace,
          secondaryKey: name
        }
        return forFulfillment
      } else {
        return
      }
    } catch (error) {
      log.error(`loadNameSpaceList error`, error.message)
    }
  }
)

export const loadByWorkflowNodeList = createAsyncThunk(
  `${reducerName}/loadByWorkflowNodeList`,
  async (params, { getState, dispatch }) => {
    try {
      log.debug('[wfNodeLists] loadByWorkflowNodeList called with params', params)
      const nodeId = params.nodeId
      log.debug('[wfNodeLists] computed nodeId', nodeId)
      const forceLoad = params?.forceLoad
      const extensionClass = params?.extension
      const state = getState().lists
      const key = getListKey('wfNodeLists', params)
      log.debug('[wfNodeLists] list key', key)
      const exists = state.wfNodeLists[key]
      const isLoaded = exists?.loaded === true
      log.debug('[wfNodeLists] cache status', { exists: !!exists, isLoaded, forceLoad })
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByWorkflowNodeIdV2({
          wfNodeId: nodeId,
          extensionClass
        })

        log.debug(`[wfNodeLists] gqlAPIListByWorkflowNodeIdV2 returned`, {
          objects: Array.isArray(query?.objects) ? query.objects.length : undefined,
          hasObjectsArray: Array.isArray(query?.objects)
        })
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        log.debug('[wfNodeLists] dispatch complete; returning data length', data?.length)
        return { key: key, data }
      }
    } catch (error) {
      log.error(`loadNameSpaceList error`, error.message)
    }
  }
)

export const loadByParentList = createAsyncThunk(
  `${reducerName}/loadByParentList`,
  async (params, { getState, dispatch }) => {
    try {
      const parentId = params?.parentId ?? params?.obId ?? params?.id
      const forceLoad = params?.forceLoad ?? params?.force ?? false
      const extensionClass = params?.extension
      const state = getState().lists
      const key = getListKey('parentLists', params)

      const exists = state.parentLists[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByParentAndName(parentId)
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        return { key: key, data, primaryKey: parentId, secondaryKey: '' }
      }
    } catch (error) {
      log.error(`loadByParentList error`, error.message)
    }
  }
)

export const loadByParentListAndName = createAsyncThunk(
  `${reducerName}/loadByParentListAndName`,
  async (params, { getState, dispatch }) => {
    try {
      const parentId = params?.parentId ?? params?.obId ?? params?.id
      const name = params.name
      const forceLoad = params?.forceLoad ?? params?.force ?? false
      const extensionClass = params?.extension
      const state = getState().lists
      const key = `${parentId}_${name ?? ''}`
      const exists = state.parentLists?.[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByParentAndName(parentId, name)
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        return { key: key, data, primaryKey: parentId, secondaryKey: '' }
      }
    } catch (error) {
      log.error(`loadByParentListAndName error`, error.message)
    }
  }
)

export const loadByParentListAndNameSpace = createAsyncThunk(
  `${reducerName}/loadByParentListAndNameSpace`,
  async (params, { getState, dispatch }) => {
    log.debug(`loadByParentListAndNameSpace params`, params)
    console.log('🚀 loadByParentListAndNameSpace thunk executing with params:', params)
    try {
      const parentId = params?.parentId ?? params?.obId ?? params?.id
      const nameSpace = params?.nameSpace ?? params?.ns
      const forceLoad = params?.forceLoad ?? params?.force ?? false
      const extensionClass = params?.extension
      const key = getListKey('parentListsNameSpace', params)
      console.log('📌 loadByParentListAndNameSpace - key:', key, 'parentId:', parentId, 'nameSpace:', nameSpace)
      log.debug(`loadByParentListAndNameSpace key`, key)
      const state = getState().lists
      const exists = state.parentListsNameSpace?.[key]
      const isLoaded = exists?.loaded === true
      console.log('📌 loadByParentListAndNameSpace - exists:', !!exists, 'isLoaded:', isLoaded, 'forceLoad:', forceLoad)
      if (!exists || !isLoaded || forceLoad === true) {
        console.log('🔄 Calling GraphQL query directly...')
        try {
          // Call GraphQL directly instead of through the wrapper
          const { generateClient } = await import('aws-amplify/api')
          const client = generateClient()
          
          const queryString = `query {
            listByParentNameSpaceIdxV1(nameSpace: "${nameSpace}", parentId: "${parentId}") {
              objects {
                obId
                objName
                order
                parentId
                nameSpace
                props {
                  key
                  value
                }
              }
            }
          }`
          
          console.log('📤 Executing GraphQL query...')
          const result = await client.graphql({ query: queryString })
          console.log('📥 GraphQL result:', result)
          
          const query = result.data.listByParentNameSpaceIdxV1
          console.log('🔍 query.objects:', query?.objects)
          if (query?.objects && query.objects.length > 0) {
            console.log('🔍 First object structure:', JSON.stringify(query.objects[0], null, 2))
          }
          
          log.debug(`loadByParentListAndNameSpace query`, query)
          dispatch(
            objectFuncs.addObjectsToStore({
              data: query?.objects || [],
              deferOrigin: true,
              chunkSize: 100
            })
          )

          const data = getReffedData(query?.objects || [], parentId, nameSpace, extensionClass)
          console.log('✅ getReffedData result:', data)
          log.debug(`loadByParentListAndNameSpace data`, { data, key })
          return { key: key, data: data }
        } catch (queryError) {
          console.error('❌ GraphQL query error:', queryError)
          throw queryError
        }
      } else {
        console.log('⏭️ Skipping - data already loaded')
      }
    } catch (error) {
      console.error('❌ loadByParentListAndNameSpace error:', error)
      log.error(`loadByParentListAndNameSpace error`, error.message)
    }
  }
)

export const loadBySiloAList = createAsyncThunk(
  `${reducerName}/loadBySiloAList`,
  async (params, { getState, dispatch }) => {
    try {
      log.debug(`loadBySiloAList`, params)
      const nameSpace = params.nameSpace
      const siloValue = params?.siloValue
      const forceLoad = params?.forceLoad ?? false

      const key = getListKey('siloALists', params)
      const state = getState().lists
      const exists = state.siloALists[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceSiloV2({
          nameSpace,
          siloValue,
          silo: 'A',
          extensionClass: params?.extension
        })
        log.debug(`loadBySiloList query`, query)
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        const primaryKey = key
        return {
          key: key,
          data: data,
          primaryKey: primaryKey,
          secondaryKey: 'A'
        }
      }
    } catch (error) {
      log.error(`loadBySiloAList error`, error.message)
    }
  }
)

export const loadBySiloBList = createAsyncThunk(
  `${reducerName}/loadBySiloBList`,
  async (params, { getState, dispatch }) => {
    try {
      log.debug(`loadBySiloBList`, params)
      const nameSpace = params.nameSpace
      const siloValue = params?.siloValue
      const forceLoad = params?.forceLoad ?? false

      const key = getListKey('siloBLists', params)
      const state = getState().lists
      const exists = state.siloBLists[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceSiloV2({
          nameSpace,
          siloValue,
          silo: 'B',
          extensionClass: params?.extension
        })
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        const primaryKey = key
        return {
          key: key,
          data: data,
          primaryKey: primaryKey,
          secondaryKey: 'B'
        }
      }
    } catch (error) {
      log.error(`loadBySiloBList error`, error.message)
    }
  }
)

export const loadBySiloCList = createAsyncThunk(
  `${reducerName}/loadBySiloCList`,
  async (params, { getState, dispatch }) => {
    try {
      log.debug(`loadBySiloCList`, params)
      const nameSpace = params.nameSpace
      const siloValue = params?.siloValue
      const forceLoad = params?.forceLoad ?? false

      const key = getListKey('siloCLists', params)
      const state = getState().lists
      const exists = state.siloCLists[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceSiloV2({
          nameSpace,
          siloValue,
          silo: 'C',
          extensionClass: params?.extension
        })
        log.debug(`loadBySiloCList query`, query)
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        const primaryKey = key
        return {
          key: key,
          data: data,
          primaryKey: primaryKey,
          secondaryKey: 'C'
        }
      }
    } catch (error) {
      log.error(`loadBySiloCList error`, error.message)
    }
  }
)

export const loadBySiloDList = createAsyncThunk(
  `${reducerName}/loadBySiloDList`,
  async (params, { getState, dispatch }) => {
    try {
      //   log.debug(`loadBySiloDList`, params)
      const nameSpace = params.nameSpace
      const siloValue = params?.siloValue
      const forceLoad = params?.forceLoad ?? false

      const key = getListKey('siloDLists', params)
      const state = getState().lists
      const exists = state.siloDLists[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceSiloV2({
          nameSpace,
          siloValue,
          silo: 'D',
          extensionClass: params?.extension
        })
        //log.debug(`loadBySiloList query`, query)
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        const primaryKey = key
        return {
          key: key,
          data: data,
          primaryKey: primaryKey,
          secondaryKey: 'D'
        }
      }
    } catch (error) {
      log.error(`loadBySiloDList error`, error.message)
    }
  }
)

export const loadBySiloEList = createAsyncThunk(
  `${reducerName}/loadBySiloEList`,
  async (params, { getState, dispatch }) => {
    try {
      const nameSpace = params.nameSpace
      const siloValue = params?.siloValue
      const forceLoad = params?.forceLoad ?? false

      const key = getListKey('siloELists', params)
      const state = getState().lists
      const exists = state.siloELists?.[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceSiloV2({
          nameSpace,
          siloValue,
          silo: 'E',
          extensionClass: params?.extension
        })
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        const primaryKey = key
        return { key, data, primaryKey, secondaryKey: 'E' }
      }
    } catch (error) {
      log.error(`loadBySiloEList error`, error.message)
    }
  }
)

export const loadBySiloFList = createAsyncThunk(
  `${reducerName}/loadBySiloFList`,
  async (params, { getState, dispatch }) => {
    try {
      const nameSpace = params.nameSpace
      const siloValue = params?.siloValue
      const forceLoad = params?.forceLoad ?? false

      const key = getListKey('siloFLists', params)
      const state = getState().lists
      const exists = state.siloFLists?.[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceSiloV2({
          nameSpace,
          siloValue,
          silo: 'F',
          extensionClass: params?.extension
        })
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        const primaryKey = key
        return { key, data, primaryKey, secondaryKey: 'F' }
      }
    } catch (error) {
      log.error(`loadBySiloFList error`, error.message)
    }
  }
)

export const loadBySiloGList = createAsyncThunk(
  `${reducerName}/loadBySiloGList`,
  async (params, { getState, dispatch }) => {
    try {
      const nameSpace = params.nameSpace
      const siloValue = params?.siloValue
      const forceLoad = params?.forceLoad ?? false

      const key = getListKey('siloGLists', params)
      const state = getState().lists
      const exists = state.siloGLists?.[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceSiloV2({
          nameSpace,
          siloValue,
          silo: 'G',
          extensionClass: params?.extension
        })
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        const primaryKey = key
        return { key, data, primaryKey, secondaryKey: 'G' }
      }
    } catch (error) {
      log.error(`loadBySiloGList error`, error.message)
    }
  }
)

export const loadBySiloList = createAsyncThunk(
  `${reducerName}/loadBySiloList`,
  async (params, { getState, dispatch }) => {
    //  log.debug(`loadBySiloList`, params)
    try {
      const nameSpace = params.nameSpace
      const silo = params?.silo ?? 'A'
      const forceLoad = params?.forceLoad ?? false
      const siloValue = params?.siloValue
      const extensionClass = params?.extension
      const key = `${nameSpace}_${siloValue ?? ''}${silo}`
      const state = getState().lists
      const exists = state.siloLists?.[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const query = await gqlAPI.gqlAPIListByNameSpaceSiloV2({
          nameSpace,
          siloValue,
          silo,
          extensionClass
        })
        //    log.debug(`loadBySiloList query`, query)
        dispatch(
          objectFuncs.addObjectsToStore({
            data: query.objects,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(query.objects)
        const primaryKey = key
        return {
          key: key,
          data: data,
          primaryKey: primaryKey,
          secondaryKey: silo
        }
      }
    } catch (error) {
      log.error(`loadBySiloList error`, error.message)
    }
  }
)

export const loadByAssignedToList = createAsyncThunk(
  `${reducerName}/loadByAssignedToList`,
  async (params, { getState, dispatch }) => {
    try {
      const assignedToId = params?.assignedToId ?? params?.primaryKey
      const nameSpace = params?.nameSpace ?? params?.ns
      const forceLoad = params?.forceLoad ?? false
      if (!assignedToId) throw new Error('loadByAssignedToList requires assignedToId (or primaryKey)')

      const key = getListKey('assignedToLists', { assignedToId, nameSpace })
      const state = getState().lists
      const exists = state.assignedToLists?.[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const objectsState = getState().objects?.objectData || {}
        const values = Object.values(objectsState)

        const filtered = values.filter(
          o => o && o.assignedToId === assignedToId && (nameSpace ? o.nameSpace === nameSpace : true)
        )
        dispatch(
          objectFuncs.addObjectsToStore({
            data: filtered,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(filtered)
        return { key, data, primaryKey: assignedToId, secondaryKey: nameSpace }
      }
    } catch (error) {
      log.error('loadByAssignedToList error', error.message)
    }
  }
)

export const loadByAssignedFromList = createAsyncThunk(
  `${reducerName}/loadByAssignedFromList`,
  async (params, { getState, dispatch }) => {
    try {
      const assignedById = params?.assignedById ?? params?.primaryKey
      const nameSpace = params?.nameSpace ?? params?.ns
      const forceLoad = params?.forceLoad ?? false
      if (!assignedById) throw new Error('loadByAssignedFromList requires assignedById (or primaryKey)')

      const key = getListKey('assignedFromLists', { assignedById, nameSpace })
      const state = getState().lists
      const exists = state.assignedFromLists?.[key]
      const isLoaded = exists?.loaded === true
      if (!exists || !isLoaded || forceLoad === true) {
        const objectsState = getState().objects?.objectData || {}
        const values = Object.values(objectsState)

        const filtered = values.filter(
          o => o && o.assignedById === assignedById && (nameSpace ? o.nameSpace === nameSpace : true)
        )
        dispatch(
          objectFuncs.addObjectsToStore({
            data: filtered,
            deferOrigin: true,
            chunkSize: 100
          })
        )
        const data = getReffedData(filtered)
        return { key, data, primaryKey: assignedById, secondaryKey: nameSpace }
      }
    } catch (error) {
      log.error('loadByAssignedFromList error', error.message)
    }
  }
)

// export const updateObject = createAsyncThunk(`${reducerName}/updateObject`, async (params, { getState }) => {
//   log.debug(`updateObject`, params)
//   const object = params.object

//   //namespace
//   //silo
//   //parentId
// })

//const checkListForObject = (list, object) => {}

//so a namespace list will look like:
//DO WE STORE IN THE OBJECTS AND REF...
// namespaceLists: {
//   "CENTRUS.CONTACT": {
//   "persist": false,
//   "__root" : [{},{}],
//   "count" : 0,
//   "jeremy": {objects: [], count: 0, "persist": false,}, //we need the secondary for searches with name too
//   "matt": {objects: [], count: 0, "persist": false,},
// },
//   "namespace2": [],
//   "namespace3": [],
// }

export const lists = createSlice({
  name: 'lists',
  initialState: {
    nameSpaceLists: {},
    parentLists: {},
    parentListsNameSpace: {},
    siloALists: {},
    siloBLists: {},
    siloCLists: {},
    siloDLists: {},
    siloELists: {},
    siloFLists: {},
    siloGLists: {},
    wfNodeLists: {},
    assignedToLists: {},
    assignedFromLists: {}
  },
  reducers: {
    removeListEntry: (state, action) => {
      const { listName, listKey, obId } = action.payload
      log.debug(`reducer removeListEntry`, action.payload)
      const listEntry = state[listName][listKey]
      if (listEntry && listEntry instanceof Map) {
        listEntry.delete(obId)
        // Use existing length property instead of recalculating from Map size
        const currentLength = state[listName][listKey + '_meta']?.length || 0
        state[listName][listKey + '_meta'] = {
          ...state[listName][listKey + '_meta'],
          length: Math.max(0, currentLength - 1),
          ref: Date.now()
        }
      }
    },
    addListEntry: (state, action) => {
      const { listName, listKey, obId, obInfo } = action.payload
      //log.debug(`reducer addListEntry`, action.payload)
      const listEntry = state[listName][listKey]
      if (listEntry && listEntry instanceof Map) {
        listEntry.set(obId, obInfo)
        // Use existing length property instead of recalculating from Map size
        const currentLength = state[listName][listKey + '_meta']?.length || 0
        state[listName][listKey + '_meta'] = {
          ...state[listName][listKey + '_meta'],
          length: currentLength + 1,
          ref: Date.now()
        }
      }
    },
    updateListEntry: (state, action) => {
      const { listName, listKey, obId, obInfo } = action.payload
      //log.debug(`reducer updateListEntry`, { listName, listKey })
      const listEntry = state[listName][listKey]
      if (listEntry && listEntry instanceof Map) {
        listEntry.set(obId, obInfo)
        // Update metadata without changing length for updates
        state[listName][listKey + '_meta'] = {
          ...state[listName][listKey + '_meta'],
          ref: Date.now()
        }
      }
    },
    clearNameSpaceList: (state, action) => {
      const { id, data } = action.payload
      state.nameSpaceLists[id] = data
    },
    // setParentList: (state, action) => {
    //   const { id, data } = action.payload
    //   state.parentLists[id] = data
    // },
    clearParentList: (state, action) => {
      const { id, data } = action.payload
      state.nameSpaparentListsceLists[id] = data
    },
    setListFreeTextCount: (state, action) => {
      const { listName, listKey, freetextcount, freetextapplied, freetextquery, variantId } = action.payload || {}
      try {
        const listEntry = state?.[listName]?.[listKey]
        if (!listEntry) return
        // Only update if values actually changed to prevent render loops
        if (variantId) {
          const v = listEntry.freetextVariants || (listEntry.freetextVariants = {})

          const prev = v[variantId] || {
            count: null,
            applied: false,
            query: null
          }
          if (
            prev.count === (freetextcount ?? null) &&
            prev.applied === !!freetextapplied &&
            prev.query === (freetextquery ?? null)
          ) {
            if (enableDebugLogging) {
              console.debug('[lists][setListFreeTextCount][variant no-op]', {
                listName,
                listKey,
                variantId,
                prev
              })
            }
            return
          }
          if (enableDebugLogging) {
            console.debug('[lists][setListFreeTextCount][variant update]', {
              listName,
              listKey,
              variantId,
              freetextcount,
              freetextapplied,
              freetextquery
            })
          }
          v[variantId] = {
            count: freetextcount ?? null,
            applied: !!freetextapplied,
            query: freetextquery ?? null
          }
        } else {
          const prevCount = listEntry.freetextcount ?? null
          const prevApplied = listEntry.freetextapplied ?? false
          const prevQuery = listEntry.freetextquery ?? null
          if (
            prevCount === (freetextcount ?? null) &&
            prevApplied === !!freetextapplied &&
            prevQuery === (freetextquery ?? null)
          ) {
            if (enableDebugLogging) {
              console.debug('[lists][setListFreeTextCount] no-op', {
                listName,
                listKey,
                prevCount,
                prevApplied,
                prevQuery
              })
            }
            return
          }
          if (enableDebugLogging) {
            console.debug('[lists][setListFreeTextCount] update', {
              listName,
              listKey,
              freetextcount,
              freetextapplied,
              freetextquery
            })
          }
          listEntry.freetextcount = freetextcount ?? null
          listEntry.freetextapplied = !!freetextapplied
          listEntry.freetextquery = freetextquery ?? null
        }
        // Do not bump ref for freetext-only metadata to avoid triggering downstream effects
      } catch (e) {
        // swallow
      }
    }
  },
  extraReducers: builder => {
    builder
      // Mark lists as loading on pending
      .addCase(loadByNameSpaceList.pending, (state, action) => {
        try {
          const { nameSpace, name } = action.meta.arg || {}
          if (!nameSpace) return
          const key = getListKey('nameSpaceLists', { nameSpace, name })
          state.nameSpaceLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: nameSpace,
            secondaryKey: name
          }
        } catch (e) {}
      })
      .addCase(loadByWorkflowNodeList.pending, (state, action) => {
        try {
          const { nodeId } = action.meta.arg || {}
          if (!nodeId) return
          const key = getListKey('wfNodeLists', { nodeId })
          state.wfNodeLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: nodeId,
            secondaryKey: undefined
          }
        } catch (e) {}
      })
      .addCase(loadByParentList.pending, (state, action) => {
        try {
          const { parentId } = action.meta.arg || {}
          if (!parentId) return
          const key = getListKey('parentLists', { parentId })
          state.parentLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: parentId,
            secondaryKey: undefined
          }
        } catch (e) {}
      })
      .addCase(loadByParentListAndName.pending, (state, action) => {
        try {
          const { parentId, name } = action.meta.arg || {}
          if (!parentId) return
          const key = getListKey('parentLists', { parentId, name })
          state.parentLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: parentId,
            secondaryKey: name
          }
        } catch (e) {}
      })
      .addCase(loadByParentListAndNameSpace.pending, (state, action) => {
        try {
          const { parentId, nameSpace } = action.meta.arg || {}
          if (!parentId || !nameSpace) return

          const key = getListKey('parentListsNameSpace', {
            parentId,
            nameSpace
          })
          state.parentListsNameSpace[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: parentId,
            secondaryKey: nameSpace
          }
        } catch (e) {}
      })
      .addCase(loadBySiloAList.pending, (state, action) => {
        try {
          const { nameSpace, siloValue } = action.meta.arg || {}
          if (!nameSpace) return
          const key = getListKey('siloALists', { nameSpace, siloValue })
          state.siloALists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: key,
            secondaryKey: 'A'
          }
        } catch (e) {}
      })
      .addCase(loadBySiloBList.pending, (state, action) => {
        try {
          const { nameSpace, siloValue } = action.meta.arg || {}
          if (!nameSpace) return
          const key = getListKey('siloBLists', { nameSpace, siloValue })
          state.siloBLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: key,
            secondaryKey: 'B'
          }
        } catch (e) {}
      })
      .addCase(loadBySiloCList.pending, (state, action) => {
        try {
          const { nameSpace, siloValue } = action.meta.arg || {}
          if (!nameSpace) return
          const key = getListKey('siloCLists', { nameSpace, siloValue })
          state.siloCLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: key,
            secondaryKey: 'C'
          }
        } catch (e) {}
      })
      .addCase(loadBySiloDList.pending, (state, action) => {
        try {
          const { nameSpace, siloValue } = action.meta.arg || {}
          if (!nameSpace) return
          const key = getListKey('siloDLists', { nameSpace, siloValue })
          state.siloDLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: key,
            secondaryKey: 'D'
          }
        } catch (e) {}
      })
      .addCase(loadBySiloEList.pending, (state, action) => {
        try {
          const { nameSpace, siloValue } = action.meta.arg || {}
          if (!nameSpace) return
          const key = getListKey('siloELists', { nameSpace, siloValue })
          state.siloELists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: key,
            secondaryKey: 'E'
          }
        } catch (e) {}
      })
      .addCase(loadBySiloFList.pending, (state, action) => {
        try {
          const { nameSpace, siloValue } = action.meta.arg || {}
          if (!nameSpace) return
          const key = getListKey('siloFLists', { nameSpace, siloValue })
          state.siloFLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: key,
            secondaryKey: 'F'
          }
        } catch (e) {}
      })
      .addCase(loadBySiloGList.pending, (state, action) => {
        try {
          const { nameSpace, siloValue } = action.meta.arg || {}
          if (!nameSpace) return
          const key = getListKey('siloGLists', { nameSpace, siloValue })
          state.siloGLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: key,
            secondaryKey: 'G'
          }
        } catch (e) {}
      })
      .addCase(loadByAssignedToList.pending, (state, action) => {
        try {
          const { assignedToId, nameSpace, primaryKey } = action.meta.arg || {}

          const key = getListKey('assignedToLists', {
            assignedToId: assignedToId ?? primaryKey,
            nameSpace
          })
          if (!key) return
          state.assignedToLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: assignedToId ?? primaryKey,
            secondaryKey: nameSpace
          }
        } catch (e) {}
      })
      .addCase(loadByAssignedFromList.pending, (state, action) => {
        try {
          const { assignedById, nameSpace, primaryKey } = action.meta.arg || {}

          const key = getListKey('assignedFromLists', {
            assignedById: assignedById ?? primaryKey,
            nameSpace
          })
          if (!key) return
          state.assignedFromLists[key] = {
            length: 0,
            ref: Date.now(),
            loaded: false,
            _root: new Map(),
            _count: 0,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: assignedById ?? primaryKey,
            secondaryKey: nameSpace
          }
        } catch (e) {}
      })
      .addCase(loadByNameSpaceList.fulfilled, (state, action) => {
        try {
          if (!action.payload) {
            return
          }
          const { key, data, primaryKey, secondaryKey } = action.payload

          //log.debug('loadNameSpaceList.fulfilled', action.payload)
          const listData = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: primaryKey,
            secondaryKey: secondaryKey
          }
          state.nameSpaceLists[key] = listData
        } catch (error) {
          log.error('loadNameSpaceList.fulfilled error', error.message)
        }
      })
      .addCase(loadByParentList.fulfilled, (state, action) => {
        try {
          if (!action.payload) {
            return
          }
          //log.debug('loadByParentList.fulfilled', action.payload)
          const { key, data, primaryKey, secondaryKey } = action.payload
          state.parentLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: primaryKey,
            secondaryKey: secondaryKey
          }
        } catch (error) {
          log.error('loadByParentList.fulfilled error', error.message)
        }
      })
      .addCase(loadByParentListAndNameSpace.fulfilled, (state, action) => {
        try {
          if (!action.payload) {
            return
          }
          //log.debug('loadByParentListAndNameSpace.fulfilled', action.payload)
          const { key, data, primaryKey, secondaryKey } = action.payload

          state.parentListsNameSpace[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: primaryKey,
            secondaryKey: secondaryKey
          }
        } catch (error) {
          log.error('loadByParentListAndNameSpace.fulfilled error', error.message)
        }
      })
      .addCase(loadByWorkflowNodeList.fulfilled, (state, action) => {
        try {
          if (!action.payload) {
            return
          }
          //log.debug('loadByWorkflowNodeList.fulfilled payload', action.payload)
          const { key, data, primaryKey, secondaryKey } = action.payload
          state.wfNodeLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: primaryKey,
            secondaryKey: secondaryKey
          }
        } catch (error) {
          log.error('loadByWorkflowNodeList.fulfilled error', error.message)
        }
      })
      .addCase(loadBySiloAList.fulfilled, (state, action) => {
        try {
          if (!action.payload) {
            return
          }
          //log.debug('loadBySiloAList.fulfilled', action.payload)
          log.debug('loadBySiloList.fulfilled payload', action.payload)
          const { key, data, primaryKey, secondaryKey } = action.payload
          state.siloALists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: primaryKey,
            secondaryKey: secondaryKey
          }
        } catch (error) {
          log.error('loadBySiloAList.fulfilled error', error.message)
        }
      })
      .addCase(loadBySiloBList.fulfilled, (state, action) => {
        try {
          if (!action.payload) {
            return
          }
          //  log.debug('loadBySiloBList.fulfilled', action.payload)

          const { key, data, primaryKey, secondaryKey } = action.payload
          state.siloBLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: primaryKey,
            secondaryKey: secondaryKey
          }
        } catch (error) {
          log.error('loadBySiloBList.fulfilled error', error.message)
        }
      })
      .addCase(loadBySiloCList.fulfilled, (state, action) => {
        try {
          if (!action.payload) {
            return
          }
          //   log.debug('loadBySiloCList.fulfilled', action.payload)

          const { key, data, primaryKey, secondaryKey } = action.payload
          state.siloCLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: primaryKey,
            secondaryKey: secondaryKey
          }
        } catch (error) {
          log.error('loadBySiloCList.fulfilled error', error.message)
        }
      })
      .addCase(loadBySiloDList.fulfilled, (state, action) => {
        try {
          if (!action.payload) {
            return
          }
          //    log.debug('loadBySiloDList.fulfilled', action.payload)

          const { key, data, primaryKey, secondaryKey } = action.payload
          state.siloDLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey: primaryKey,
            secondaryKey: secondaryKey
          }
        } catch (error) {
          log.error('loadBySiloDList.fulfilled error', error.message)
        }
      })
      .addCase(loadBySiloEList.fulfilled, (state, action) => {
        try {
          if (!action.payload) return
          const { key, data, primaryKey, secondaryKey } = action.payload
          state.siloELists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey,
            secondaryKey
          }
        } catch (error) {
          log.error('loadBySiloEList.fulfilled error', error.message)
        }
      })
      .addCase(loadBySiloFList.fulfilled, (state, action) => {
        try {
          if (!action.payload) return
          const { key, data, primaryKey, secondaryKey } = action.payload
          state.siloFLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey,
            secondaryKey
          }
        } catch (error) {
          log.error('loadBySiloFList.fulfilled error', error.message)
        }
      })
      .addCase(loadBySiloGList.fulfilled, (state, action) => {
        try {
          if (!action.payload) return
          const { key, data, primaryKey, secondaryKey } = action.payload
          state.siloGLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey,
            secondaryKey
          }
        } catch (error) {
          log.error('loadBySiloGList.fulfilled error', error.message)
        }
      })
      .addCase(loadByAssignedToList.fulfilled, (state, action) => {
        try {
          if (!action.payload) return
          const { key, data, primaryKey, secondaryKey } = action.payload
          state.assignedToLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey,
            secondaryKey
          }
        } catch (error) {
          log.error('loadByAssignedToList.fulfilled error', error.message)
        }
      })
      .addCase(loadByAssignedFromList.fulfilled, (state, action) => {
        try {
          if (!action.payload) return
          const { key, data, primaryKey, secondaryKey } = action.payload
          state.assignedFromLists[key] = {
            length: data.list?.size,
            ref: Date.now(),
            loaded: true,
            _root: data.list,
            _count: data.list?.size,
            _persist: false,
            freetextcount: null,
            freetextapplied: false,
            freetextquery: null,
            freetextVariants: {},
            primaryKey,
            secondaryKey
          }
        } catch (error) {
          log.error('loadByAssignedFromList.fulfilled error', error.message)
        }
      })
  }
})

export const {
  removeListEntry,
  addListEntry,
  updateListEntry,
  clearNameSpaceList,
  clearParentList,
  setListFreeTextCount
} = lists.actions

export default lists.reducer
