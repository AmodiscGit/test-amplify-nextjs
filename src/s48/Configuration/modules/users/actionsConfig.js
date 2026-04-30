export const actionConfig = [
  {
    tid: 'addUser',
    text: 'Add User',
    toolTip: 'This will create a new user',
    action: 'create',
    object: {
      nameSpace: 'S48.SYS.SECURITY.USERS.USER',
      parentId: 'NONE'
    }
    // perms: [
    //   { action: 'create', subject: 'S48.SYS.SECURITY.USERS.USER' },
    //   { action: 'manage', subject: 'All' },
    //   { action: 'create', subject: 'User' }
    // ]
  }
]
