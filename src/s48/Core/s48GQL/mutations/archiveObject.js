import { executeMutation } from './mutationExecutor'
import { clearObjectFromCache } from '../../s48Caching/generalObjectCache'
import { emitterWorkerServiceInst } from '../../s48WorkerServices/workerServices'

export const gqlArchiveObject = async (obId, vid, emitData, archiveChildren = false, relocateChildren = false) => {
  //TODO: archiveChildren: false,  relocateChildren

  const archiveObjectMutation = `mutation archiveObject {
  archiveObjectV1(
    obId: "${obId}",
    vid: "${vid}",
    archiveChildren: ${archiveChildren},
    relocateChildren: ${relocateChildren}) {
    count
    message
    statusCode
  }
}`

  // console.log('archiveObjectMutation', archiveObjectMutation)
  // return

  try {
    let response = await executeMutation(archiveObjectMutation, 'archiveObjectV1')
    if (response.statusCode === 200) {
      clearObjectFromCache(obId)
      emitterWorkerServiceInst.emitObjectLocalArchiveEvent(obId, `${obId} was archived`, emitData)
    }
    return response
  } catch (error) {
    console.error('Error archiveObjectMutation', error.message)
    return null
  }
}
