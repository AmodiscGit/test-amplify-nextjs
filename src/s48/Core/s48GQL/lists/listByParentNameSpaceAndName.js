import { executeQuery } from '../query/queryExecutor'

/**
 * Returns objects using listByParentNameSpaceIdxV1 index where the
 * partition is OBID#NAMESPACE
 * @date 5/12/2023 - 9:36:47 AM
 * @async
 * @param {string} parentId
 * @param {string} nameSpace
 * @returns {*}
 */
export const gqlListByParentNameSpaceAndName = async (nameSpace, parentId, lightWrap = false, wrap = true) => {
  const response = executeQuery(
    'listByParentNameSpaceIdxV1',
    `nameSpace: "${nameSpace}", parentId: "${parentId}"`,
    lightWrap, null, wrap)
  return response
}
