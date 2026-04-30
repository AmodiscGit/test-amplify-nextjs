import { generateClient } from 'aws-amplify/api';
const client = generateClient()
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'

const queryString = `query MyQuery {
  getMetaDataV1(obId: {{obId}}) {
    statusCode
    message
    object {
      obId
      objName
      order
      perms {
        action
        mod
        subject
      }
      props {
        key
        type
        value
      }
      createdAt
      creator
      editor
      updatedAt
      nameSpace
    }
  }
}`

export const gqlGetMetaData = async (obId, wrap = true) => {
  const query = queryString.replace('{{obId}}', obId)
  try {
    const queryResult = await client.graphql({ query: query });
    let response = queryResult.data.getMetaDataV1
    if (wrap === true) {
      await wrapResponse(response, false)
    } else {
      await wrapSuperLightResponse(response)
    }
    return response
  } catch (error) {
    console.error("Error executingQuery getMetaDataV1", error.message)
    console.error("Full error", error)
  }
}
