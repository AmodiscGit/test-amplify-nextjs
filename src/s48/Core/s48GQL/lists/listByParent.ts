import { executeQuery } from '../query/queryExecutor'
//import chalk from 'chalk'

export const gqlListByParentAndName = async (parentId, objName = '', lightWrap = false, wrap = true) => {
  //console.log(chalk.whiteBright.bgMagenta("???? Query gqlListByParentAndName"))
  const response = await executeQuery('listByParentAndNameV1', `parentId: "${parentId}", objName: "${objName}"`, lightWrap, null, wrap)
  return response
}
