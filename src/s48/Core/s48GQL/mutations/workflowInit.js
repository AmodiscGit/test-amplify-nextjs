import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'
import { clearObjectFromCache } from '../../s48Caching/generalObjectCache'

//NOTE USE s48Wf.wfInitObject for help calling this...
export const gqlWorkflowInit = async (wfRootId, propsAsString, emitData = null, wrap = true) => {
  let wfInitMutation = ''
  try {
    wfInitMutation = `mutation initWorkflow {
  initializeWorkflowV1(workflowInit: {
    obId: "${wfRootId}", props: ${propsAsString}
  }) {
    ${responseReturn}
    object {
      ${objectReturn}
    }
  }
}`
  } catch (error) {
    console.error('gqlWorkflowInit building query string', error.message)
  }

  //console.log("gqlWorkflowInit: wfInitMutation", wfInitMutation)

  try {
    let response = await executeMutation(wfInitMutation, 'initializeWorkflowV1')
    //console.log("gqlWorkflowInit response", response)
    if (wrap === true) {
      await wrapResponse(response, false)
    } else {
      await wrapSuperLightResponse(response)
    }
    if (response.statusCode === 200) {
      clearObjectFromCache(response?.object?.obId)
    }
    return response
  } catch (error) {
    console.error('Error gqlWorkflowInit gql: initializeWorkflowV1', error)
    return null
  }
}
