export const subNavConfig = [
  {
    tid: 'sysmodules',
    name: 'Active',
    path: 'live',
    default: true,
    icon: 'tabler:package',
    listType: 'nameSpaceLists',
    primaryKey: 'S48.SYS.MODULE',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    badgeColor: 'success',
    processingText: 'Loading active modules...',
    actions: ['addModule']
  },
  {
    tid: 'sysinactivemodules',
    name: 'Inactive',
    path: 'inactive',
    default: true,
    icon: 'tabler:package-off',
    listType: 'nameSpaceLists',
    primaryKey: 'S48.SYS.MODULE>>INACTIVE',
    showCount: true,
    badgeColor: 'warning',
    contentArea: 'table',
    tableColumns: 'standard',
    actions: []
  }
]
