export const subNavConfig = [
  {
    tid: 'activetemplatessubnav',
    name: 'Active Templates',
    path: 'live',
    default: true,
    icon: 'material-symbols:person-cancel-outline-rounded',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.FORMTEMPLATE',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addTemplate']
  },
  {
    tid: 'drafttemplatessubnav',
    name: 'Drafts',
    path: 'drafts',
    icon: 'material-symbols:person-cancel-outline-rounded',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.FORMTEMPLATE|DRAFT',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addTemplate']
  },
  ,
  {
    tid: 'inactivetemplatessubnav',
    name: 'Inactive templates',
    path: 'inactive',
    icon: 'material-symbols:person-cancel-outline-rounded',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.FORMTEMPLATE|INACTIVE',
    showcount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: []
  }
]
