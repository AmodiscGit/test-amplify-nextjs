export const metaData = {
  obId: 'S48.SYS.FORMTEMPLATE',
  icon: 'tabler:template',
  taskbartip: 'Form Template',
  properties: [
    [
      {
        key: 'Tabs',
        type: 'TABS',
        controls: [
          {
            key: 'TEMPLATE',
            label: 'Template',
            controls: [
              {
                key: 'obId',
                readonly: true,
                type: 'STR',
                label: 'Template Id'
              },
              {
                key: 'template',
                type: 'JSON',
                defaultvalue: '[]',
                label: 'Template'
              }
            ]
          },
          {
            key: 'GENERAL',
            label: 'General',
            controls: [
              {
                key: 'templatename',
                type: 'STR',
                tooltip: ' ',
                defaultvalue: 'New Template',
                label: 'Template name',
                setname: true
              },
              {
                key: 'description',
                type: 'STR',
                defaultvalue: '',
                label: 'Description'
              }
            ]
          },
          {
            key: 'PERMS',
            label: 'Permissions',
            controls: [
              {
                key: 'forcereadonly',
                type: 'BOOL',
                label: 'Force read only',
                infotext: 'Forces all controls to render read only'
              },
              {
                key: 'updateperms',
                type: 'JSON',
                defaultvalue: '[]',
                label: 'Update perms',
                infotext:
                  'Update perms that will apply to the whole template. Making all fields read only if you do not have update perms'
              }
            ]
          }
        ]
      }
    ]
  ],
  actions: [],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: false,
  disableInvalidSave: false
}
