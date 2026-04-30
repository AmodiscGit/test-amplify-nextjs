export const actionConfig = [
  {
    tid: 'addNav',
    text: 'Add Nav Plan',
    toolTip: 'This will create a new navigation structure',
    action: 'create',
    object: {
      objName: 'New nav',
      nameSpace: 'S48.SYS.NAV.NAVPLAN'
    },
    perms: [
      { action: 'create', subject: 'S48.SYS.NAV.NAVPLAN' },
      { action: 'manage', subject: 'All' }
    ]
  }
]
