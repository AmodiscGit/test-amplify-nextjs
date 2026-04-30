import { executeMutation } from './mutationExecutor'

/**
 * Triggers a GraphQL subscription based on provided object and optional parameters.
 *
 * @function
 * @async
 * @param {string } instanceId - The object containing mandatory subscription parameters.
 * @param {Object} params.object - The object containing mandatory subscription parameters.
 * @param {string} params.object.nameSpace - The namespace for the subscription. Mandatory and cannot be empty.
 * @param {string} params.object.obId - The object ID for the subscription. Mandatory and cannot be empty.
 * @param {string} params.object.parentId - The parent ID for the subscription. Mandatory and cannot be empty.
 * @param {string} params.object.vid - The vid for the subscription. Mandatory and cannot be empty.
 * @param {string|null} params.object.nodeId - The node ID for the subscription. Mandatory but can be null.
 * @param {string|null} params.object.wfId - The wfId for the subscription. Mandatory but can be null.
 * @param {string} [params.subType=''] - The subtype for the subscription. Optional.
 * @param {string} [params.message=''] - The message for the subscription. Optional.
 * @throws Will throw an error if a mandatory parameter is missing or invalid.
 * @returns {Promise<void>} A promise that resolves when the subscription is triggered.
 */
export const gqlTriggerSubscription = async params => {
  //console.log("$$$$$ GQL: gqlTriggerSubscription. params:", params)
  return
  //const { nameSpace, obId, vid, parentId, nodeId = '', wfId = '' } = params?.object
  const { eid, stateName, subType, message, instanceId, nameSpaceOverride, jsonData } = params

  let vidFinal = 'NA'
  // Validate mandatory fields
  //if (!instanceId) { instanceId = null }
  // if (!nameSpace) {
  //   throw new Error('nameSpace is mandatory and cannot be empty.')
  // }
  // if (!obId) {
  //   throw new Error('obId is mandatory and cannot be empty.')
  // }
  // if (vid) {
  //   vidFinal = vid
  // } //{ throw new Error("vid is mandatory and cannot be empty.") }
  //if (!parentId) { throw new Error("parentId is mandatory and cannot be empty.") }

  let escapedJSON = `"{}"`

  if (jsonData) {
    escapedJSON = JSON.stringify(JSON.stringify(jsonData))
  }

  const triggerObjectSubscriptionV1Mutation = `mutation triggerObjectSubscriptionV1Mutation {
  triggerObjectSubscriptionV1(
    eid: "${eid ?? 'NA'}",
    instanceId: "${instanceId ?? 'NA'}",
    stateName: "${stateName ?? 'NA'}",
    nameSpace: "${nameSpaceOverride ?? params?.object?.nameSpace ?? 'NA'}",
    obId: "${params?.object?.obId ?? params?.object ?? 'NA'}",
    vid: "${params?.object?.vid ?? 'NA'}",
    parentId: "${params?.object?.parentId ?? 'NA'}",
    nodeId: "${params?.object?.nodeId ?? 'NA'}",
    wfId: "${params?.object?.wfId ?? 'NA'}",
    subType: "${subType}",
    message: "${message}",
    jsonData: ${escapedJSON}) {
    eid
    instanceId
    stateName
    editor
    userId
    message
    nameSpace
    nodeId
    obId
    vid
    objName
    parentId
    subType
    wfId
    jsonData
  }
}`

  //console.log("triggerObjectSubscriptionV1Mutation query", triggerObjectSubscriptionV1Mutation)

  try {
    let response = await executeMutation(triggerObjectSubscriptionV1Mutation, 'triggerObjectSubscriptionV1Mutation')
    //console.log("##### triggerObjectSubscriptionV1Mutation result", response)
    return response
  } catch (error) {
    console.error('Error gqlTriggerSubscription', error.message)
    console.error('mutation:', triggerObjectSubscriptionV1Mutation)
    return null
  }
}
