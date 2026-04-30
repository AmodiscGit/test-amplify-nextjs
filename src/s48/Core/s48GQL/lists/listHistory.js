import { executeQuery } from '../query/queryExecutor'

export const gqlListHistory = async (obId, wrap = true) => {
  const response = executeQuery('listHistoryV1', `obId: "${obId}"`, false, null, wrap)
  return response
}
