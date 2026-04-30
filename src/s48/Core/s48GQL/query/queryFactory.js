const queryString = `query MyQuery {
  {{queryName}}({{queryInput}}) {
    count
    detail
    hash
    lastEval
    message
    statusCode
    objects {
      assignNote
      assignDeadline
      assignStart
      assignedById
      assignUrgency
      assignedToGroupId
      assignedToId
      assignedToGroupName
      assignedToName
      createdAt
      creator
      editor
      environment
      nameSpace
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
        value
        type
      }
      prvid
      siloA
      siloB
      siloC
      siloD
      siloE
      siloF
      siloG
      subObsJson
      nodeId
      wfNode
      status
      updatedAt
      vid,
      roles
    }
  }
}`

/**
 * Description placeholder
 * @date 5/12/2023 - 9:34:41 AM
 * Generic query builder for s48 Objects
 * @param {string} queryName
 * @param {string} queryInput
 * @returns {string}
 */
export const buildQueryString = (queryName, queryInput) => {
  const queryStr = queryString.replace('{{queryName}}', queryName).replace('{{queryInput}}', queryInput)
  return queryStr
}
