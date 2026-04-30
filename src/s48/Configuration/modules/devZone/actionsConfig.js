export const actionConfig = [
  // DevZone actions
  {
    tid: 'addDevTask',
    text: 'Add New DevTask',
    toolTip: 'This will create a new dev task',
    action: 'create',
    object: {
      objName: 'New Dev Task',
      nameSpace: 'S48.SYS.DEV.TASK>>OPEN',
      parentId: 'S48.SYS.DEV.TASK.ROOT'
    }
  },
  {
    tid: 'addWorkflow',
    text: 'Add New workflow',
    toolTip: 'This will create a new Workflow',
    action: 'create',
    object: {
      objName: 'New workflow',
      nameSpace: 'S48.SYS.WF.ROOT'
    }
  },
  // Imported from modules/actionsConfig (inlined to satisfy strict format)
  {
    tid: 'addModule',
    text: 'Add New Module',
    toolTip: 'This will create a new Module',
    action: 'create',
    object: {
      objName: 'New module',
      nameSpace: 'S48.SYS.MODULE'
    }
  },
  // Imported from users/actionsConfig (inlined)
  {
    tid: 'addUser',
    text: 'Add User',
    toolTip: 'This will create a new user',
    action: 'create',
    object: {
      nameSpace: 'S48.SYS.SECURITY.USERS.USER',
      parentId: 'NONE'
    }
  },
  {
    tid: 'addUserTemplate',
    text: 'Add User Template',
    toolTip: 'This will create a new template',
    action: 'create',
    object: {
      nameSpace: 'S48.SYS.SECURITY.USERS.USERTEMPLATE',
      parentId: 'NONE'
    }
  },
  // Imported from roles/actionsConfig (inlined)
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
