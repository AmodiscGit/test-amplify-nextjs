import { executeQuery, executeQueryCount } from '../query/queryExecutor'

/**
 * Returns objects by workflowNodeId
 * @date 03/03/2024
 *
 * @async
 * @param {string} nodeId
 * @param {boolean} lightWrap
 * @returns {*}
 */
export const gqlListByWorkflowNodeId = async (nodeId, lightWrap = false, wrap = true, extensionClass) => {
  //the executeQuery does all the object wrapping
  const response = executeQuery('listByWorkflowNodeIdV1', `obId: "${nodeId}"`, lightWrap, null, wrap, extensionClass)
  //console.log('gqlListByWorkflowNodeId response', response)
  return response
}

export const gqlListByWorkflowNodeIdCount = async (
  nodeId,
  objName = '',
  lightWrap = false,
  limit = null,
  wrap = true
) => {
  const response = executeQueryCount('listByWorkflowNodeIdV1', `obId: "${nodeId}"`)
  //console.log('gqlListByWorkflowNodeId response', response)
  return response
}
