import { executeQuery, executeQueryCount } from '../query/queryExecutor'

/**
 * Returns objects by name space ordered by name
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {string} nameSpace
 * @param {string} name
 * @returns {*}
 */
export const gqlListByNameSpaceAndName = async (
  nameSpace,
  objName = '',
  lightWrap = false,
  limit = null,
  wrap = true,
  extensionClass = null
) => {
  //console.debug(`>>>>> gqlListByNameSpaceAndName`, { nameSpace, objName, lightWrap, limit, wrap })
  const response = executeQuery(
    'listByNameSpaceAndNameV1',
    `nameSpace: "${nameSpace}", objName: "${objName}"`,
    lightWrap,
    limit,
    wrap,
    extensionClass
  )
  return response
}

export const gqlListByNameSpaceAndNameCount = async (
  nameSpace,
  objName = '',
  lightWrap = false,
  limit = null,
  wrap = true
) => {
  const response = executeQueryCount('listByNameSpaceAndNameV1', `nameSpace: "${nameSpace}"`)
  return response
}
