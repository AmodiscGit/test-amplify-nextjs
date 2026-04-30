import { generateClient } from 'aws-amplify/api'

// GraphQL mutation for completing registration (supports additional optional user fields)
const securityCompleteRegistrationV1Mutation = /* GraphQL */ `
  mutation securityCompleteRegistrationV1(
    $wfId: String
    $fullName: String
    $firstName: String
    $lastName: String
    $displayName: String
    $company: String
    $otherProps: [ObjectPropertyInput]
  ) {
    securityCompleteRegistrationV1(
      wfId: $wfId
      fullName: $fullName
      firstName: $firstName
      lastName: $lastName
      displayName: $displayName
      company: $company
      otherProps: $otherProps
    ) {
      statusCode
      count
      abils {
        action
        subject
        mod
        description
      }
    }
  }
`

/**
 * Calls the securityCompleteRegistrationV1 mutation.
 * Can be called once the user has confirmed their email. Can only be called once per user and is host and email sensitive.
 * Optionally accepts a workflow ID to force a specific workflow; otherwise, the template may define it.
 *
 * @param {Object} params
 * @param {string=} params.timeStamp Optional ISO timestamp string.
 * @param {string=} params.wfId Optional workflow ID to force a specific workflow.
 * @returns {Promise<{count: number, statusCode: number, abils: Array<{action: string, subject: string, mod?: string, description?: string}>}>}
 */
export const gqlSecurityCompleteRegistration = async ({
  wfId,
  fullName,
  firstName,
  lastName,
  displayName,
  company,
  otherProps
} = {}) => {
  try {
    // IMPORTANT: Create a fresh client per-call so the request uses the CURRENT auth/session
    // and does not leak a previous user's identity after logout/login cycles.
    const client = generateClient()
    const res = await client.graphql({
      query: securityCompleteRegistrationV1Mutation,
      variables: { wfId, fullName, firstName, lastName, displayName, company, otherProps }
    })

    return res?.data?.securityCompleteRegistrationV1 ?? null
  } catch (err) {
    console.error('gqlSecurityCompleteRegistration error executing:', err?.message || err)
    return null
  }
}
