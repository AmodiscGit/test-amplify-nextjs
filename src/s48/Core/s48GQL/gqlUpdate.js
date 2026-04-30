// Update-related GraphQL aggregators with simple names
import { gqlSaveObject } from './mutations/saveObject'
import { gqlArchiveObject } from './mutations/archiveObject'
import { gqlMoveObject } from './mutations/moveObject'
import { gqlAddFileToObject } from './mutations/addFileToObject'
import { gqlDeleteFileFromObject } from './mutations/deleteFile'
import { gqlAddLinkToObject } from './mutations/addLinkToObject'
import { gqlRemoveLinkToObject } from './mutations/removeLinkFromObject'
import { getById } from './gqlQuery'

export const saveObject = async (obj, wrap = true, enableMerge = false) => {
  const result = await gqlSaveObject(obj, wrap, enableMerge)
  return result?.object ?? null
}

export const archiveObject = async object => {
  const result = await gqlArchiveObject(object.obId, object.vid)
  return result ?? null
}

export const moveObject = async (targetId, obId) => {
  return await gqlMoveObject(targetId, obId)
}

export const addFileToObject = async (fileInfo, emitData = null) => {
  return await gqlAddFileToObject(fileInfo, emitData)
}

export const deleteFileFromObject = async (fileKey, emitData = null) => {
  return await gqlDeleteFileFromObject(fileKey, emitData)
}

export const addLinkToObject = async (obIdA, obIdB, reason, keywords, description) => {
  return await gqlAddLinkToObject(obIdA, obIdB, reason, keywords, description)
}

export const removeLinkFromObject = async linkId => {
  return await gqlRemoveLinkToObject(linkId)
}

export const quickEditProperty = async (obId, key, value, wrap = true, enableMerge = false) => {
  const result = await getById(obId, false)
  if (result?.object) {
    const obj = result.object.clone()
    obj[key] = value
    const saved = await gqlSaveObject(obj, wrap, enableMerge)
    return saved?.object ?? null
  }
  return null
}
