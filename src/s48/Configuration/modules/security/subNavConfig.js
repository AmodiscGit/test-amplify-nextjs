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
    badgeColor: 'success',
    tableColumns: 'standard',
    actions: ['addUser']
  },
  {
    tid: 'draftuser',
    name: 'Draft Users',
    path: 'active',
    icon: 'uil:user-check',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.USERS.USER>>DRAFT',
    showCount: true,
    contentArea: 'table',
    badgeColor: 'info',
    tableColumns: 'standard',
    actions: ['addUser']
  },
  {
    tid: 'inactive',
    name: 'Deactivated Users',
    path: 'active',
    icon: 'bxs:user-x',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.USERS.USER>>DEACTIVATED',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: []
  },
  {
    tid: 'activations',
    name: 'Activations',
    path: 'active',
    icon: 'mdi:timer-check-outline',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.USERS.USER>>ACTIVATION',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: []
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
