//USERS MODULE
export const subNavConfig = [
  {
    tid: 'activeroles',
    name: 'Active Roles',
    path: 'active',
    icon: 'mdi:folder-user-outline',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.ROLES.ROLE',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addRole']
  },
  {
    tid: 'inactiveroles',
    name: 'Inactive Roles',
    path: 'active',
    icon: 'mdi:folder-user-outline',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.ROLES.ROLE>>INACTIVE',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addRole']
  }
]
