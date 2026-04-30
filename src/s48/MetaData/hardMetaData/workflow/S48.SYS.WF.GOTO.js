export const metaData = {
  obId: 'S48.SYS.WF.GOTO',
  icon: 'line-md:rotate-90',
  taskbartip: 'GOTO',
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
            key: 'goto',
            type: 'STR',
            defaultvalue: '',
            label: 'Name',
            setname: true
          },
          {
            key: 'gotonode',
            type: 'STR',
            defaultvalue: '',
            label: 'Target Node'
          },
          {
            key: 'description',
            type: 'STR',
            defaultvalue: 'Description of the workflow',
            label: 'description'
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
