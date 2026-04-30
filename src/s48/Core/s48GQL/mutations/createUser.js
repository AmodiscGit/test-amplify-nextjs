import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'
import { clearObjectFromCache } from '../../s48Caching/generalObjectCache'

export const gqlCreateNewUser = async (object, wrap = true) => {
  //check user has ability to add
  if (object?.nameSpace !== 'S48.SYS.SECURITY.USERS.USER') {
    throw new Error('You cannot create a non user object as a user. The type should be S48.SYS.SECURITY.USERS.USER')
  }
  if (!object.email) {
    throw new Error('The user must have an email')
  }
  if (!object.fullname) {
    throw new Error('The user must have a Full Name')
  }

  let createNewUserMutation = ''
  try {
    const propsString = object.propsAsString()

    createNewUserMutation = `mutation createUser {
  securityAddUserV1(
    object: {
     nameSpace: "${object.nameSpace}",
     props: ${propsString},
     objName: "${object.objName}",
     order: "${object.order}",
     parentId: "${object.parentId}",
     siloA: "${object.siloA}",
     siloB: "${object.siloB}",
     siloD: "${object.siloD}",
     siloE: "${object.siloE}",
     siloF: "${object.siloF}",
     siloG: "${object.siloG}",
     subObsJson: "{}",
     siloC: "${object.siloC}"
    }) {
    ${responseReturn}
    object {
      ${objectReturn}
    }
  }
}`
  } catch (error) {
    console.error('gqlCreateNewUser building query string', error.message)
  }

  try {
    const messageId = new Date().getTime()
    let response = await executeMutation(createNewUserMutation, 'securityAddUserV1')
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
    console.error('Error gqlCreateNewUser gql: createObjectV1', error)
    return null
  }
}
