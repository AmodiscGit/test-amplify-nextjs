import { loge, logd } from './helperFuncs/logFuncs'
import { cloneDeep } from 'lodash'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import * as globalFuncs from 'src/s48/Store/slices/global'
import * as objectFuncs from 'src/s48/Store/slices/objects'
import * as moduleFuncs from 'src/s48/Store/slices/modules'

import { buildConfigFromModule } from 'src/s48/Admin/s48Configs/configBuilder'

// Ensure only the latest loadModule applies changes to state
let lastLoadRequestId = null

export const modulesMid = store => next => async action => {
  switch (action.type) {
    case 'modules/loadModule/pending':
      lastLoadRequestId = action.meta.requestId
      await handleLoadModule(store, action, lastLoadRequestId)
      break
    case 'modules/updateModule/pending':
      //we load the module based on the query...
      await handleUpdateModule(store, action)
      break
    case 'modules/selectSubNav/pending':
      //we load the module based on the query...
      await handleSelectSubNav(store, action)
      break
    case 'modules/updateSubNavLists/pending':
      //we load the module based on the query...
      await handleUpdateSubNavLists(store, action)
      break
  }

  return next(action)
}

const handleLoadModule = async (store, action, requestId) => {
  try {
    const { dispatch } = store
    const { modules } = store.getState()
    const appName = action.meta.arg?.appName
    if (!appName) {
      throw new Error('handlLoadModule appName cannot be null')
    }
    const configIn = action.meta.arg?.config
    if (configIn) {
      logd(action.type, 'CONFIG HAS BEEN PASSED IN', configIn)
    }

    const applyIfLatest = () => requestId === lastLoadRequestId

    if (!modules[appName]) {
      let conf = null
      if (configIn) {
        conf = configIn
        if (!conf.moduleId) {
          conf['moduleId'] = `modId-${appName}`
        }
      }

      if (!conf) {
        const moduleListQuery = await gqlAPI.gqlAPIListByNameSpaceAndName('S48.SYS.MODULE', appName.toLowerCase())
        const moduleObject = moduleListQuery.objects[0]
        if (moduleObject) {
          conf = buildConfigFromModule(moduleObject)
        }
      }

      if (conf && applyIfLatest()) {
        dispatch(globalFuncs.setTitle(conf?.title ?? 'No title set in config'))
        dispatch(globalFuncs.setIcon(conf?.icon ?? ''))

        let firstSubNav = null
        try {
          firstSubNav = conf?.subNav[0]
          if (firstSubNav) {
            conf['activeSubNavId'] = firstSubNav.tid
          }
        } catch (error) {}
        dispatch(moduleFuncs.setModuleConfigState({ appName, config: conf }))

        if (firstSubNav) {
          dispatch(moduleFuncs.selectSubNav({ moduleId: appName, data: firstSubNav }))
        }

        dispatch(moduleFuncs.setSelectedModuleNameState({ appName }))
      }
    } else {
      if (applyIfLatest()) {
        // If a new config has been provided (e.g., /sy hard-coded), refresh the stored module config
        if (configIn) {
          let conf = configIn
          if (!conf.moduleId) {
            conf = { ...conf, moduleId: `modId-${appName}` }
          }
          dispatch(moduleFuncs.setModuleConfigState({ appName, config: conf }))
          let firstSubNav = null
          try {
            firstSubNav = conf?.subNav?.[0]
            if (firstSubNav) {
              dispatch(moduleFuncs.selectSubNav({ moduleId: appName, data: firstSubNav }))
            }
          } catch {}
          dispatch(globalFuncs.setTitle(conf?.title ?? 'No title set in config'))
          dispatch(globalFuncs.setIcon(conf?.icon ?? ''))
          dispatch(moduleFuncs.setSelectedModuleNameState({ appName }))
        } else {
          // No new config provided, just select existing and update title/icon
          dispatch(moduleFuncs.setSelectedModuleNameState({ appName }))
          dispatch(globalFuncs.setTitle(modules[appName]?.title ?? 'No title set in config'))
          dispatch(globalFuncs.setIcon(modules[appName]?.icon ?? ''))
        }
      }
    }
  } catch (error) {
    console.error('Error in handleLoadModule', error)
    loge(action.type, 'Error trying to load module', error.message)
  }
}

