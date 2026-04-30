export const metaData = {
  obId: 'S48.SYS.SECURITY.ROLES.ROLE',
  icon: 'mdi:folder-user-outline',
  taskbartip: 'ROLE',
  properties: [
    [
      {
        key: 'ROLES',
        type: 'CARD',
        colsize: 12,
        absoluteTop: '0px',
        style: {
          height: '100px',
          boxShadow: '0px 4px 20px rgba(0,0,0,0.12)'
        },
        controls: [
          {
            key: 'objName',
            type: 'STR',
            label: 'Role Name',
            colsize: 3,
            validation: {
              mandatory: {
                message: 'You must enter a role name'
              }
            }
          },
          {
            key: 'description',
            type: 'STR',
            label: 'Description',
            colsize: 9
          }
        ]
      },
      {
        key: 'ROLETABS',
        type: 'TABS',
        colsize: 12,
        controls: [
          {
            key: 'ABILITES',
            label: 'Abilities',
            autoCard: false,
            controls: [{ key: 'ABOILITIESEDITOR', type: 'ABILITIESEDITOR' }]
          },
          { key: 'USERTAB', label: 'Users', controls: [] },
          { key: 'HISTORYTAB', label: 'History', controls: [] }
        ]
      }
    ]
  ],
  actions: [
    {
      text: 'Make inactive',
      action: 'transform',
      color: 'warning',
      saveMode: false,
      readMode: true,
      save: true,
      closeDraw: true,
      transform: {
        nameSpace: 'S48.SYS.SECURITY.ROLES.ROLE>>DEACTIVATED'
      },
      perms: [],
      showDialog: true,
      dialogtext: 'Are you sure you want to deactivate this role'
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
