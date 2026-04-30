import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'
import { clearObjectFromCache } from '../../s48Caching/generalObjectCache'

export const gqlDuplicateObject = async (obId, wrap = true) => {
  const duplicateObjectMutation = `mutation duplicateObject {
    duplicateObjectV1(obId: "${obId}") {
    object {
        ${objectReturn}
      }
      ${responseReturn}
    }
}`

  try {
    let response = await executeMutation(duplicateObjectMutation, 'duplicateObjectV1')
    if (wrap === true) {
      await wrapResponse(response, false)
    } else {
      await wrapSuperLightResponse(response)
    }
    return response
  } catch (error) {
    console.error("Error gqlDuplicateObject", error.message)
    return null
  }

}
