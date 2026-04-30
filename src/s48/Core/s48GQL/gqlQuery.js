// Query-related GraphQL aggregators with simple names
import { makeEmptyObject } from '../s48Object/objects/objectFactory'
import { gqlGetById } from './query/getById'
import { gqlGetByIdCheck } from './query/getByIdCheck'
import { gqlGetMetaData } from './query/getMetaData'

export const makeEmpty = async (parentId, nameSpace, objName) => {
  return await makeEmptyObject(parentId, nameSpace, objName)
}

export const getById = async (obId, useCache = true, wrap = true, clearCache = false) => {
  return await gqlGetById(obId, useCache, wrap, clearCache)
}

export const getByIdNoWrap = async (obId, useCache = false) => {
  return await gqlGetById(obId, useCache, false)
}

export const getByIdCheck = async obId => {
  return await gqlGetByIdCheck(obId)
}

export const getMetaData = async obId => {
  return await gqlGetMetaData(obId)
}
