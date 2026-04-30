// createLinkV1(obIdA: String!, obIdB: String!, reason: String!, keywords: String, description: String): ObjectResponse
// @function (name: "s48CreateLinkV1")
import { objectReturn, responseReturn } from '../responseReturns/gqlReturns'
import { executeMutation } from './mutationExecutor'

export const gqlAddLinkToObject = async (obIdA, obIdB, reason, keywords, description) => {
  if (!obIdA) { throw new Error('obIdA cannot be null or empty in gqlAddLinkToObject') }
  if (!obIdB) { throw new Error('obIdB cannot be null or empty in gqlAddLinkToObject') }
  if (!reason) { throw new Error('reason cannot be null or empty in gqlAddLinkToObject') }

  //console.log(`gqlAddLinkToObject obIdA, obIdB, reason, keywords, description`, obIdA, obIdB, reason, keywords, description)
  const addLinkToObjectMutation = `mutation addLinkToObjectMutation {
  createLinkV1(
     obIdA: "${obIdA}",
     obIdB: "${obIdB}",
     reason: "${reason}",
     keywords: "${keywords}",
     description: "${description}"
    ) {
    ${responseReturn}
    object {
      ${objectReturn}
    }
  }
}`

  //console.log(`createLinkV1 mutation`, addLinkToObjectMutation)

  try {
    let response = await executeMutation(addLinkToObjectMutation, 'createLinkV1')
    //console.log("addLinkToObjectMutation response", response)
    return response
  } catch (error) {
    console.error("Error gqlAddFileToObject createLinkV1", error)
    return null
  }
}
