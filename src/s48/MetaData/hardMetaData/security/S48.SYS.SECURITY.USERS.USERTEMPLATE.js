export const metaData = {
  obId: 'S48.SYS.SECURITY.USERS.USERTEMPLATE',
  icon: 'mdi:file-user',
  taskbartip: 'USER TEMPLATE',
  windowwidth: 1200,
  properties: [
    [
      {
        key: 'USERTEMPLATREALERT',
        type: 'ALERT',
        label: 'Use user templates to define the creation of users',
        nsVisibility: ['S48.SYS.SECURITY.USERS.USERTEMPLATE'],
        style: { marginBottom: '5px' }
      },
      {
        key: 'USERHEADER',
        type: 'CARD',
        colsize: 12,
        absoluteTop: '0px',
        showMaximize: false,
        style: {
          height: '300px',
          boxShadow: '0px 4px 20px rgba(0,0,0,0.12)'
        },
        controls: [
          {
            key: 'templatename',
            type: 'STR',
            label: 'Template name',
            setname: true,
            colsize: 3,
            validation: {
              mandatory: {
                message: 'You must enter a template name'
              }
            }
          },
          {
            key: 'allowedhosts',
            type: 'STR',
            label: 'Allowed Hosts (comma separated)',
            colsize: 5
          },
          {
            key: 'workflowid',
            type: 'STR',
            label: 'Run workflow on registration',
            colsize: 4
          },
          {
            key: 'allowedemails',
            type: 'STR',
            label: 'Allowed Emails (comma separated)',
            colsize: 12
          },
          {
            key: 'addtocognitogroups',
            type: 'STR',
            label: 'Add to Cognito Groups (comma separated)',
            colsize: 12
          },
          {
            key: 'ipwhitelist',
            type: 'STR',
            label: 'IP Whitelist (comma separated)',
            colsize: 12
          },
          {
            key: 'ipblacklist',
            type: 'STR',
            label: 'IP Blacklist (comma separated)',
            colsize: 12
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
        key: 'ROLESCARD',
        type: 'CARD',
        controls: [
          {
            key: 'applyroles',
            type: 'JSON',
            label: 'Roles to apply',
            colsize: 12
          }
        ]
      },
      {
        key: 'USERSCARD',
        type: 'CARD',
        controls: [
          { key: 'USERSHOLDALERT', type: 'ALERT', label: 'Users created from this template will be listed here' }
        ]
      }
    ]
  ],
  actions: [],
  templates: [],
  permissions: [
    { action: 'read', subject: 's48UserTemplates' },
    { action: 'update', subject: 's48UserTemplates' },
    { action: 'create', subject: 's48UserTemplates' },
    { action: 'manage', subject: 'All' }
  ],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
