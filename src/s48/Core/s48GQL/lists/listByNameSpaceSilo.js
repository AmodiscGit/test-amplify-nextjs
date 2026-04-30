import { executeQuery } from '../query/queryExecutor'

/**
 * Returns objects by name space ordered by name
 * @date 5/12/2023 - 9:36:47 AM
 *
 * @async
 * @param {string} nameSpace
 * @param {string} name
 * @returns {*}
 */
export const gqlListByNameSpaceSilo = async (nameSpace, siloValue, silo, orderBy, lightWrap = false, wrap = true) => {
  const response = executeQuery(
    'listByNameSpaceSiloV1',
    `nameSpace: "${nameSpace}", siloValue: "${siloValue}", silo: "${silo}", orderBy: "${orderBy}"`,
    lightWrap,
    null,
    wrap
  )
  return response
}

export const gqlListByNameSpaceSiloV2 = async ({
  nameSpace,
  siloValue,
  silo,
  orderBy,
  lightWrap = false,
  wrap = true
}) => {
  console.log(`:::::::::::: gqlListByNameSpaceSiloV2`, nameSpace, siloValue, silo, orderBy, lightWrap, wrap)

  const response = executeQuery(
    'listByNameSpaceSiloV1',
    `nameSpace: "${nameSpace}", siloValue: "${siloValue}", silo: "${silo}", orderBy: "${orderBy}"`,
    lightWrap,
    null,
    wrap
  )
  //console.log(`:::::::::::: gqlListByNameSpaceSiloV2 response`, response)
  return response
}
