import { transform } from 'lodash'
import { rows } from 'src/@fake-db/table/static-data'

export const metaData = {
  obId: 'S48.SYS.TICKET',
  icon: 'mingcute:ticket-line',
  taskbartip: 'Ticket',
  infocolor: 'error',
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
          { key: 'disableworkflows', type: 'BOOL', label: 'Disable Workflows', colsize: 6 },
          {
            key: 'disableedits',
            type: 'BOOL',
            label: 'Disable Edits',
            colsize: 6
          },
          {
            key: 'notes',
            type: 'STR',
            rows: 3,
            readonly: false,
            label: 'Notes',
            colsize: 12
          },
          {
            key: 'resolutionnotes',
            type: 'STR',
            rows: 3,
            readonly: false,
            label: 'Resolution',
            colsize: 12
          }
        ]
      }
    ]
  ],
  actions: [
    {
      action: 'create',
      namespace: 'S48.SYS.TASK',
      buttontext: 'Add Task',
      tooltip: null,
      color: null,
      object: {
        nameSpace: 'S48.SYS.TASK',
        objName: 'Task',
        parentId: '${parentId}'
      }
    },
    {
      action: 'transform',
      buttontext: 'Resolved',
      tooltip: null,
      color: 'success',
      nsvisibility: {
        'S48.SYS.TICKET': true,
        'S48.SYS.TICKET>>CLOSED': false
      },
      transform: {
        nameSpace: 'S48.SYS.TICKET>>CLOSED'
      },
      transformParent: {
        s48openticketcount: { decrement: 1, minValue: 0 }
      }
    },
    {
      action: 'transform',
      buttontext: 'Reopen',
      tooltip: null,
      color: 'success',
      nsvisibility: {
        'S48.SYS.TICKET': false,
        'S48.SYS.TICKET>>CLOSED': true
      },
      transform: {
        nameSpace: 'S48.SYS.TICKET'
      },
      transformParent: {
        s48openticketcount: { increment: 1, minValue: 0 }
      }
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
