import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'
import { clearObjectFromCache } from '../../s48Caching/generalObjectCache'

export const gqlSeedUserRegistration = async ({
  obId,
  seedNsChange,
  parentId,
  group,
  archiveSeed = false,
  wrap = true
}) => {
  //check user has ability to add
  // if (object?.nameSpace !== 'S48.SYS.SECURITY.USERS.USER') {
  //   throw new Error('You cannot create a non user object as a user. The type should be S48.SYS.SECURITY.USERS.USER')
  // }

  // if (!object.email) {
  //   throw new Error('The user must have an email')
  // }
  // if (!object.fullname) {
  //   throw new Error('The user must have a Full Name')
  // }

  // if (!object.firstname) {
  //   throw new Error('The user must have a first NAme')
  // }

  // if (!object.lastname) {
  //   throw new Error('The user must have a last name')
  // }

  let seedNewUserMutation = ''
  try {
    seedNewUserMutation = `mutation securitySeedUserRegistration {
    securitySeedUserRegistrationV1(
      obId: "${obId}"
      seedNsChange: "${seedNsChange}"
      parentId: "${parentId}"
      group: "${group}"
      archiveSeed: ${archiveSeed}
    ) {
      ${responseReturn}
    object {
      ${objectReturn}
    }
    }
  }`
  } catch (error) {
    console.error('gqlSeedUserRegistration building query string', error.message)
  }

  try {
    const messageId = new Date().getTime()
    let response = await executeMutation(seedNewUserMutation, 'securitySeedUserRegistrationV1')
    console.log('gqlSeedUserRegistration response', response)
    return
    if (wrap === true) {
      await wrapResponse(response, false)
    } else {
      await wrapSuperLightResponse(response)
    }
    if (response.statusCode === 200) {
      clearObjectFromCache(object.obId, response?.object)
    }

    return response
  } catch (error) {
    console.error('Error gqlSeedUserRegistration', error)
    return null
  }
}
