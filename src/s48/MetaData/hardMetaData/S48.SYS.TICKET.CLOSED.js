export const metaData = {
  obId: 'S48.TICKET',
  icon: 'mingcute:ticket-line',
  taskbartip: 'Ticket',
  properties: [
    [
      {
        key: 'TICKETHEADER',
        type: 'TICKETHEADER'
      },
      {
        key: 'TICKETCARD',
        type: 'CARD',
        label: 'Default',
        colsize: 12,
        controls: [
          {
            key: 'objName',
            readonly: true,
            type: 'STR',
            label: 'Ref',
            colsize: 2
          },
          {
            key: 'REFROUTE',
            type: 'OBJREF',
            label: 'Ticket raised for...',
            style: {
              backgroundColor: 'primary.main',
              backgroundColorOpacity: 0.1
            },
            colsize: 10,
            lookup: {
              showpopup: true,
              type: 'parentId',
              lookupKey: 'objName'
            }
          },
          {
            key: 'siloA',
            type: 'STR',
            readonly: true,
            label: 'Category',
            colsize: 6
          },
          {
            key: 'siloB',
            type: 'STR',
            readonly: true,
            label: 'Sub category',
            colsize: 6
          },
          {
            key: 'notes',
            type: 'STR',
            rows: 3,
            readonly: false,
            label: 'Notes',
            colsize: 12
          }
        ]
      }
    ]
  ],
  actions: [
    {
      action: 'transform',
      buttontext: 'Reopen',
      tooltip: null,
      variant: 'outlined',
      color: 'warning',
      transform: {
        nameSpace: 'S48.SYS.TICKET'
      },
      transformParent: {
        s48openticketcount: { increment: 1 }
      }
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
