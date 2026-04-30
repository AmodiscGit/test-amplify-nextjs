//REACT NATIVE API
import { newLightObject } from '../s48SuperLightObject/s48LightObject'
import { gqlGetById } from './query/getById'
import { gqlGetByIdCheck } from './query/getByIdCheck'
import { gqlGetMetaData } from './query/getMetaData'
import { gqlGetAuthenticatedUserAbilities } from './query/getAuthUserAbilities'

import { gqlSaveObject } from './mutations/saveObject'
import { gqlCreateNewObject } from './mutations/createObject'
import { gqlCreateNewUser } from './mutations/createUser'
import { gqlDuplicateObject } from './mutations/duplicateObject'
import { gqlArchiveObject } from './mutations/archiveObject'
import { gqlSaveUserRoles } from './mutations/saveUserRoles'
import { gqlMoveObject } from './mutations/moveObject'
import { gqlWorkflowInit } from './mutations/workflowInit'
import { gqlWorkflowInteraction } from './mutations/workflowInteraction'
import { gqlAddFileToObject } from './mutations/addFileToObject'
import { gqlDeleteFileFromObject } from './mutations/deleteFile'
import { gqlTriggerSubscription } from './mutations/subscriptionTriggerMutation'

import { gqlListAncestors } from './lists/listAncestors'
import { gqlListByParentAndName } from './lists/listByParent'
import { gqlListByNameSpaceAndName } from './lists/listByNameSpace'
import { gqlListHistory } from './lists/listHistory'
import { gqlListTree } from './lists/listTree'
import { gqlListByWorkflowId } from './lists/listByWorkflowId'
import { gqlListByWorkflowNodeId } from './lists/listByWorkflowNodeId'
import { gqlListByParentNameSpaceAndName } from './lists/listByParentNameSpaceAndName'
import { gqlListFiles } from './lists/listFiles'
import { gqlListByNameSpaceSilo } from './lists/listByNameSpaceSilo'

export const gqlAPIMakeEmptyObject = (nameSpace, parentId, objName) => {
  if (!nameSpace) {
    throw new Error(`You must supply a nameSpace to gqlAPIMakeEmptyObject`)
  }
  const newObj = newLightObject()
  newObj.objName = objName ?? 'New object'
  newObj.parentId = parentId ?? 'NONE'
  newObj.nameSpace = nameSpace ?? 'NONE'
}

export const gqlAPIGetById = async (obId, useCache = true) => {
  if (!obId) {
    throw new Error(`You must supply an obId to gqlAPIGetById`)
  }
  const retrievedObject = await gqlGetById(obId, useCache, false)
  return retrievedObject
}

export const gqlAPIGetByNameSpace = async (nameSpace, name = '', lightWrap = false, limit = null) => {
  if (!nameSpace) {
    throw new Error(`You must supply a nameSpace to gqlAPIGetByNameSpace`)
  }

  const nameSpaceResult = await gqlAPIListByNameSpaceAndName(nameSpace, name, lightWrap, limit, false)
  if (nameSpaceResult.objects.length) {
    return nameSpaceResult.objects[0]
  }
  return null
}

export const gqlAPIGetByIdCheck = async obId => {
  if (!obId) {
    throw new Error(`You must supply an obId to gqlAPIGetByIdCheck`)
  }
  const result = await gqlGetByIdCheck(obId, false)
  console.log('gqlAPIGetByIdCheck', result)
  return result
}

export const gqlAPIMoveObject = async (targetId, obId) => {
  if (!obId) {
    throw new Error(`You must supply an obId to gqlAPIMoveObject`)
  }
  if (!targetId) {
    throw new Error(`You must supply a targetId to gqlAPIMoveObject`)
  }
  if (targetId === obId) {
    throw new Error(`targetId must be different to obId gqlAPIMoveObject`)
  }
  return await gqlMoveObject(targetId, obId, false)
}

export const gqlAPIGetMetaData = async obId => {
  if (!obId) {
    throw new Error(`You must supply an obId to gqlAPIGetMetaData`)
  }
  return await gqlGetMetaData(obId, false)
}

export const gqlAPIListByNameSpaceSilo = async (nameSpace, siloValue, silo, orderBy) => {
  if (!nameSpace) {
    throw new Error(`You must supply nameSpace to gqlAPIListByNameSpaceSilo`)
  }
  if (!siloValue) {
    throw new Error(`You must supply siloValue to gqlAPIListByNameSpaceSilo`)
  }
  if (!silo) {
    throw new Error(`You must supply a silo to gqlAPIListByNameSpaceSilo`)
  }
  if (silo !== 'A' || silo !== 'B' || silo !== 'C' || silo !== 'D') {
    throw new Error(`silo must be A, B, C or D in gqlAPIListByNameSpaceSilo`)
  }

  return await gqlListByNameSpaceSilo(nameSpace, siloValue, silo, orderBy, null, false)
}

/**
 * Returns response with objects that have the parentId passed in. Ordered by name. Can also search by name if supplied (case sensitive begins with)
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {string} parentId
 * @param {string} [objName=''] //optional
 * @returns {*}
 */
export const gqlAPIListByParentAndName = async (parentId, objName = '') => {
  if (!parentId) {
    throw new Error(`You must supply parentId to gqlAPIListByParentAndName`)
  }
  return gqlListByParentAndName(parentId, objName, false, false)
}

export const gqlAPIListByParentNameSpaceAndName = async (nameSpace, parentId, lightWrap = false) => {
  if (!parentId) {
    throw new Error(`You must supply parentId to gqlAPIListByParentNameSpaceAndName`)
  }
  if (!nameSpace) {
    throw new Error(`You must supply nameSpace to gqlAPIListByParentNameSpaceAndName`)
  }
  return gqlListByParentNameSpaceAndName(nameSpace, parentId, lightWrap, false)
}

