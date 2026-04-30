import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'
import { clearObjectFromCache } from '../../s48Caching/generalObjectCache'
import { emitterWorkerServiceInst } from '../../s48WorkerServices/workerServices'

export const gqlSaveObject = async (object, wrap = true, enableMerge = false, emitData = null) => {
  let saveObjectMutation = ''
  if (!object) {
    throw new Error('@@@@ CORE GQL: gqlSaveObject object param cannot be null')
  }

  try {
    //console.log("gqlSaveObject objectToSave", object)
    const propsString = object.propsAsString()
    let subObsJsonString = '{}'
    if (object.subObs) {
      subObsJsonString = JSON.stringify(object.subObs).replace(/"/g, '\\"')
    }

    saveObjectMutation = `mutation saveObject {
  saveObjectV1(enableMerge: ${enableMerge.toString()},
    object: {
     props: ${propsString},
     subObsJson: "${subObsJsonString}",
     nameSpace: "${object.nameSpace}",
     obId: "${object.obId}",
     objName: "${object.objName}",
     order: "${object.order}",
     parentId: "${object.parentId}",
     siloA: "${object.siloA}",
     siloB: "${object.siloB}",
     siloD: "${object.siloD}",
     siloC: "${object.siloC}",
     siloE: "${object.siloE}",
     siloF: "${object.siloF}",
      siloG: "${object.siloG}",
     vid: "${object.vid}" }) {
    ${responseReturn}
    object {
      ${objectReturn}
    }
  }
}`
  } catch (error) {
    console.error('@@@@ CORE GQL: gqlSaveObject building query string', error.message)
  }

  try {
    let response = await executeMutation(saveObjectMutation, 'saveObjectV1')
    console.log('@@@@ CORE GQL: saveObjectV1 response PRE WRAP', { response, objectProps: response?.object?.props })
    if (wrap === true) {
      await wrapResponse(response, false)
    } else {
      console.log('@@@@ CORE GQL: saveObject superLight wrap')
      await wrapSuperLightResponse(response)
    }
    console.log('@@@@ CORE GQL: saveObjectV1 response POST WRAP', { response, objectProps: response?.object?.props })

    if (response && response.statusCode === 200) {
      clearObjectFromCache(object.obId, response?.object)

      if (emitData && response?.object) {
        //console.debug('@@@@ CORE GQL: saveObject emitData', emitData)
        emitterWorkerServiceInst.emitObjectLocalEditEvent(
          response?.object,
          `${response?.object?.objName} was saved`,
          emitData
        )
      }
    }
    return response
  } catch (error) {
    console.error('@@@@ CORE GQL: Error gqlSaveObject gql: saveObjectV1', error)
    return null
  }
}
