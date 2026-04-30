import { generateClient } from 'aws-amplify/api'
const client = generateClient()

export const executeMutation = async (mutationString, resultKey) => {
  try {
    const mutation = await client.graphql({ query: mutationString })
    const response = mutation.data[resultKey]
    return response
  } catch (error) {
    console.error('Error executing mutation:', error.message)
    console.error('Full error:', error)
    if (error.errors && Array.isArray(error.errors)) {
      error.errors.forEach((e, idx) => {
        console.error(`GraphQL error ${idx}:`, JSON.stringify(e, null, 2))
      })
    }
    if (error.graphQLErrors && Array.isArray(error.graphQLErrors)) {
      error.graphQLErrors.forEach((e, idx) => {
        console.error(`GraphQL errors[${idx}]:`, JSON.stringify(e, null, 2))
      })
    }
    console.error('mutation:', mutationString)
  }
}
