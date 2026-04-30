export const subNavConfig = [
  {
    tid: 'activetemplatessubnav',
    name: 'Active Templates',
    path: 'live',
    default: true,
    icon: 'mdi:file-document',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.PDFTEMPLATE',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addTemplate']
  },
  {
    tid: 'drafttemplatessubnav',
    name: 'Drafts',
    path: 'drafts',
    icon: 'line-md:document-code-twotone',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.PDFTEMPLATE>>DRAFT',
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
    icon: 'ion:document-lock-outline',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.PDFTEMPLATE>>DISABLED',
    showcount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: []
  }
]
