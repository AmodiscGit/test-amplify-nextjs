import { generateClient } from 'aws-amplify/api'
const client = generateClient()
import { wrapObjectList } from '../../s48Object/objects/objectListWrapper'

const queryString = `query listFlatTreeV1Query {
  listFlatTreeV1(obId: "{{obId}}") {
    tree {
      parentId
      children {
        roles
      perms {
        action
        subject
      }
      props {
        key
        value
      }
      subObsJson
      siloA
      siloB
      siloC
      siloD
      siloE
      siloF
      siloG
      nodeId
      wfId
      updatedAt
      objName
      obId
      vid
      nameSpace
      order
      parentId
      editor
      creator
      createdAt
      }
    }
    statusCode
    message
  }
}`

/**
 * Description placeholder
 * @date 5/12/2023 - 9:22:43 AM
 *
 * @async
 * @param {string} obId
 * @param {string} depth
 * @returns {string}
 */
export const executeQuery = async obId => {
  // eslint-disable-next-line no-use-before-define
  console.log('>>>> listFlatTreeV1')
  const query = queryString.replace('{{obId}}', obId)
  //console.log(">>>> listFlatTreeV1 query", query)
  try {
    const queryResponse = await client.graphql({ query: query })
    let response = queryResponse.data.listFlatTreeV1

    if (response?.tree) {
      await Promise.all(
        response.tree.map(async item => {
          item.children = await wrapObjectList(item.children, false)
        })
      )
      console.log('>>>> listFlatTreeV1 response', response)
      return response
    } else {
      return []
    }
  } catch (error) {
    console.error('Error executingQuery', error.message)
    console.error('Full error', error)
    return []
  }
}
