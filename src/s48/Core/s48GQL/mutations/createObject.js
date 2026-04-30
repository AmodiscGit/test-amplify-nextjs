import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'
import { t } from 'i18next'

export const gqlCreateNewObject = async (object, wrap = true, enableMerge = false) => {
  let createObjectMutation = ''
  if (object.nameSpace === 'S48.SYS.SECURITY.USERS.USER') {
    throw new Error('You cannot create a user object directly. Use the user gqlSeedUserRegistration process instead.')
  }

  try {
    const propsString = object.propsAsString()
    const subObs = object?.subObsJson ?? '{}'
    const order = object?.order ?? 0

    createObjectMutation = `mutation createObject {
  createObjectV1(
    object: {
     nameSpace: "${object.nameSpace}",
     props: ${propsString},
     objName: "${object.objName}",
     order: "${order}",
     parentId: "${object.parentId}",
     siloA: "${object.siloA}",
     siloB: "${object.siloB}",
     siloC: "${object.siloC}",
     siloD: "${object.siloD}",
     siloE: "${object.siloE}",
     siloF: "${object.siloF}",
     siloG: "${object.siloG}",
     subObsJson: "${subObs}"
    }) {
    ${responseReturn}
    object {
      ${objectReturn}
    }
  }
}`
  } catch (error) {
    console.error('gqlCreateNewObject building query string', error.message)
  }

  try {
    let response = await executeMutation(createObjectMutation, 'createObjectV1')
    if (wrap) {
      await wrapResponse(response, false)
    } else {
      await wrapSuperLightResponse(response)
    }
    return response
  } catch (error) {
    console.error('Error gqlCreateNewObject gql: createObjectV1', error)
    return null
  }
}
