import * as workflowStoreFuncs from 'src/s48/Admin/s48Store/workflow'
import { logw, loge, logd } from '../helperFuncs/logFuncs'
import { createWfInitObject } from 'src/s48/Admin/s48Wf/wfInitObject'

export const invokeWorkflow = async (dynamicAction, dispatch) => {
  try {
    const wfId = dynamicAction?.wfId
    if (!wfId) {
      throw new Error(`A wfId needs to be provided`)
    }

    const wfInit = createWfInitObject(wfId)
    if (dynamicAction?.object) {
      for (const [key, value] of Object.entries(dynamicAction?.object)) {
        wfInit.setProperty(key, value)
      }
    }
    console.log('dyanamicActions wfInit', wfInit)

    dispatch(workflowStoreFuncs.initializeWorkflow({ data: wfInit }))
  } catch (error) {
    console.error(`Error trying to execute dynamic action create.`, error.message)
  }
}
