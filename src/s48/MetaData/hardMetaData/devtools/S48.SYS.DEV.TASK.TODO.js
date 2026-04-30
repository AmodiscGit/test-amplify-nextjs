export const metaData = {
  obId: 'S48.SYS.DEV.TASK.TODO',
  icon: 'ix:add-task',
  moduleurl: '/sy/devzone/',
  windowwidth: 1400,
  taskbartip: 'DEV TODO',
  properties: [
    [
      {
        key: 'HEADERCARD',
        type: 'CARD',
        absoluteTop: '10px',
        colsize: 12,
        style: {
          boxShadow: '0px 4px 20px rgba(0,0,0,0.12)',
          marginBottom: '20px'
        },
        controls: [
          {
            key: 'objName',
            type: 'STR',
            readonly: false,
            label: 'Name',
            colsize: 4
          },
          {
            key: 'effort',
            type: 'NUM',

            readonly: false,
            label: 'Effort',
            colsize: 3
          },
          {
            key: 'efforttype',
            type: 'LOOKUP',
            lookup: {
              options: [
                { value: 'hours', label: 'Hours' },
                { value: 'days', label: 'Days' },
                { value: 'weeks', label: 'Weeks' }
              ]
            },
            readonly: false,
            label: 'Effort type',
            colsize: 3
          }
        ]
      },

      {
        key: 'CONTENTTABS',
        type: 'TABS',

        colsize: 12,
        controls: [
          {
            key: 'NOTESTAB',
            label: 'Notes',
            style: { marginTop: '20px' },
            controls: [
              {
                key: 'notes',
                type: 'STR',
                rows: 20,
                readonly: false,
                label: 'Notes',
                colsize: 12
              }
            ]
          },
          {
            key: 'RESOLUTIONTAB',
            label: 'Resolution',
            controls: [
              {
                key: 'resolutionnotes',
                type: 'STR',
                rows: 20,
                readonly: false,
                label: 'Resolution',
                colsize: 12
              }
            ]
          },
          {
            key: 'FILESTAB',
            label: 'FILES',
            controls: [
              {
                key: 'devtaskfiles',
                type: 'FILES'
              }
            ]
          },
          {
            key: 'TIMETAB',
            label: 'Time sheet',
            style: { marginTop: '20px' },
            controls: []
          }
        ]
      }
    ]
  ],
  actions: [
    {
      action: 'transform',
      buttontext: 'Start task',
      tooltip: null,
      color: 'primary',
      variant: 'outlined',
      nsvisibility: {
        'S48.SYS.DEV.TASK.TODO>>WIP': false,
        'S48.SYS.DEV.TASK.TODO>>OPEN': true,
        'S48.SYS.DEV.TASK.TODO>>CLOSED': false,
        'S48.SYS.DEV.TASK.TODO>>HOLD': false
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK.TODO>>WIP'
      },
      transformParentX: {
        s48openticketcount: { decrement: 1, minValue: 0 }
      }
    },
    {
      action: 'transform',
      buttontext: 'Stop task',
      tooltip: null,
      color: 'info',
      variant: 'outlined',
      nsvisibility: {
        'S48.SYS.DEV.TASK.TODO>>WIP': true,
        'S48.SYS.DEV.TASK.TODO>>OPEN': true,
        'S48.SYS.DEV.TASK.TODO>>QUEUE': false,
        'S48.SYS.DEV.TASK.TODO>>CLOSED': false,
        'S48.SYS.DEV.TASK.TODO>>HOLD': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK.TODO>>OPEN'
      },
      transformParentX: {
        s48openticketcount: { decrement: 1, minValue: 0 }
      }
    },
    {
      action: 'transform',
      buttontext: 'Hold task',
      tooltip: null,
      closeWindow: true,
      color: 'info',
      nsvisibility: {
        'S48.SYS.DEV.TASK.TODO>>WIP': true,
        'S48.SYS.DEV.TASK.TODO>>OPEN': true,
        'S48.SYS.DEV.TASK.TODO>>CLOSED': true,
        'S48.SYS.DEV.TASK.TODO>>HOLD': false,
        'S48.SYS.DEV.TASK.TODO>>QUEUE': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK.TODO>>HOLD'
      },
      transformParentX: {
        s48openticketcount: { increment: 1, minValue: 0 }
      }
    },

    {
      action: 'transform',
      buttontext: 'Complete',
      tooltip: null,
      color: 'success',
      closeWindow: true,
      nsvisibility: {
        'S48.SYS.DEV.TASK.TODO>>WIP': true,
        'S48.SYS.DEV.TASK.TODO>>OPEN': true,
        'S48.SYS.DEV.TASK.TODO>>CLOSED': false,
        'S48.SYS.DEV.TASK.TODO>>HOLD': true,
        'S48.SYS.DEV.TASK.TODO>>QUEUE': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK.TODO>>CLOSED'
      },
      transformParentX: {
        s48openticketcount: { decrement: 1, minValue: 0 }
      }
    },
    {
      action: 'transform',
      buttontext: 'Reopen',
      tooltip: null,
      color: 'warning',
      nsvisibility: {
        'S48.SYS.DEV.TASK.TODO>>WIP': false,
        'S48.SYS.DEV.TASK.TODO>>OPEN': false,
        'S48.SYS.DEV.TASK.TODO>>CLOSED': true,
        'S48.SYS.DEV.TASK.TODO>>HOLD': true,
        'S48.SYS.DEV.TASK.TODO>>QUEUE': false
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK.TODO>>OPEN'
      },
      transformParentX: {
        s48openticketcount: { increment: 1, minValue: 0 }
      }
    },

    {
      action: 'transform',
      buttontext: 'Delete',
      tooltip: null,
      closeWindow: true,
      color: 'error',
      nsvisibility: {
        'S48.SYS.DEV.TASK.TODO>>WIP': false,
        'S48.SYS.DEV.TASK.TODO>>OPEN': false,
        'S48.SYS.DEV.TASK.TODO>>CLOSED': false,
        'S48.SYS.DEV.TASK.TODO>>HOLD': true,
        'S48.SYS.DEV.TASK.TODO>>QUEUE': false
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK.TODO>>DELETED'
      },
      transformParentX: {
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
