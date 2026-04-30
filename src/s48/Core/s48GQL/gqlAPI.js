// NOTE: Legacy aggregator. Prefer using specialized modules:
//   gqlCreate.js, gqlUpdate.js, gqlSecurity.js, gqlWorkflow.js, gqlQuery.js, gqlLists.js, gqlSubscriptions.js
// This file remains for backward compatibility and will be phased out once callers migrate.
import chalk from 'chalk'
import { makeEmptyObject } from '../s48Object/objects/objectFactory'
import { gqlGetById } from './query/getById'
import { gqlGetByIdCheck } from './query/getByIdCheck'
import { gqlGetMetaData } from './query/getMetaData'

//security
import { gqlSeedUserRegistration } from './mutations/seedUserRegistration'
import { gqlGetAuthenticatedUserAbilities } from './query/getAuthUserAbilities'
import { gqlSecurityCompleteRegistration } from './mutations/securityCompleteRegistration'

//Mutatons
import { gqlSaveObject } from './mutations/saveObject'
import { gqlCreateNewObject } from './mutations/createObject'
import { gqlCreateMetaData } from './mutations/createMetaData'
import { gqlCreateNewUser } from './mutations/createUser'
import { gqlDuplicateObject } from './mutations/duplicateObject'
import { gqlArchiveObject } from './mutations/archiveObject'
import { gqlSaveUserRoles } from './mutations/saveUserRoles'
import { gqlMoveObject } from './mutations/moveObject'
import { gqlAddFileToObject } from './mutations/addFileToObject'
import { gqlDeleteFileFromObject } from './mutations/deleteFile'

//Subscription
import { gqlTriggerSubscription } from './mutations/subscriptionTriggerMutation'

//Linking
import { gqlAddLinkToObject } from './mutations/addLinkToObject'
import { gqlRemoveLinkToObject } from './mutations/removeLinkFromObject'
//Workflow
import { gqlWorkflowInit } from './mutations/workflowInit'
import { gqlWorkflowInteraction } from './mutations/workflowInteraction'

//Queries
import { gqlListAncestors } from './lists/listAncestors'
import { gqlListByParentAndName } from './lists/listByParent'
import { gqlListByParentNameSpaceAndName } from './lists/listByParentNameSpaceAndName'

import { gqlListByNameSpaceAndName, gqlListByNameSpaceAndNameCount } from './lists/listByNameSpace'
import { gqlListHistory } from './lists/listHistory'
import { gqlListTree } from './lists/listTree'
import { gqlListByWorkflowId } from './lists/listByWorkflowId'
import { gqlListByWorkflowNodeId, gqlListByWorkflowNodeIdCount } from './lists/listByWorkflowNodeId'

import { gqlListLinkedObjects } from './lists/listLinkedObjects'
import { gqlListFiles } from './lists/listFiles'
import { gqlListByNameSpaceSilo, gqlListByNameSpaceSiloV2 } from './lists/listByNameSpaceSilo'

const gqlAPILog = false

const logAPI = (call, ...args) => {
  if (gqlAPILog) {
    console.log(chalk.black.bgYellowBright(`API CORE :::>> ${call}`), ...args)
  }
}

export const gqlAPIMakeEmptyObject = async (parentId, nameSpace, objName) => {
  return await makeEmptyObject(parentId, nameSpace, objName)
}

export const gqlInvalidateCachedObject = obId => {
  //objectCache.delete(obId)
}

export const gqlAPIGetById = async (obId, useCache = true, wrap = true, clearCache = false) => {
  logAPI(`gqlAPIGetById`, { obId, useCache })
  const retrievedObject = await gqlGetById(obId, useCache, wrap, clearCache)
  return retrievedObject
}

export const gqlAPIGetByIdNoWrap = async (obId, useCache = false) => {
  const retrievedObject = await gqlGetById(obId, useCache, false)
  return retrievedObject
}

export const gqlAPIGetByNameSpace = async (nameSpace, name = '', lightWrap = false, limit = null, wrap = true) => {
  logAPI(`gqlAPIGetByNameSpace`, { nameSpace })
  const nameSpaceResult = await gqlAPIListByNameSpaceAndName(nameSpace, name, lightWrap, limit, wrap)
  if (nameSpaceResult.objects.length) {
    return nameSpaceResult.objects[0]
  }
  return null
}

export const gqlAPIGetByIdCheck = async obId => {
  const result = await gqlGetByIdCheck(obId)
  logAPI(`gqlAPIGetByIdCheck`, result)
  return result
}

export const gqlAPIMoveObject = async (targetId, obId) => {
  return await gqlMoveObject(targetId, obId)
}

export const gqlAPIGetMetaData = async obId => {
  return await gqlGetMetaData(obId)
}

