import { generateClient } from 'aws-amplify/api'
const client = generateClient()
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectDataCache, clearObjectFromCache } from '../../s48Caching/generalObjectCache'
import { clearVirtualObjectCache, isLazyWrapEnabled } from '../../s48Object/objects/lazyObjectProxy'

const queryTemplate = `query getByObIdV1 {
  getByObIdV1(obId: "{{obId}}") {
    statusCode
    message
    object {
      roles
      perms {
        action
        subject
      }
      props {
        key
        value
      }
      subObsJson
      siloA
      siloB
      siloC
      siloD
      siloE
      siloF
      siloG
      nodeId
      wfId
      updatedAt
      objName
      obId
      vid
      nameSpace
      order
      parentId
      editor
      creator
      createdAt
    }
  }
}`

const cacheEnabled = true
// In-flight promise cache
const pendingRequests = new Map()

export const gqlGetById = async (obId, useCache = true, wrap = true, clearCache = false) => {
  try {
    if (clearCache === true) {
      clearObjectFromCache(obId)
      if (isLazyWrapEnabled()) clearVirtualObjectCache(obId)
    }
    // Return immediately if object is in cache.
    if (useCache === true && cacheEnabled === true) {
      const objectResult = objectDataCache.get(obId)
      if (objectResult) {
        return objectResult
      }
    }
  } catch (error) {
    console.error('Error executingQuery gqlGetById cache retrieval', error.message)
  }

  // Throttle by checking for an in-flight request.
  if (pendingRequests.has(obId)) {
    //console.debug(`@@@@ CORE: GQL: Queuing call for gqlGetById ${obId}. Already in flight.`)
    return await pendingRequests.get(obId)
  }

  // Create the promise and add it to the cache.
  const promise = (async () => {
    const queryString = queryTemplate.replace('{{obId}}', obId)
    try {
      console.debug(`::>> CORE: GQL: EXECUTING CALL getByObIdV1.`, obId)
      const query = await client.graphql({ query: queryString })
      let response = query.data.getByObIdV1
      if (wrap === true) {
        await wrapResponse(response, false)
      } else {
        await wrapSuperLightResponse(response)
      }
      if (useCache === true) {
        objectDataCache.set(obId, response, 100000000)
      } else {
        console.debug(`@@@@ CORE: #### CACHE DISABLED`, obId)
      }
      return response
    } catch (error) {
      console.error('Error executingQuery getByObIdV1', error.message)
      console.error('Full error', error)
      throw error
    }
  })()

  pendingRequests.set(obId, promise)
  try {
    const result = await promise
    return result
  } finally {
    pendingRequests.delete(obId)
  }
}