const handleUpdateModule = async (store, action) => {
  try {
    const moduleObjectIn = action.meta.arg?.data ?? action.meta.arg?.module ?? action.meta.arg?.object
    const conf = buildConfigFromModule(moduleObjectIn)
    // Determine which module key to update: prefer the currently selected module to avoid key/case mismatches
    const { modules } = store.getState()
    const appName = modules?.selectedModule || moduleObjectIn?.modulename
    const { dispatch } = store
    //logd(action.type, `modules state`, modules)
    //logd(action.type, `modules state existing module`, modules[appName])
    const existingModule = appName ? modules[appName] : undefined
    let updatedModule = {}
    if (existingModule) {
      //logd(action.type, 'Updating module', appName, existingModule)
      updatedModule = cloneDeep(existingModule)
    }
    updatedModule['actionDefinitions'] = conf?.actionDefinitions
    updatedModule['columnDefinitions'] = conf?.columnDefinitions
    updatedModule['contentAreaType'] = conf?.contentAreaType ?? 'table'
    updatedModule['defaultTableColumns'] = conf?.defaultTableColumns ?? 'standard'
    updatedModule['icon'] = conf.icon
    updatedModule['moduleId'] = conf.moduleId
    // Preserve existing activeSubNavId if still valid after update
    const prevActiveId = existingModule?.activeSubNavId
    // Deep-clone subNav to ensure new item references so memoized views re-render on rename or edits
    updatedModule['subNav'] = cloneDeep(conf.subNav || [])
    updatedModule['title'] = conf.title
    // Determine next activeSubNavId
    if (Array.isArray(conf?.subNav) && conf.subNav.length > 0) {
      const stillExists = prevActiveId && conf.subNav.some(sn => sn?.tid === prevActiveId)
      updatedModule['activeSubNavId'] = stillExists ? prevActiveId : conf.subNav[0]?.tid
    } else {
      // No subNav available
      updatedModule['activeSubNavId'] = undefined
    }
    // Apply module config
    if (appName) {
      dispatch(moduleFuncs.setModuleConfigState({ appName, config: updatedModule }))
    }
    // If we changed the active subnav id (e.g., previous no longer valid), dispatch selectSubNav once
    if (appName && updatedModule?.activeSubNavId && updatedModule?.activeSubNavId !== prevActiveId) {
      try {
        const newActive = conf.subNav.find(sn => sn.tid === updatedModule.activeSubNavId)
        if (newActive) dispatch(moduleFuncs.selectSubNav({ moduleId: appName, data: newActive }))
      } catch {}
    }
    dispatch(globalFuncs.setTitle(conf?.title ?? 'No title set in config'))
    dispatch(globalFuncs.setIcon(conf?.icon ?? ''))
  } catch (error) {
    loge(action.type, 'Error trying to update module', error.message)
  }
}

const handleSelectSubNav = async (store, action) => {
  const { dispatch } = store
  const { modules } = store.getState()
  //logd(action.type, 'handleSelectSubNav modulesState:', modules)
  const subNav = action.meta.arg?.data ?? action.meta.arg?.subNav
  const moduleId = action.meta.arg?.mid ?? action.meta.arg?.moduleId ?? modules.selectedModule
  //logd(action.type, 'sub nav selected:', subNav)
  //look at the filter params and load the list..
  try {
    let queryResult = null
    if (subNav?.type) {
      switch (subNav?.type) {
        case 'nameSpace': {
          queryResult = await gqlAPI.gqlAPIListByNameSpaceAndName(subNav.typeFilter)
          break
        }
        case 'wfId': {
          queryResult = await gqlAPI.gqlAPIListByWorkflowId(subNav.typeFilter)
          break
        }
        case 'node': {
          queryResult = await gqlAPI.gqlAPIListByWorkflowNodeId(subNav.typeFilter)
          break
        }
        case 'parentId': {
          //logd(action.type, 'Parent Id search', subNav)
          if (subNav.typeFilter) {
            //defensive
            queryResult = await gqlAPI.gqlAPIListByParentAndName(subNav.typeFilter)
          }
          break
        }
        case 'silo': {
          //console.log(`DSB Dispatching TODO. Silo... `, subNav.typeFilter)

          break
        }
        case 'assignedTo': {
          //console.log(`DSB Dispatching TODO. assignedTo... `, subNav.typeFilter)

          break
        }
        case 'custom': {
          //DO NOTHING...
          break
        }
      }
      // const listEntry = {
      //   tid: subNav.tid,
      //   mid: moduleId,
      //   name: subNav.name,
      //   showCount: subNav.showCount,
      //   type: subNav.type,
      //   typeFilter: subNav.typeFilter,
      //   contentArea: subNav.contentArea,
      //   contentAreaControl: subNav.contentAreaControl,
      //   tableColumns: subNav.columns,
      //   actions: subNav.actions ?? [],
      //   count: queryResult?.count ?? 0,
      //   list: queryResult?.objects ?? []
      // }

      //dispatch(moduleFuncs.setSubNavListState({ data: { tid: subNav.tid, list: [] } }))
    }

    dispatch(moduleFuncs.setSelectedSubNavIdState({ data: subNav, moduleId: moduleId }))
  } catch (error) {
    loge(action.type, 'Error', error.message)
  }
}

const handleUpdateSubNavLists = async (store, action) => {
  // const { dispatch } = store
  // const { modules } = store.getState()
  // //logd(action.type, 'handleUpdateLists modulesState:', modules)
  // const object = action.meta.arg?.data ?? action.meta.arg?.object
  // try {
  //   //get the current sub nav and update it first...
  //   const currentListId = modules[modules.selectedModule]?.activeSubNavId
  //   if (currentListId) {
  //     //logd(action.type, 'Active sub nav ID', currentListId)
  //     const currentList = modules.subNavLists[currentListId]
  //     //logd(action.type, 'Active sub nav list', currentList)
  //     if (currentList) {
  //       const index = currentList.findIndex(item => item.obId === object.obId)
  //       if (index !== -1) {
  //         const updatedArray = [...currentList.slice(0, index), object, ...currentList.slice(index + 1)]
  //         //logd(action.type, 'Updated array', updatedArray)
  //         dispatch(moduleFuncs.setSubNavListState({ data: { tid: currentListId, list: updatedArray } }))
  //       } else {
  //         logd(action.type, '!!!!! OBJECT NOT FOUND IN ARRAY', action)
  //       }
  //     } else {
  //       logd(action.type, '!!!!! NO LIST FOR ACTIVE SUB NAV', action)
  //     }
  //   } else {
  //     logd(action.type, '!!!!! NO ACTIVE SUB NAV ID', action)
  //   }
  // } catch (error) {
  //   loge(action.type, 'Error trying to update the nav list', error.message)
  // }
}
