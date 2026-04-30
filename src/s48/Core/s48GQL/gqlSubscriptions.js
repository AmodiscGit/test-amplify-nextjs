// Subscriptions / RTU-related GraphQL aggregators with simple names
import { gqlTriggerSubscription } from './mutations/subscriptionTriggerMutation'

/**
 * Triggers a GraphQL subscription based on provided object and optional parameters.
 * See `mutations/subscriptionTriggerMutation.js` for detailed param contract.
 */
export const triggerSubscription = async params => {
  return await gqlTriggerSubscription(params)
}
