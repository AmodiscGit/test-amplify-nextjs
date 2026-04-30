import { executeQuery, executeQueryCount } from '../query/queryExecutor'


/**
 * Returns objects that are linked to the object of the obId passedIn
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {string} obId
 * @param {string} reason
 * @returns {*}
 */
export const gqlListLinkedObjects = async (obId, reason, lightWrap = false, limit = null, wrap = true) => {
  const response = executeQuery('listLinkChildrenV1', `obId: "${obId}", reason: "${reason}"`, lightWrap, limit, wrap)
  return response
}

