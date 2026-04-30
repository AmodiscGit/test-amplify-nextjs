export const metaData = {
  obId: 'S48.SYS.SECURITY.USERS.USER',
  icon: 'mdi:user-box',
  taskbartip: 'USER',
  properties: [
    [
      {
        key: 'DRAFTUSERINFOALERT',
        type: 'ALERT',
        label: 'Create the user here then register to enable the user to access the system',
        nsVisibility: ['S48.SYS.SECURITY.USERS.USER>>DRAFT'],
        style: { marginBottom: '5px' }
      },

      {
        key: 'USERHEADER',
        type: 'CARD',
        colsize: 12,
        absoluteTop: '0px',
        style: {
          height: '190px',
          boxShadow: '0px 4px 20px rgba(0,0,0,0.12)'
        },
        controls: [
          {
            key: 'email',
            type: 'EMAIL',
            label: 'Email',
            setname: true,
            colsize: 3,
            validation: {
              mandatory: {
                message: 'You must enter an email address'
              }
            }
          },
          {
            key: 'lastname',
            type: 'STR',
            label: 'Last name',
            colsize: 3,
            validation: {
              mandatory: {
                message: 'You must enter a module name'
              }
            },
            valuesDisable: [{ key: 'email', value: '', condition: 'NOT_EXISTS' }]
          },
          {
            key: 'firstname',
            type: 'STR',
            label: 'First Name',
            colsize: 3,
            validation: {
              mandatory: {
                message: 'You must enter a first name'
              }
            },
            valuesDisable: [{ key: 'email', value: '', condition: 'NOT_EXISTS' }]
          },
          {
            key: 'EMAILINFOALERT',
            type: 'ALERT',
            severity: 'warning',
            label: 'You need a valid email to create a user',
            nsVisibility: ['S48.SYS.SECURITY.USERS.USER>>DRAFT'],
            valuesVisibility: [{ key: 'email', value: '', condition: 'NOT_EXISTS' }]
          },
          {
            key: 'description',
            type: 'STR',
            label: 'Description',
            colsize: 12
          }
        ]
      },
      {
        key: 'USERTABS',
        type: 'TABS',
        colsize: 12,
        controls: [
          {
            key: 'ROLETAB',
            label: 'Roles',
            autoCard: false,
            controls: [{ key: 'USERROLELIST', type: 'USERROLELIST', colsize: 12 }]
          },
          { key: 'HISTORYTAB', label: 'History', controls: [] }
        ]
      }
    ]
  ],
  actions: [
    {
      text: 'Register User',
      action: 'seedRegisterUser',
      color: 'warning',
      saveMode: false,
      readMode: true,
      save: true,
      requiresvalid: true,
      userSeedParams: {
        obId: '${obId}',
        seedNsChange: 'S48.SYS.SECURITY.USERS.USER>>ACTIVATION',
        parentId: '${parentId}'
      },
      nsvisibility: {
        'S48.SYS.SECURITY.USERS.USER>>DRAFT': true
      },
      processingMessage: 'Registering user, please wait...',
      perms: [{ action: 'create', subject: 'S48.SYS.SECURITY.USERS.USER' }],
      showDialog: true,
      dialogtext: 'Are you sure you want to register the user? This will make the user active and available for login.'
    },
    {
      text: 'Reactivate',
      action: 'transform',
      color: 'warning',
      saveMode: false,
      readMode: true,
      save: true,
      closeDraw: true,
      transform: {
        nameSpace: 'S48.SYS.SECURITY.USERS.USER'
      },
      nsvisibility: {
        'S48.SYS.SECURITY.USERS.USER>>DEACTIVATED': true
      },
      processingMessage: 'Disabling user, please wait...',
      perms: [],
      showDialog: true,
      dialogtext: 'Are you sure you want to deactivate this user'
    },
    {
      text: 'Make inactive',
      action: 'transform',
      color: 'error',
      saveMode: false,
      readMode: true,
      save: true,
      closeDraw: true,
      transform: {
        nameSpace: 'S48.SYS.SECURITY.USERS.USER>>DEACTIVATED'
      },
      nsvisibility: {
        'S48.SYS.SECURITY.USERS.USER': true
      },
      processingMessage: 'Disabling user, please wait...',
      perms: [],
      showDialog: true,
      dialogtext: 'Are you sure you want to deactivate this user'
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
