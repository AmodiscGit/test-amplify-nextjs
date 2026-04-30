//// filepath: /e:/Git/AndusiaV2/src/s48/Core/s48GQL/query/queryExecutor.js
import { generateClient } from 'aws-amplify/api'
const client = generateClient()
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'

const queryObjectProjection = `
  assignNote
  assignDeadline
  assignStart
  assignedById
  assignUrgency
  assignedToGroupId
  assignedToId
  assignedToGroupName
  assignedToName
  createdAt
  creator
  creatorSub
  editor
  environment
  nameSpace
  obId
  objName
  order
  parentId
  perms {
    action
    subject
  }
  props {
    key
    value
    type
  }
  prvid
  siloA
  siloB
  siloC
  siloD
  siloE
  siloF
  siloG
  subObsJson
  nodeId
  wfId
  updatedAt
  vid
  roles`

const queryTemplate = `query {{queryName}}Query {
  {{queryName}}({{queryInput}}) {
    count
    detail
    hash
    lastEval
    message
    statusCode
    objects { {{objectProjection}} }
  }
}`

// A map to hold pending requests keyed by queryName and queryInput.
const pendingRequests = new Map()

/**
 * Executes a GraphQL query with caching of pending requests.
 *
 * @async
 * @param {string} queryName
 * @param {string} queryInput
 * @param {boolean} [lightWrap=false]
 * @param {number} limit
 * @param {boolean} [wrap=true]
 * @returns {Promise<string>}
 */
export const executeQuery = async (
  queryName,
  queryInput,
  lightWrap = false,
  limit,
  wrap = true,
  extensionClass = null
) => {
  const cacheKey = `${queryName}:${queryInput}`
  if (pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey)
  }

  const promise = (async () => {
    const queryString = buildQuery(queryName, queryInput)
    try {
      // console.debug(`::>> CORE: GQL: EXECUTING CALL executeQuery name:${queryName}.`, queryInput)
      const query = await client.graphql({ query: queryString })
      let response = query.data[queryName]
      console.debug(`::>> CORE: GQL: EXECUTED CALL name:${queryName}.`, {
        queryInput,
        count: query.data[queryName].count
      })
      if (wrap === true) {
        await wrapResponse(response, lightWrap, extensionClass)
      } else {
        await wrapSuperLightResponse(response)
      }
      return response
    } catch (error) {
      console.error('Error executingQuery', error.message)
      console.error('Full error', error)
      throw error
    } finally {
      pendingRequests.delete(cacheKey)
    }
  })()

  pendingRequests.set(cacheKey, promise)
  return promise
}

export const executeQueryV2 = async ({
  queryName,
  queryInput,
  lightWrap = false,
  limit,
  wrap = true,
  extensionClass = null
}) => {
  const cacheKey = `${queryName}:${queryInput}`
  if (pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey)
  }

  const promise = (async () => {
    const queryString = buildQuery(queryName, queryInput)
    try {
      console.debug(`::>> CORE: GQL: EXECUTING CALL executeQueryV2 ${queryName}.`)
      const query = await client.graphql({ query: queryString })
      let response = query.data[queryName]
      if (wrap === true) {
        await wrapResponse(response, lightWrap, extensionClass)
      } else {
        await wrapSuperLightResponse(response)
      }
      return response
    } catch (error) {
      console.error('Error executingQuery', error.message)
      console.error('Full error', error)
      throw error
    } finally {
      pendingRequests.delete(cacheKey)
    }
  })()

  pendingRequests.set(cacheKey, promise)
  return promise
}

export const executeQueryCount = async (queryName, queryInput) => {
  const cacheKey = `${queryName}:count:${queryInput}`
  if (pendingRequests.has(cacheKey)) {
    //console.debug(`@@@@ CORE: GQL: Queuing call for ${queryName}. Already in flight.`)
    return pendingRequests.get(cacheKey)
  }

  const promise = (async () => {
    const queryString = buildQueryCount(queryName, queryInput)
    try {
      console.debug(`::>> CORE: GQL: EXECUTING CALL executeQueryCount ${queryName}.`)
      const query = await client.graphql({ query: queryString })
      let response = query.data[queryName]
      return response
    } catch (error) {
      console.error('Error executingQueryCount', error.message)
      console.error('Full error', error)
      throw error
    } finally {
      pendingRequests.delete(cacheKey)
    }
  })()

  pendingRequests.set(cacheKey, promise)
  return promise
}

/**
 * Builds the query string replacing placeholders with provided values.
 *
 * @param {string} queryName
 * @param {string} queryInput
 * @returns {string}
 */
const buildQuery = (queryName, queryInput) => {
  const queryStr = queryTemplate
    .replaceAll('{{queryName}}', queryName)
    .replace('{{queryInput}}', queryInput)
    .replace('{{objectProjection}}', queryObjectProjection)
  return queryStr
}

const buildQueryCount = (queryName, queryInput) => {
  const queryStr = queryTemplate
    .replaceAll('{{queryName}}', queryName)
    .replace('{{queryInput}}', queryInput)
    .replace('{{objectProjection}}', `obId`)
  return queryStr
}
