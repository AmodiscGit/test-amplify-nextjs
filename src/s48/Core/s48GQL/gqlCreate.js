// Creation-related GraphQL aggregators with simple names
import { gqlCreateNewObject } from './mutations/createObject'
import { gqlCreateMetaData } from './mutations/createMetaData'
import { gqlCreateNewUser } from './mutations/createUser'
import { gqlDuplicateObject } from './mutations/duplicateObject'

export const createObject = async obj => {
  const result = await gqlCreateNewObject(obj)
  return result?.object ?? null
}

export const createMetaData = async obj => {
  const result = await gqlCreateMetaData(obj)
  return result?.object ?? null
}

export const createUser = async (obj, stateName) => {
  const result = await gqlCreateNewUser(obj, stateName)
  return result?.object ?? null
}

export const duplicateObject = async obId => {
  const result = await gqlDuplicateObject(obId)
  return result?.object ?? null
}
