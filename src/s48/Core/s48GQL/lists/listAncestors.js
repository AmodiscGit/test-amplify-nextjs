import { executeQuery } from '../query/queryExecutor'

export const gqlListAncestors = async (obId, wrap = true) => {
  const response = executeQuery('listAncestorsV1', `obId: "${obId}"`, false, null, wrap)
  return response
}
