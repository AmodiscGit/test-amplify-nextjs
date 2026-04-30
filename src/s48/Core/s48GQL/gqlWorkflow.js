// Workflow-related GraphQL aggregators with simple names
import { gqlWorkflowInit } from './mutations/workflowInit'
import { gqlWorkflowInteraction } from './mutations/workflowInteraction'

export const workflowInit = async (wfObId, propsAsString, emitData = null) => {
  return await gqlWorkflowInit(wfObId, propsAsString, emitData)
}

export const workflowInteraction = async (actionId, obId, obVid, emitData = null, wrap = true) => {
  return await gqlWorkflowInteraction(actionId, obId, obVid, emitData, wrap)
}
