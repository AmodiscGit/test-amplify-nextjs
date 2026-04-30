export const subNavConfig = [
  {
    tid: 'activetemplatechunk',
    name: 'Active Chunks',
    path: 'live',
    default: true,
    icon: 'material-symbols:person-cancel-outline-rounded',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.FORMTEMPLATECHUNK',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addTemplateChunk']
  },
  {
    tid: 'drafttemplatechunk',
    name: 'Drafts',
    path: 'drafts',
    icon: 'material-symbols:person-cancel-outline-rounded',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.FORMTEMPLATECHUNK|DRAFT',
    showcount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addTemplateChunk']
  },
  ,
  {
    tid: 'drafttemplatechunk',
    name: 'Inactive templates',
    path: 'inactive',
    icon: 'material-symbols:person-cancel-outline-rounded',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.FORMTEMPLATECHUNK|INACTIVE',
    showcount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: []
  }
]
