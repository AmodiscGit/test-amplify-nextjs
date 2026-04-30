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
            colsize: 11,
            validation: { mandatory: { message: 'You must name the item' } }
          },
          { key: 'order', type: 'STR', rows: 2, label: 'Order', colsize: 1 },
          { key: 'description', type: 'STR', rows: 2, label: 'description', colsize: 12 },
          { key: 'isgrouped', type: 'BOOL', label: 'Is grouped', colsize: 4 },
          { key: 'groupname', type: 'STR', label: 'Group name', colsize: 4 },
          { key: 'icon', type: 'STR', label: 'Icon', colsize: 4 },
          {
            key: 'SUBNAVCHILDREN',
            type: 'CHILDLIST',
            label: 'Nav Items',
            colsize: 12,
            columns: [
              {
                col: 'editButton'
              },
              {
                field: 'Name',
                headerName: 'Name'
              },
              {
                field: 'path',
                headerName: 'Path'
              },
              {
                field: 'notes',
                headerName: 'Notes'
              },
              {
                col: 'editor'
              },
              {
                col: 'updatedAt'
              }
            ],
            filter: {}
          }
        ]
      }
    ]
  ],
  actions: [
    {
      action: 'createchild',
      openModal: true,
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
