export const metaData = {
  obId: 'S48.SYS.WF.CLIPBOARD',
  icon: 'gridicons:clipboard',
  taskbartip: 'CLIPBOARD',
  childLimit: 0,
  windowwidth: 900,
  windowheight: 600,
  properties: [
    [
      {
        key: 'gotoaccordion',
        type: 'CARD',
        controls: [
          {
            key: 'name',
            type: 'STR',
            defaultvalue: '',
            label: 'Name',
            setname: true
          },
          {
            key: 'notes',
            type: 'STR',
            label: 'Notes'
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
