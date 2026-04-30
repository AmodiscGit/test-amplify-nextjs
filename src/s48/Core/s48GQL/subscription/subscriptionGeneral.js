import { generateClient } from 'aws-amplify/api'
const client = generateClient()

//ONLY USE THIS IN THE gqlSubscriptionEmitter
//We are taking these subscriptions and then using emitter to distribute the event
export const setupOnSubscriptionTrigger = (onEventReceived, subscriptionParams) => {
  console.log(`CORE: $$$$ setting up GQL subscription (add config ability to disable GQL sub)`)
  let queryParams = ''
  const allowedQueryKeys = ['obId', 'nodeId', 'nameSpace', 'parentId', 'wfId', 'subType']

  if (subscriptionParams) {
    queryParams = Object.entries(subscriptionParams)
      .filter(([key, value]) => allowedQueryKeys.includes(key) && value)
      .map(([key, value]) => `${key}: "${value}"`)
      .join(', ')
    if (queryParams) queryParams = `(${queryParams})`
  }

  const subscriptionQuery = /* GraphQL */ `
    subscription onTriggerObjectSubscriptionV1 {
      onTriggerObjectSubscriptionV1 ${queryParams} {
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
        parentId
        subType
        wfId
        jsonData
      }
    }
  `

  // Execute the subscription
  const subscription = client
    .graphql({
      query: subscriptionQuery
    })
    .subscribe({
      next: ({ data }) => {
        if (data) {
          onEventReceived(data.onTriggerObjectSubscriptionV1)
        }
      },
      error: error => console.error('$$$$ Subscription error:', error),
      complete: () => console.log('$$$$ Subscription complete')
    })

  return subscription
}
