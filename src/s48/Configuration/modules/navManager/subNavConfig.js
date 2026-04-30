export const subNavConfig = [
  {
    name: 'Active',
    path: 'live',
    default: true,
    icon: 'tabler:package',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.NAV.NAVPLAN',
    showcount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    processingText: 'Loading active navs...',
    actions: ['addNav']
  },
  {
    name: 'Inactive',
    path: 'inactive',
    processingText: 'Loading inactive  navs...',
    default: true,
    icon: 'tabler:package-off',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.NAV.NAVPLAN|INACTIVE',
    showcount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: []
  }
]
