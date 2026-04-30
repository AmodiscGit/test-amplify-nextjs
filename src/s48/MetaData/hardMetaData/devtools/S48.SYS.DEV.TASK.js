export const metaData = {
  obId: 'S48.SYS.DEV.TASK',
  icon: 'ix:add-task',
  moduleurl: '/sy/devzone/',
  windowwidth: 1400,
  taskbartip: 'DEV TASK',
  properties: [
    [
      {
        key: 'HEADERCARD',
        type: 'CARD',
        absoluteTop: '0px',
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
            key: 'siloA',
            type: 'LOOKUP',
            readonly: false,
            lookup: {
              options: [
                { value: 'FEATURE', label: 'Feature' },
                { value: 'CHANGE', label: 'Change' },
                { value: 'BUG', label: 'Bug' },
                { value: 'TASK', label: 'Task' },
                { value: 'IMPROVEMENT', label: 'Improvement' },
                { value: 'DATA', label: 'Data' },
                { value: 'DATA ENTRY', label: 'Data Entry' },
                { value: 'TESTING', label: 'Test' }
              ]
            },
            label: 'Category',
            colsize: 3
          },
          {
            key: 'siloB',
            type: 'STR',
            readonly: false,
            label: 'Sub category',
            colsize: 3
          },
          {
            key: 'siloC',
            type: 'LOOKUP',
            lookup: {
              options: [
                { value: '0-essential', label: 'Essential' },
                { value: '1-high', label: 'High' },
                { value: '2-medium', label: 'Medium' },
                { value: '3-low', label: 'Low' },
                { value: '4-nice', label: 'Nice to have' }
              ]
            },
            readonly: false,
            label: 'Urgency',
            colsize: 2
          },
          {
            key: 'targetweek',
            type: 'STR',
            label: 'Target week',
            colsize: 4
          },
          {
            key: 'objecttype',
            type: 'OBJLOOKUP',

            lookup: {
              showpop: false,
              nameSpace: 'S48.SYS.METADATA',
              optionLabel: 'objName',
              optionValue: 'obId'
            },
            readonly: false,
            label: 'Object type',
            colsize: 4
          },
          {
            key: 'url',
            type: 'STR',

            readonly: false,
            label: 'URL',
            colsize: 4
          },
          {
            key: 'location',
            type: 'STR',

            readonly: false,
            label: 'Location',
            colsize: 6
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
            key: 'TODOTAB',
            label: 'Todo',
            style: { marginTop: '20px' },
            controls: [
              {
                key: 'todo',
                type: 'STR',
                multiline: true,
                readonly: false,
                colsize: 12
              }
            ]
          },

          {
            key: 'NOTESTAB',
            label: 'Notes',
            style: { marginTop: '20px' },
            controls: [
              {
                key: 'notes',
                type: 'STR',
                multiline: true,
                readonly: false,
                label: 'Notes',
                colsize: 12
              }
            ]
          },
          {
            key: 'DEPENDENCIESTAB',
            label: 'Dependencies',
            style: { marginTop: '20px' },
            controls: [
              {
                key: 'dependencies',
                type: 'STR',
                rows: 20,
                readonly: false,
                label: 'dependencies',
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
        'S48.SYS.DEV.TASK>>OPEN': true,
        'S48.SYS.DEV.TASK>>QUEUE': true,
        'S48.SYS.DEV.TASK>>TEST': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK>>WIP'
      },
      transformParentX: {
        s48openticketcount: { decrement: 1, minValue: 0 }
      }
    },
    {
      action: 'transform',
      buttontext: 'Queue task',
      tooltip: null,
      color: 'info',
      variant: 'outlined',
      nsvisibility: {
        'S48.SYS.DEV.TASK>>WIP': true,
        'S48.SYS.DEV.TASK>>OPEN': true,
        'S48.SYS.DEV.TASK>>HOLD': true,
        'S48.SYS.DEV.TASK>>TEST': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK>>QUEUE'
      },
      transformParentX: {
        s48openticketcount: { decrement: 1, minValue: 0 }
      }
    },

    {
      action: 'transform',
      buttontext: 'Backlog task',
      tooltip: null,
      color: 'primary',
      variant: 'outlined',
      nsvisibility: {
        'S48.SYS.DEV.TASK>>WIP': true,
        'S48.SYS.DEV.TASK>>QUEUE': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK>>OPEN'
      },
      transformParentX: {
        s48openticketcount: { decrement: 1, minValue: 0 }
      }
    },
    {
      action: 'transform',
      buttontext: 'Test',
      tooltip: null,
      color: 'warning',
      closeWindow: true,
      nsvisibility: {
        'S48.SYS.DEV.TASK>>WIP': true,
        'S48.SYS.DEV.TASK>>OPEN': true,
        'S48.SYS.DEV.TASK>>HOLD': true,
        'S48.SYS.DEV.TASK>>QUEUE': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK>>TEST'
      },
      transformParentX: {
        s48openticketcount: { decrement: 1, minValue: 0 }
      }
    },
    {
      action: 'transform',
      buttontext: 'Resolved',
      tooltip: null,
      color: 'success',
      closeWindow: true,
      nsvisibility: {
        'S48.SYS.DEV.TASK>>WIP': true,
        'S48.SYS.DEV.TASK>>OPEN': true,
        'S48.SYS.DEV.TASK>>HOLD': true,
        'S48.SYS.DEV.TASK>>QUEUE': true,
        'S48.SYS.DEV.TASK>>TEST': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK>>CLOSED'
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
        'S48.SYS.DEV.TASK>>TEST': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK>>OPEN'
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
        'S48.SYS.DEV.TASK>>HOLD': true
      },

      transform: {
        nameSpace: 'S48.SYS.DEV.TASK>>DELETED'
      },
      transformParentX: {
        s48openticketcount: { increment: 1, minValue: 0 }
      }
    },
    {
      action: 'transform',
      buttontext: 'Hold',
      tooltip: null,
      closeWindow: true,
      color: 'info',
      nsvisibility: {
        'S48.SYS.DEV.TASK>>WIP': true,
        'S48.SYS.DEV.TASK>>OPEN': true,
        'S48.SYS.DEV.TASK>>CLOSED': true,
        'S48.SYS.DEV.TASK>>QUEUE': true
      },
      transform: {
        nameSpace: 'S48.SYS.DEV.TASK>>HOLD'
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
