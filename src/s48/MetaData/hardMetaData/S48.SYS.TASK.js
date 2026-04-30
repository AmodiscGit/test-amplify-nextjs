export const metaData = {
    obId: 'S48.SYS.TASK',
    icon: 'ix:add-task',
    taskbartip: 'Task',
    properties: [
      [
        {
          key: 'TASKCARD',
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
            }
          ]
        }
      ]
    ],
    actions: [    {
      action: 'transform',
      namespace: 'S48.SYS.TASK',
      buttontext: 'Close task',
      tooltip: null,
      color: null,
      object: {
        nameSpace: 'S48.SYS.TASK',
        objName: 'Task',
        parentId: '${parentId}'
      }
    }],
    templates: [],
    permissions: [],
    allowedparents: [],
    disableSave: 'false',
    disableInvalidSave: 'false'
  }
  