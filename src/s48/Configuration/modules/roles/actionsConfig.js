export const actionConfig = [
  {
    tid: 'addRole',
    text: 'Add Role',
    toolTip: 'This will create a new role',
    action: 'create',
    object: {
      nameSpace: 'S48.SYS.SECURITY.ROLES.ROLE',
      parentId: 'NONE'
    },
    perms: [
      { action: 'create', subject: 'S48.SYS.SECURITY.ROLES.ROLE' },
      { action: 'manage', subject: 'All' },
      { action: 'create', subject: 'User' }
    ]
  }
]
