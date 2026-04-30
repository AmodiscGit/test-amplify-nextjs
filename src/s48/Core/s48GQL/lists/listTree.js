import { executeQuery } from '../query/queryTreeExecutor'

export const gqlListTree = async obId => {
  const response = await executeQuery(obId)
  //now need to process objects by wrapping them
  return response
}

export const gqlListTreeNested = async obId => {
  const response = await executeQuery(obId)
  //will just produce a nested structure..
  return response
}

export const gqlListTreeCache = async obId => {
  const response = await executeQuery(obId)
  //cached version of flat list
  return response
}
