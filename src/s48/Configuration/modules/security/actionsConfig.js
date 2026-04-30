export const actionConfig = [
  {
    tid: 'addUser',
    text: 'Add User',
    toolTip: 'This will create a new user',
    devNote: 'This lets us add a new user as an ephemeral object - which will then need registering',
    action: 'create',
    object: {
      nameSpace: 'S48.SYS.SECURITY.USERS.USER>>DRAFT',
      parentId: 'USERSPARENTROOT',
      registered: 'false'
    },
    perms: [{ action: 'create', subject: 'S48.SYS.SECURITY.USERS.USER' }]
  },
  {
    tid: 'addRole',
    text: 'Add Role',
    toolTip: 'This will create a new Role',
    action: 'create',
    object: {
      nameSpace: 'S48.SYS.SECURITY.ROLES.ROLE',
      parentId: 'ROLESPARENTROOT'
    },
    perms: [{ action: 'create', subject: 'S48.SYS.SECURITY.ROLES.ROLE' }]
  }
]
