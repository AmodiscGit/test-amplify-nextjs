//USERS MODULE
export const subNavConfig = [
  {
    tid: 'activeusers',
    name: 'Active Users',
    path: 'active',
    icon: 'uil:user-check',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.USERS.USER',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addUser']
  },
  { tid: 'divider1', type: 'divider', name: 'Roles' },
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
