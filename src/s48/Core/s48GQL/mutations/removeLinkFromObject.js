// removeLinkV1(linkId: String!): ResponseInterface
// @function (name: "s48RemoveLinkV1")
import { responseReturn } from '../responseReturns/gqlReturns'
import { executeMutation } from './mutationExecutor'

export const gqlRemoveLinkToObject = async (linkId) => {
  const removeLinkFromObjectMutation = `mutation removeLinkFromObjectMutation {
  removeLinkV1(
     linkId: "${linkId}"
    ) {
    ${responseReturn}
  }
}`

  try {
    let response = await executeMutation(removeLinkFromObjectMutation, 'removeLinkV1')
    //console.log("removeLinkFromObjectMutation response", response)
    return response
  } catch (error) {
    console.error("Error gqlRemoveLinkToObject removeLinkV1", error)
    return null
  }
}