/**
 * Returns objects by name space ordered by name
 * Name is an optional search param
 * In the format:
 * {
 *   response : {},
 *   objects : [] //the objects are wrapped
 * }
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {string} nameSpace
 * @param {string} name
 * @returns {*}
 */
export const gqlAPIListByNameSpaceAndName = async (nameSpace, name = '', limit = null, extensionClass = null) => {
  if (!nameSpace) {
    throw new Error(`You must supply nameSpace to gqlAPIListByNameSpaceAndName`)
  }
  return await gqlListByNameSpaceAndName(nameSpace, name, false, limit, false, extensionClass)
}

export const gqlAPIListByWorkflowId = async wfId => {
  if (!wfId) {
    throw new Error(`You must supply wfId to gqlAPIListByWorkflowId`)
  }
  return await gqlListByWorkflowId(wfId, false, false)
}

export const gqlAPIListByWorkflowNodeId = async wfNodeId => {
  return await gqlListByWorkflowNodeId(wfNodeId, false, false)
}

export const gqlAPIListHistory = async obId => {
  return await gqlListHistory(obId, false)
}

export const gqlAPIListTree = async obId => {
  return await gqlListTree(obId, false)
}

export const gqlAPIListFiles = async (obId, fileGroup) => {
  return await gqlListFiles(obId, fileGroup)
}

/**
 * Description placeholder
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {string} obId
 * @returns {*}
 */
export const gqlAPIListAncestors = async obId => {
  if (!obId) {
    throw new Error(`You must supply obId to gqlAPIListAncestors`)
  }
  return await gqlListAncestors(obId, false)
}

/**
 * Description placeholder
 * @date 5/12/2023 - 9:36:47 AM
 * Returns the abilities of the authenticated user only!
 * @async
 * @returns {*}
 */
export const gqlAPIGetAbilities = async ({ bypassCache, resetCache } = {}) => {
  return await gqlGetAuthenticatedUserAbilities({ bypassCache, resetCache })
}

/**
 * Will create or save object depending on the object being passed in
 * If the obId is 'NEW' it will create a new object
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {boolean} [enableMerge=false]
 * @param {boolean} [enableMerge=false]
 * @returns {*}
 */
export const gqlAPISaveObject = async (obj, enableMerge = false) => {
  //console.log("saveObject in gqlAPI obj to save: ", obj)
  const result = await gqlSaveObject(obj, false, enableMerge)
  //console.log(">>>>>> gqlAPISaveObject in gqlAPI obj to save: ", result)
  if (result?.statusCode === 200) {
    if (result?.object) {
      return result.object
    } else {
      throw new Error('DAL gqlAPISaveObject no object returned from save')
      return null
    }
  } else {
    console.log(`!!!!!! response ${result?.statusCode}`, result)
  }
  //TODO: convert to returning full response - and deal with the structure in the reducers... can add alert to global reducer
}

export const gqlAPICreateObject = async obj => {
  //console.log("saveObject in gqlAPI obj to save: ", obj)
  const result = await gqlCreateNewObject(obj, false)
  if (result?.object) {
    return result.object
  } //TODO: convert to returning full response - and deal with the structure in the reducers... can add alert to global reducer
}

export const gqlAPICreateNewUser = async (obj, stateName) => {
  const result = await gqlCreateNewUser(obj, false)
  if (result?.object) {
    return result.object
  }
}

export const gqlAPIDuplicateObject = async obId => {
  const result = await gqlDuplicateObject(obId, false)
  if (result.object) {
    return result.object
  }
}

export const gqlAPIArchiveObject = async obId => {
  const result = await gqlArchiveObject(obId)
  if (result) {
    return result
  }
}

export const gqlAPISaveUserRoles = async (userId, roleIds) => {
  const result = await gqlSaveUserRoles(userId, roleIds, false)
  if (result) {
    return result
  }
}

//NOTE USE s48Wf.wfInitObject for help calling this...
export const gqlAPIWorkflowInit = async (wfObId, propsAsString) => {
  return gqlWorkflowInit(wfObId, propsAsString, false)
}

export const gqlAPIWorkflowInteraction = async (actionId, obId, obVid, action = null) => {
  return gqlWorkflowInteraction(actionId, obId, obVid, false)
}

export const gqlAPIAddFileToObject = async fileInfo => {
  return gqlAddFileToObject(fileInfo)
}

export const gqlAPIDeleteFileFromObject = async fileKey => {
  return gqlDeleteFileFromObject(fileKey)
}

/**
 * Triggers a GraphQL subscription based on provided object and optional parameters.
 *
 * @function
 * @async
 * @param {Object} params.object - The object containing mandatory subscription parameters.
 * @param {string} params.object.nameSpace - The namespace for the subscription. Mandatory and cannot be empty.
 * @param {string} params.object.obId - The object ID for the subscription. Mandatory and cannot be empty.
 * @param {string} params.object.parentId - The parent ID for the subscription. Mandatory and cannot be empty.
 * @param {string} params.object.vid - The vid for the subscription. Mandatory and cannot be empty.
 * @param {string|null} params.object.nodeId - The node ID for the subscription. Mandatory but can be null.
 * @param {string|null} params.object.wfId - The wfId for the subscription. Mandatory but can be null.
 * @param {string} [params.subType=''] - The subtype for the subscription. Optional.
 * @param {string} [params.message=''] - The message for the subscription. Optional.
 * @throws Will throw an error if a mandatory parameter is missing or invalid.
 * @returns {Promise<void>} A promise that resolves when the subscription is triggered.
 */
export const gqlAPITriggerSubscription = async params => {
  return gqlTriggerSubscription(params)
}
