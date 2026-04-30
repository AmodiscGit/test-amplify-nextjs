import { useContext } from 'react'
import useSecurity from './useSecurity'
import { AbilityContext } from 'src/s48/Security/AbilityContext'

export const useAdminSecurity = () => {
  const base = useSecurity()
  const ability = useContext(AbilityContext)

  const canViewObjectPerms = () => base.isUber || !!ability?.can('update', 'ObjectPerms')
  const canViewObjectHistory = () => base.isUber || !!ability?.can('read', 'ObjectHistory')
  const canChat = () => base.isUber || !!ability?.can('use', 'Chat')
  const canViewRolesGUI = () => base.isUber || !!ability?.can('read', 'RolesGUI')
  const canViewUsers = () => !!ability?.can('read', 'UsersGUI')
  const canDevData = () => !!ability?.can('update', 'DevData') || base.isUber

  return {
    ...base,
    canViewObjectPerms,
    canViewObjectHistory,
    canChat,
    canViewRolesGUI,
    canViewUsers,
    canDevData
  }
}

export default useAdminSecurity
