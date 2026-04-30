export const subNavConfig = [
  {
    tid: 'devwip',
    name: 'WIP Tasks',
    path: 'active',
    icon: 'line-md:cog-loop',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.DEV.TASK>>WIP',
    badgeColor: 'success',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addDevTask']
  },
  {
    tid: 'devqueue',
    name: 'Task Queue',
    path: 'active',
    icon: 'line-md:uploading-loop',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.DEV.TASK>>QUEUE',
    badgeColor: 'info',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addDevTask']
  },
  {
    tid: 'devtasks',
    name: 'Task Backlog',
    path: 'active',
    icon: 'fluent-mdl2:backlog',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.DEV.TASK>>OPEN',
    badgeColor: 'primary',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addDevTask']
  },
  {
    tid: 'testing',
    name: 'Test',
    path: 'active',
    icon: 'tabler:test-pipe',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.DEV.TASK>>TEST',
    badgeColor: 'warning',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard'
  },
  {
    key: 'divider1',
    type: 'divider',
    name: 'Dev notes'
  },
  {
    tid: 'devstickys',
    name: 'Stickys',
    icon: 'nimbus:sticky-note',
    type: 'nameSpace',
    typeFilter: 'NAMESPACE',
    perms: [
      {
        action: 'update',
        subject: 'Developer'
      }
    ],
    stickys: {
      parentId: 'DEVZONE'
    },
    showCount: false,
    contentArea: 'admincontrol',
    customControl: 'StickyNotes',
    hideSearch: true,
    hidePath: true
  },
  {
    tid: 'devstickyideas',
    name: 'Sticky Ideas',
    icon: 'akar-icons:light-bulb',
    type: 'nameSpace',
    typeFilter: 'NAMESPACE',
    perms: [
      {
        action: 'update',
        subject: 'Developer'
      }
    ],
    stickys: {
      parentId: 'DEVZONEIDEAS'
    },
    showCount: false,
    contentArea: 'admincontrol',
    customControl: 'StickyNotes',
    hideSearch: true,
    hidePath: true
  },
  {
    tid: 'devstickydatastructure',
    name: 'Data Structures',
    icon: 'mingcute:classify-add-2-fill',
    type: 'nameSpace',
    typeFilter: 'NAMESPACE',
    perms: [
      {
        action: 'update',
        subject: 'Developer'
      }
    ],
    stickys: {
      parentId: 'DEVZONEDATASTRUCTURES'
    },
    showCount: false,
    contentArea: 'admincontrol',
    customControl: 'StickyNotes',
    hideSearch: true,
    hidePath: true
  },
  {
    key: 'divider1',
    type: 'divider',
    name: 'Other task statuses'
  },
  {
    tid: 'devtickets',
    name: 'Hold Tasks',
    path: 'active',
    icon: 'line-md:pause',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.DEV.TASK>>HOLD',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addDevTask']
  },
  {
    tid: 'devticketsresolved',
    name: 'Complete Tasks',
    path: 'active',
    icon: 'line-md:check-list-3-twotone',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.DEV.TASK>>CLOSED',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: ['addDevTask']
  },
  {
    key: 'divider1',
    type: 'divider',
    name: 'System Modules and Metadata'
  },
  {
    tid: 'sysmodules',
    name: 'Modules',
    path: 'live',
    default: true,
    icon: 'tabler:package',
    listType: 'nameSpaceLists',
    primaryKey: 'S48.SYS.MODULE',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'modulesStandard',
    processingText: 'Loading active modules...',
    actions: ['addModule']
  },
  {
    tid: 'activemetadata',
    name: 'Active Metadata',
    path: 'active',
    icon: 'ph:code-fill',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.METADATA',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    actions: []
  },
  {
    tid: 'sysworkflows',
    name: 'Active Workflows',
    path: 'live',
    default: true,
    icon: 'fluent:flowchart-16-regular',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.WF.ROOT',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'standard',
    badgeColor: 'success',
    windowWidth: 80,
    processingText: 'Loading workflows...',
    actions: ['addWorkflow']
  },
  { tid: 'divideruyser', type: 'divider', name: 'Users' },
  {
    tid: 'activeusers',
    name: 'Active Users',
    path: 'active',
    icon: 'uil:user-check',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.USERS.USER',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'usersStandard',
    actions: ['addUser']
  },
  {
    tid: 'userTemplates',
    name: 'User Templates',
    path: 'active',
    icon: 'mdi:file-user',
    helpText: 'Templates must used when creating new users to predefine settings, roles and permissions',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.USERS.USERTEMPLATE',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'usersStandard',
    actions: ['addUserTemplate']
  },
  { tid: 'diviederoles', type: 'divider', name: 'Roles' },
  {
    tid: 'activeroles',
    name: 'Active Roles',
    path: 'active',
    icon: 'mdi:folder-user-outline',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.SECURITY.ROLES.ROLE',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'rolesStandard',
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
    tableColumns: 'rolesStandard',
    actions: ['addRole']
  }
]
