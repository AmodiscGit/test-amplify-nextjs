// List-related GraphQL aggregators with simple names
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

export const listByParentAndName = async (parentId, objName = '') => {
  return await gqlListByParentAndName(parentId, objName, false)
}

export const listByParentNameSpaceAndName = async (nameSpace, parentId, lightWrap = false) => {
  return await gqlListByParentNameSpaceAndName(nameSpace, parentId, lightWrap)
}

export const listByNameSpaceAndName = async (nameSpace, name = '', lightWrap = false, limit = null, wrap = true) => {
  return await gqlListByNameSpaceAndName(nameSpace, name, lightWrap, limit, wrap)
}

export const listByNameSpaceAndNameV2 = async ({
  nameSpace,
  name = '',
  lightWrap = false,
  limit = null,
  wrap = true,
  extensionClass = null
}) => {
  return await gqlListByNameSpaceAndName(nameSpace, name, lightWrap, limit, wrap, extensionClass)
}

export const listByNameSpaceAndNameCount = async (nameSpace, name = '') => {
  return await gqlListByNameSpaceAndNameCount(nameSpace, name)
}

export const listByNameSpaceSilo = async (nameSpace, siloValue, silo, orderBy, lightWrap = false) => {
  return await gqlListByNameSpaceSilo(nameSpace, siloValue, silo, orderBy, lightWrap)
}

export const listByNameSpaceSiloV2 = async ({
  nameSpace,
  siloValue,
  silo,
  orderBy,
  lightWrap = false,
  extensionClass = null
}) => {
  return await gqlListByNameSpaceSiloV2({ nameSpace, siloValue, silo, orderBy, lightWrap, extensionClass })
}

export const listAncestors = async obId => {
  return await gqlListAncestors(obId)
}

export const listLinkedObjects = async (obId, reason, lightWrap = false, limit = null, wrap = true) => {
  return await gqlListLinkedObjects(obId, reason, lightWrap, limit, wrap)
}

export const listByWorkflowId = async (wfId, lightWrap = false) => {
  return await gqlListByWorkflowId(wfId, lightWrap)
}

export const listByWorkflowNodeId = async (wfNodeId, lightWrap = false) => {
  return await gqlListByWorkflowNodeId(wfNodeId, lightWrap)
}

export const listByWorkflowNodeIdV2 = async ({ wfNodeId, lightWrap, extensionClass }) => {
  return await gqlListByWorkflowNodeId(wfNodeId, lightWrap, true, extensionClass)
}

export const listByWorkflowNodeIdCount = async wfNodeId => {
  return await gqlListByWorkflowNodeIdCount(wfNodeId)
}

export const listHistory = async obId => {
  return await gqlListHistory(obId)
}

export const listTree = async obId => {
  return await gqlListTree(obId)
}

export const listFiles = async (obId, fileGroup) => {
  return await gqlListFiles(obId, fileGroup)
}
