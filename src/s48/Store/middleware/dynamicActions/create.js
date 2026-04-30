import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import * as objectStoreFuncs from 'src/s48/Store/slices/objects'
import { logw, loge, logd } from '../helperFuncs/logFuncs'

export const executeCreate = async (objectTemplateIn, dynamicAction, dispatch, asChild = false) => {
  try {
    let workingObject = null
    const objectTemplate = objectTemplateIn ?? dynamicAction?.object
    logd('execute create ', 'objectTemplate', objectTemplate)
    //logd('execute create ', 'stateName', stateName)
    if (objectTemplate) {
      if (!objectTemplate.parentId) {
        let derivedParentId = null
        if (dynamicAction?.parentNamespace) {
          //logd(action.type, 'looking for parent by nameSpace', dynamicAction.parentNamespace)
          const parent = await getParentByNameSpace(dynamicAction.parentNamespace)
          derivedParentId = parent.obId
          if (derivedParentId) {
            objectTemplate['parentId'] = derivedParentId
          }
        }
      }

      //logd('execute create ', 'objectTemplate', objectTemplate)
      workingObject = objectTemplate

      let newParams = { data: workingObject, asChild: asChild, insertBefore: dynamicAction?.insertBefore }
      logd('executeCreate', `Params to pass to addObject`, newParams)
      await dispatch(objectStoreFuncs.createObject(newParams))
    } else {
      //TODO: Look up metadata for NAMESPACE if no object is defined
      logw(
        `appGlobal/handleDynamicAction executeCreate`,
        'Could not call handleDynamicAction, action.object is null. You need to define a base object in the metadata action'
      )
    }
  } catch (error) {
    console.error(`Error trying to execute dynamic action create.`, error.message)
  }
}

export const executeCreateChild = async (objectTemplateIn, dynamicAction, dispatch, asChild = false) => {
  try {
    let workingObject = null
    const objectTemplate = objectTemplateIn ?? dynamicAction?.object
    //logd('execute create ', 'objectTemplate', objectTemplate)
    //logd('execute create ', 'stateName', stateName)
    if (objectTemplate && asChild !== false) {
      if (!objectTemplate.parentId) {
        let derivedParentId = null
        if (dynamicAction?.parentNamespace) {
          //logd(action.type, 'looking for parent by nameSpace', dynamicAction.parentNamespace)
          const parent = await getParentByNameSpace(dynamicAction.parentNamespace)
          derivedParentId = parent.obId
        }
      }

      //logd('execute create ', 'objectTemplate', objectTemplate)
      workingObject = objectTemplate

      let newParams = { action: dynamicAction.action, object: workingObject, asChild: asChild }
      //logd('executeCreate', `Params to pass to addObject`, newParams)
    } else {
      //TODO: Look up metadata for NAMESPACE if no object is defined
      logw(
        `appGlobal/handleDynamicAction executeCreate`,
        'Could not call handleDynamicAction, action.object is null. You need to define a base object in the metadata action'
      )
    }
  } catch (error) {
    console.error(`Error trying to execute dynamic action create.`, error.message)
  }
}

const getParentByNameSpace = async nameSpace => {
  const query = await gqlAPI.gqlAPIListByNameSpaceAndName(nameSpace, null, false, 1, false)
  logd(`appGlobal/handleDynamicAction`, `getParent ${nameSpace} query result`, query)
  if (query.count > 0) {
    return query.objects[0]
  } else {
    return null
  }
}