export const gqlAPIListByNameSpaceSilo = async (nameSpace, siloValue, silo, orderBy, lightWrap = false) => {
  logAPI(`gqlAPIListByNameSpaceSilo`, { nameSpace, siloValue, silo })
  return await gqlListByNameSpaceSilo(nameSpace, siloValue, silo, orderBy, lightWrap)
}

export const gqlAPIListByNameSpaceSiloV2 = async ({
  nameSpace,
  siloValue,
  silo,
  orderBy,
  lightWrap = false,
  extensionClass = null
}) => {
  logAPI(`gqlAPIListByNameSpaceSiloV2`, { nameSpace, siloValue, silo })

  const queryResponse = await gqlListByNameSpaceSiloV2({
    nameSpace,
    siloValue,
    silo,
    orderBy,
    lightWrap,
    extensionClass
  })
  logAPI(`gqlAPIListByNameSpaceSiloV2 queryResponse`, queryResponse)
  return queryResponse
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
  logAPI(`gqlAPIListByParentAndName`, { parentId, objName })
  return gqlListByParentAndName(parentId, objName, false)
}

export const gqlAPIListByParentNameSpaceAndName = async (nameSpace, parentId, lightWrap = false) => {
  logAPI(`gqlAPIListByParentNameSpaceAndName`, { nameSpace, parentId })
  return gqlListByParentNameSpaceAndName(nameSpace, parentId, lightWrap)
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
export const gqlAPIListByNameSpaceAndName = async (
  nameSpace,
  name = '',
  lightWrap = false,
  limit = null,
  wrap = true
) => {
  logAPI(`gqlAPIListByNameSpaceAndName`, { nameSpace, name })
  return await gqlListByNameSpaceAndName(nameSpace, name, lightWrap, limit, wrap)
}

export const gqlAPIListByNameSpaceAndNameV2 = async ({
  nameSpace,
  name = '',
  lightWrap = false,
  limit = null,
  wrap = true,
  extensionClass = null
}) => {
  logAPI(`gqlAPIListByNameSpaceAndNameV2`, { nameSpace, name })
  return await gqlListByNameSpaceAndName(nameSpace, name, lightWrap, limit, wrap, extensionClass)
}

export const gqlAPIListByNameSpaceAndNameCount = async (nameSpace, name = '') => {
  return await gqlListByNameSpaceAndNameCount(nameSpace, name)
}

export const gqlAPIAddLinkToObject = async (obIdA, obIdB, reason, keywords, description) => {
  return gqlAddLinkToObject(obIdA, obIdB, reason, keywords, description)
}

export const gqlAPIRemoveLinkToObject = async linkId => {
  return gqlRemoveLinkToObject(linkId)
}

export const gqlAPIListLinkedObjects = async (obId, reason, lightWrap = false, limit = null, wrap = true) => {
  return await gqlListLinkedObjects(obId, reason, lightWrap, limit, wrap)
}

export const gqlAPIListLinkParentObjects = async (obId, reason, lightWrap = false, limit = null, wrap = true) => {
  //return await gqlListLinkedObjects(obId, reason, lightWrap, limit, wrap)
  //Can include a reason or not - will filter or not by reason
}

export const gqlAPIListByWorkflowId = async (wfId, lightWrap = false) => {
  return await gqlListByWorkflowId(wfId, lightWrap)
}

export const gqlAPIListByWorkflowNodeId = async (wfNodeId, lightWrap = false) => {
  return await gqlListByWorkflowNodeId(wfNodeId, lightWrap)
}

export const gqlAPIListByWorkflowNodeIdV2 = async ({ wfNodeId, lightWrap, extensionClass }) => {
  return await gqlListByWorkflowNodeId(wfNodeId, lightWrap, true, extensionClass)
}

export const gqlAPIListByWorkflowNodeIdCount = async wfNodeId => {
  return await gqlListByWorkflowNodeIdCount(wfNodeId)
}

export const gqlAPIListHistory = async obId => {
  return await gqlListHistory(obId)
}

export const gqlAPIListTree = async obId => {
  return await gqlListTree(obId)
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
  return await gqlListAncestors(obId)
}

export const gqlAPISeedUserRegistration = async ({
  obId,
  seedNsChange,
  parentId,
  group,
  archiveSeed = false,
  wrap = true
}) => {
  //needs no params as uses the authentication...
  console.log(`gqlAPISeedUserRegistration`, { obId, seedNsChange, parentId, group, archiveSeed, wrap })
  if (!obId || !parentId) {
    throw new Error('gqlAPISeedUserRegistration requires obId and parentId to be set')
  }
  return await gqlSeedUserRegistration({
    obId,
    seedNsChange,
    parentId,
    group,
    archiveSeed,
    wrap
  })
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
 * Completes authenticated user registration once email is confirmed. Can only be called once per user.
 * Optionally pass a workflow ID to force a specific workflow; otherwise the template may define it.
 * Returns AbilityResponse with current abilities for the user.
 */
export const gqlAPISecurityCompleteRegistration = async params => {
  return await gqlSecurityCompleteRegistration(params)
}

export const gqlAPISaveObjectAndEmit = async (obj, emitData = {}, wrap = true, enableMerge = false) => {
  const result = await gqlSaveObject(obj, wrap, enableMerge, emitData)
  //console.log(">>>>>> gqlAPISaveObjectAndEmit in gqlAPI obj to save: ", result)
  if (result?.statusCode === 200) {
    if (result?.object) {
      return result.object
    } else {
      throw new Error('DAL gqlAPISaveObjectAndEmit no object returned from save')
      return null
    }
  } else {
    console.log(`!!!!!! response ${result?.statusCode}`, result)
  }
}

/**
 * Will create or save object depending on the object being passed in
 * If the obId is 'NEW' it will create a new object
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {import('../s48Object/objects/objectInterfaces').s48ObjectInterface} obj
 * @param {boolean} [enableMerge=false]
 * @returns {*}
 */
export const gqlAPISaveObject = async (obj, wrap = true, enableMerge = false) => {
  //console.log("saveObject in gqlAPI obj to save: ", obj)
  const result = await gqlSaveObject(obj, wrap, enableMerge)

  logAPI(`gqlAPISaveObject in gqlAPI obj to save: `, { result })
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

//TODO:
export const gqlAPIQuickEditPropertyAndEmit = async (
  obId,
  key,
  value,
  emitData = null,
  wrap = true,
  enableMerge = false
) => {}

export const gqlAPIQuickEditProperty = async (obId, key, value, wrap = true, enableMerge = false) => {
  try {
    const result = await gqlAPIGetById(obId, false)
    if (result.object) {
      const obj = result.object.clone()
      obj[key] = value
      const savedResult = await gqlAPISaveObject(obj, wrap, enableMerge) //this will trigger an emission and a gqlTrigger
      return savedResult.object
    } else {
      console.warn(`The object does not exist or you do not have permission to access it`)
    }
  } catch (error) {
    loge(action.type, `Error quickPropertyEdit`, error.message)
  }
}

export const gqlAPICreateObject = async (obj, emitData = null) => {
  //console.log("saveObject in gqlAPI obj to save: ", obj)
  const result = await gqlCreateNewObject(obj)
  if (result?.object) {
    return result.object
  } //TODO: convert to returning full response - and deal with the structure in the reducers... can add alert to global reducer
}

export const gqlAPICreateMetaData = async (obj, emitData = null) => {
  //console.log("saveObject in gqlAPI obj to save: ", obj)
  const result = await gqlCreateMetaData(obj)
  if (result?.object) {
    return result.object
  } //TODO: convert to returning full response - and deal with the structure in the reducers... can add alert to global reducer
}

export const gqlAPICreateNewUser = async (obj, stateName) => {
  const result = await gqlCreateNewUser(obj, stateName)
  if (result?.object) {
    return result.object
  }
}

export const gqlAPIDuplicateObject = async (obId, emitData = null) => {
  const result = await gqlDuplicateObject(obId)
  if (result.object) {
    return result.object
  }
}

export const gqlAPIArchiveObject = async (object, emitData = null) => {
  const result = await gqlArchiveObject(object.obId, object.vid, emitData)
  if (result) {
    return result
  }
}

export const gqlAPISaveUserRoles = async (userId, roleIds, emitData = null, wrap = true) => {
  const result = await gqlSaveUserRoles(userId, roleIds, emitData, wrap)
  if (result) {
    return result
  }
}

//NOTE USE s48Wf.wfInitObject for help calling this...
export const gqlAPIWorkflowInit = async (wfObId, propsAsString, emitData = null) => {
  return gqlWorkflowInit(wfObId, propsAsString, emitData)
}

export const gqlAPIWorkflowInteraction = async (actionId, obId, obVid, emitData = null, wrap = true) => {
  console.log(`gqlAPI gqlAPIWorkflowInteraction. emitData`, emitData)
  return gqlWorkflowInteraction(actionId, obId, obVid, emitData, wrap)
}

export const gqlAPIAddFileToObject = async (fileInfo, emitData = null) => {
  return gqlAddFileToObject(fileInfo, emitData)
}

export const gqlAPIDeleteFileFromObject = async (fileKey, emitData = null) => {
  return gqlDeleteFileFromObject(fileKey, emitData)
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
