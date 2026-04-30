// Security-related GraphQL aggregators with simple names
import { gqlGetAuthenticatedUserAbilities } from './query/getAuthUserAbilities'
import { gqlSeedUserRegistration } from './mutations/seedUserRegistration'
import { gqlSecurityCompleteRegistration } from './mutations/securityCompleteRegistration'

export const getAbilities = async ({ bypassCache, resetCache } = {}) => {
  return await gqlGetAuthenticatedUserAbilities({ bypassCache, resetCache })
}

export const seedUserRegistration = async ({
  obId,
  seedNsChange,
  parentId,
  group,
  archiveSeed = false,
  wrap = true
}) => {
  if (!obId || !parentId) {
    throw new Error('seedUserRegistration requires obId and parentId to be set')
  }
  return await gqlSeedUserRegistration({ obId, seedNsChange, parentId, group, archiveSeed, wrap })
}

export const completeRegistration = async params => {
  return await gqlSecurityCompleteRegistration(params)
}
