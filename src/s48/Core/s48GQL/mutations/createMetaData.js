import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'

export const gqlCreateMetaData = async (object, wrap = true) => {
  //takes an object and tries to create metadata from it.
  if (object.nameSpace === 'S48.SYS.METADATA') {
    throw new Error(`Cannot create meta data from namespace S48.SYS.METADATA`)
  }

  let createMetaDataMutation = ''
  try {
    const propsString = object.propsAsString()

    createMetaDataMutation = `mutation createMetadata {
  createMetaDataV1(
    object: {
     nameSpace: "${object.nameSpace}",
     props: ${propsString},
     objName: "${object.objName}",
     order: "${object.order}",
     parentId: "${object.parentId}",
     siloA: "${object.siloA}",
     siloB: "${object.siloB}",
     siloD: "${object.siloD}",
     siloC: "${object.siloC}"
    }) {
    ${responseReturn}
    object {
      ${objectReturn}
    }
  }
}`
  } catch (error) {
    console.error('gqlCreateMetaData building query string', error.message)
  }

  try {
    let response = await executeMutation(createMetaDataMutation, 'createMetaDataV1')
    if (wrap) {
      await wrapResponse(response, false)
    } else {
      await wrapSuperLightResponse(response)
    }
    return response
  } catch (error) {
    console.error('Error gqlCreateMetaData gql: createMetaDataV1', error)
    return null
  }
}
