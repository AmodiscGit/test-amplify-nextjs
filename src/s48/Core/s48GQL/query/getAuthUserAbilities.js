import { generateClient } from 'aws-amplify/api'

const getAuthenticatedUserAbilsV1Query = /* GraphQL */ `
  query getAuthenticatedUserAbilsV1($bypassCache: Boolean, $resetCache: Boolean) {
    getAuthenticatedUserAbilsV1(bypassCache: $bypassCache, resetCache: $resetCache) {
      count
      statusCode
      abils {
        action
        subject
        mod
        description
      }
    }
  }
`

export const gqlGetAuthenticatedUserAbilities = async ({ bypassCache, resetCache } = {}) => {
  //console.log('getAuthenticatedUserAbilities called')
  try {
    // Create client per call to ensure current session is used
    const client = generateClient()
    const variables = {}
    if (typeof bypassCache !== 'undefined') variables.bypassCache = bypassCache
    if (typeof resetCache !== 'undefined') variables.resetCache = resetCache

    const abilityQuery = await client.graphql({ query: getAuthenticatedUserAbilsV1Query, variables })
    //console.log(`gqlGetAuthenticatedUserAbilities result`, abilityQuery)
    const abilityData = abilityQuery.data.getAuthenticatedUserAbilsV1.abils
    //console.log(`abilityData`, abilityData)
    //throw new Error('BREAK')
    return abilityData
  } catch (err) {
    console.log(`gqlGetAuthenticatedUserAbilities error executing: `, err.message)
    return []
    // Return an empty array or a custom error object, depending on your requirements
  }
}

export const getAuthenticatedUserAbilsV1 = gqlGetAuthenticatedUserAbilities
