// Centralized selectors for security store user and abilities

export const selectCurrentUser = state => state.securityStore?.user ?? null
export const selectAbilitiesArray = state => state.securityStore?.abilitiesArray ?? []

export const selectHasManageAll = state => {
  const abils = selectAbilitiesArray(state)
  return abils.some(a => String(a.action).toLowerCase() === 'manage' && String(a.subject).toLowerCase() === 'all')
}
