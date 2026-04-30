import { executeMutation } from './mutationExecutor'
import { wrapResponse } from '../../s48Object/responseWrapper'
import { wrapSuperLightResponse } from '../../s48SuperLightObject/lightResponseWrapper'
import { clearObjectFromCache } from '../../s48Caching/generalObjectCache'
import { emitterWorkerServiceInst } from '../../s48WorkerServices/workerServices'

export const gqlWorkflowInteraction = async (actionId, obId, obVid, emitData, wrap = true) => {
  //console.log("gqlWorkflowInteraction", actionId, obId, obVid)
  if (!actionId || actionId.trim() === '') {
    throw new Error('gqlWorkflowInteraction: actionId is null or empty.')
  }
  if (!obId || obId.trim() === '') {
    throw new Error('gqlWorkflowInteraction: obId is null or empty.')
  }
  if (!obVid || obVid.trim() === '') {
    throw new Error('gqlWorkflowInteraction: obVid is null or empty.')
  }

  //this is very secure as it only sends the intended actionId, the obId and the versionId
  //this lets us check the version and permissions server side...
  const interactWorkflowV1Mutation = `mutation interactWorkflowV1Mutation {
  interactWorkflowV1(actionId: "${actionId}", obId: "${obId}", obVid: "${obVid}") {
    count
    statusCode
    message
    object {
      assignDeadline
      assignNote
      assignStart
      assignUrgency
      assignedById
      assignedToGroupId
      assignedToGroupName
      assignedToId
      assignedToName
      createdAt
      creator
      editor
      environment
      nameSpace
      nodeId
      obId
      objName
      order
      parentId
      perms {
        action
        subject
      }
      props {
        key
        type
        value
      }
      subObsJson
      prvid
      seclock
      siloA
      siloB
      siloC
      siloD
      siloE
      siloF
      siloG
      roles
      updatedAt
      vid
      wfId
    }
  }
}`

  try {
    let response = await executeMutation(interactWorkflowV1Mutation, 'interactWorkflowV1')
    if (wrap === true) {
      await wrapResponse(response, false)
    } else {
      await wrapSuperLightResponse(response)
    }
    if (response.statusCode === 200) {
      clearObjectFromCache(obId, response?.object)
      if (emitData) {
        emitterWorkerServiceInst.emitObjectLocalEditEvent(
          response?.object,
          `${response?.object?.objName} was moved on in workflow`,
          emitData
        )
      }
    }
    //console.log(`gqlWorkflowInteraction response`, response)
    return response
  } catch (error) {
    console.error('Error executingQuery interactWorkflowV1', error.message)
    console.error('Full error', error)
  }
}
