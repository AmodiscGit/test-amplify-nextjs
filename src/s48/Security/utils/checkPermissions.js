// Moved from Admin s48Security to shared Security utils
// this is our own implementation of the abilities

export const hasPermission = (user, objectPerms, action, objectNamespace = null, fullCheck = false) => {
  if (!user?.abilities) {
    // eslint-disable-next-line no-console
    console.log('Update permission denied.. no user abilities')
    return false
  }

  const lowerActiontoTest = action.toLowerCase()
  const userAbilities = user.abilities.filter(abil => abil.action.toLowerCase() === lowerActiontoTest)
  const objectPermsFiltered = objectPerms.filter(abil => abil.action.toLowerCase() === lowerActiontoTest)

  let lowerObjectNamespace = null
  try {
    if (objectNamespace) lowerObjectNamespace = objectNamespace.toLowerCase()
  } catch (error) {
    // swallow
  }

  const userSubject = `user|${String(user.id).toLowerCase()}`

  if (fullCheck === true) {
    const hasManageAllPermission = userAbilities.some(
      ability => ability.action.toLowerCase() === 'manage' && ability.subject.toLowerCase() === 'all'
    )
    if (hasManageAllPermission) return true
  }

  if (objectNamespace) {
    const hasUserNamespacePermission = userAbilities.some(ability => {
      const lowerSubject = ability.subject.toLowerCase()
      return (
        lowerSubject === lowerObjectNamespace ||
        lowerSubject === '*' ||
        lowerSubject === userSubject ||
        (lowerSubject.endsWith('*') && lowerObjectNamespace?.startsWith(lowerSubject.slice(0, -1)))
      )
    })
    if (hasUserNamespacePermission) return true
  }

  const directPermMatches = objectPermsFiltered.filter(obPerm =>
    userAbilities.some(
      userAbil =>
        obPerm.action === userAbil.action && (obPerm.subject === userAbil.subject || obPerm.subject === userSubject)
    )
  )

  if (directPermMatches.length) {
    return {
      canUpdate: true,
      enablingPerms: directPermMatches
    }
  } else {
    return {
      canUpdate: false,
      enablingPerms: []
    }
  }
}
