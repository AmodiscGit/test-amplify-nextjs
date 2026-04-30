import useSecurityBase from 'src/s48/Hooks/useSecurity'
import useAdminSecurity from 'src/s48/Hooks/useAdminSecurity'

// Backward-compatible wrapper returning the previous shape with guiPerms/dataPerms
export const useSecurity = () => {
  const base = useSecurityBase()
  const admin = useAdminSecurity()

  const dataPerms = {
    canDevData: () => admin.canDevData()
  }

  const guiPerms = {
    canExecuteAction: base.canExecuteAction,
    canViewObjectPerms: admin.canViewObjectPerms,
    canViewObjectHistory: admin.canViewObjectHistory,
    canChat: admin.canChat,
    canViewRolesGUI: admin.canViewRolesGUI,
    canViewUsers: admin.canViewUsers
  }

  return {
    can: base.can,
    canAnyOrAll: base.canAnyOrAll,
    dataPerms,
    guiPerms,
    isUber: base.isUber
  }
}

export default useSecurity

export { default as useAdminSecurity } from 'src/s48/Hooks/useAdminSecurity'
