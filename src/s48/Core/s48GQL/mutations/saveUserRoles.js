import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'
import { clearObjectFromCache } from '../../s48Caching/generalObjectCache'


export const gqlSaveUserRoles = async (userId, roles, emitData = null, wrap = true) => {
  let saveUserRolesMutation = ''
  try {
    saveUserRolesMutation = `mutation saveUserRolesV1Mutation {
  saveUserRolesV1(obId: "${userId}", roles: [${roles.map(str => `"${str}"`).join(', ')}]
) {
    ${responseReturn}
    object {
      ${objectReturn}
    }
  }
}`
  } catch (error) {
    console.error("gqlSaveObject building query string", error.message)
  }

  //console.log("gqlSaveObject saveObjectMutation", saveObjectMutation)

  try {
    let response = await executeMutation(saveUserRolesMutation, 'saveUserRolesV1')
    //console.log("saveUserRolesV1 response raw", response)
    if (wrap === true) {
      await wrapResponse(response, false)
    } else {
      await wrapSuperLightResponse(response)
    }
    if (response.statusCode === 200) {
      clearObjectFromCache(object.obId, response?.object)
    }
    console.log("gqlSaveObject response", response)
    return response
  } catch (error) {
    console.error("Error gqlSaveObject gql: saveObjectV1", error)
    return null
  }
}
