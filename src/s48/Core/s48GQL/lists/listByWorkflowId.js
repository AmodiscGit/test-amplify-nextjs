import { executeQuery } from '../query/queryExecutor'

/**
 * Returns objects by workflowId
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {string} wfId
 * @returns {*}
 */
export const gqlListByWorkflowId = async (wfId, lightWrap = false, wrap = true) => {
  const response = await executeQuery('listByWorkflowIdV1', `obId: "${wfId}"`, lightWrap, null, wrap)
  return response
}
