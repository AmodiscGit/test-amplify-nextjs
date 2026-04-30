export const metaData = {
  obId: 'S48.SYS.NAV.NAVPLAN',
  icon: '',
  properties: [
    [
      {
        key: 'metdataccordion',
        type: 'ACCORDION',
        colsize: 12,
        controls: [
          {
            key: 'objName',
            type: 'STR',
            label: 'Name',
            setnme: true,
            colsize: 6,
            validation: { mandatory: { message: 'You must name the item' } }
          },
          { key: 'navpath', type: 'STR', label: 'Path', colsize: 4 },
          { key: 'description', type: 'STR', rows: 2, label: 'description', colsize: 12 },
          { key: 'icon', type: 'STR', label: 'Icon', colsize: 4 },
          { key: 'navjson', type: 'JSON', label: 'Nav JSON', colsize: 12 }
        ]
      }
    ]
  ],
  actions: [
    {
      action: 'create',
      namespace: 'S48.SYS.NAV.NAVITEM',
      buttontext: 'Add nav item',
      tooltip: null,
      color: null,
      object: {
        nameSpace: 'S48.SYS.NAV.NAVITEM',
        objName: 'Nav Item',
        parentId: '${parentId}'
      }
    }
  ],
  templates: [],
  permissions: [{ action: 'manage', subject: 'all' }],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
