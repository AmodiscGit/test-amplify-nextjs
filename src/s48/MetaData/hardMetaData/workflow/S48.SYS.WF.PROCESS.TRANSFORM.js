import { rows } from 'src/@fake-db/table/static-data'

export const metaData = {
  obId: 'S48.SYS.WF.PROCESS.TRANSFORM',
  icon: 'game-icons:transform',
  taskbartip: 'DATA TRANSFORM PROCESS',
  childLimit: 1,
  properties: [
    [
      {
        key: 'TABS',
        type: 'TABS',
        controls: [
          {
            key: 'TABPROPERTIES',
            label: 'General',
            controls: [
              {
                key: 'PROPERTIESCARD',
                type: 'CARD',
                controls: [
                  {
                    key: 'name',
                    type: 'STR',
                    label: 'Name',
                    setname: true
                  },
                  {
                    key: 'datatransformin',
                    type: 'JSON',
                    label: 'Transform',
                    tooltip: ''
                  }
                ]
              }
            ]
          },
          {
            key: 'TABDEV',
            label: 'Dev',
            controls: [
              {
                key: 'DEVCARD',
                type: 'CARD',
                controls: [
                  {
                    key: 'notes',
                    type: 'STR',
                    label: 'Notes',
                    rows: 4
                  }
                ]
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
  disableSave: 'false',
  disableInvalidSave: 'false'
}
