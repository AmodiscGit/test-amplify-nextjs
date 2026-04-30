//// filepath: /e:/Git/AndusiaV2/src/s48/Core/s48GQL/query/getByIdCheck.js
import { generateClient } from 'aws-amplify/api'
const client = generateClient()
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'

const queryString = `query getByObIdV1 {
  getByObIdV1(obId: "{{obId}}") {
    statusCode
    message
    object {
      obId
      vid
      wfId
    }
  }
}`

const cacheEnabled = true
// In-flight promise cache for getByIdCheck
const pendingRequests = new Map()

// Just returns obId and vid if user can access
export const gqlGetByIdCheck = async (obId, wrap = true) => {
  // Throttle duplicate calls
  if (pendingRequests.has(obId)) {
    console.degug(`Queuing gqlGetByIdCheck call for ${obId}. Already in flight.`)
    return await pendingRequests.get(obId)
  }

  const promise = (async () => {
    const query = queryString.replace('{{obId}}', obId)
    try {
      const result = await client.graphql({ query }) // using query shorthand
      // Note: Adjusted property name assuming getByObIdV1
      let response = result.data.getByObIdV1
      if (wrap === true) {
        await wrapResponse(response, false)
      } else {
        await wrapSuperLightResponse(response)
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
    const response = await promise
    return response
  } finally {
    pendingRequests.delete(obId)
  }
}
