export const metaData = {
  obId: 'S48.SYS.WF.RAISETICKET',
  icon: 'clarity:tasks-outline-alerted',
  taskbartip: 'TICKET',
  childLimit: 0,
  windowwidth: 900,
  windowheight: 600,
  properties: [
    [
      {
        key: 'TICKETCARD',
        type: 'CARD',
        controls: [
          {
            key: 'objName',
            type: 'STR',
            label: 'Name'
          },
          {
            key: 'ticketcategory',
            type: 'STR',
            label: 'Category',
            colsize: 6
          },
          {
            key: 'ticketsubcategory',
            type: 'STR',
            label: 'Sub category',
            colsize: 6
          },
          {
            key: 'priority',
            type: 'STR',
            label: 'Priority',
            colsize: 6
          },
          {
            key: 'sla',
            type: 'NUM',
            label: 'Sla in hours',
            colsize: 6
          },
          {
            key: 'description',
            type: 'STR',
            label: 'description',
            rows: 2,
            colsize: 12
          },
          {
            key: 'emails',
            type: 'STR',
            rows: 2,
            label: 'Emails'
          },
          {
            key: 'notes',
            type: 'STR',
            rows: 3,
            defaultvalue: '',
            label: 'Notes'
          }
        ]
      }
    ]
  ],
  actions: [
    {
      action: 'create',
      namespace: 'S48.SYS.WF.NODE',
      buttontext: 'Add User Node',
      tooltip: null,
      color: null,
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.NODE',
        objName: 'Node',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.NOTIFY',
      buttontext: 'Add Notification',
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.NOTIFY',
        name: 'Notification',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.CREATE',
      buttontext: 'Add Create Process',
      hide: true,
      tooltip: null,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.PROCESS.CREATE',
        name: 'Create',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.GOTO',
      hide: true,
      buttontext: 'Add Goto',
      tooltip: null,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.GOTO',
        objName: 'Goto',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.GOTOWORKFLOW',
      buttontext: 'Add Goto workflow',
      hide: true,
      tooltip: null,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.GOTOWORKFLOW',
        objName: 'Goto workflow',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.TRANSFORM',
      buttontext: 'Add Data Transform',
      hide: true,
      tooltip: null,
      color: null,
      object: {
        objName: 'Transform',
        nameSpace: 'S48.SYS.WF.PROCESS.TRANSFORM',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.CANCEL',
      hide: true,
      buttontext: 'Add Cancel process',
      tooltip: null,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.PROCESS.CANCEL',
        name: 'Discard',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      nameSpace: 'S48.SYS.WF.ROUTER',
      buttontext: 'Add Logic Router',
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.ROUTER',
        objName: 'Router',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      nameSpace: 'S48.SYS.WF.PROCESS.LAMBDA',
      buttontext: 'Add Custom Lambda Invoker',
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.PROCESS.LAMBDA',
        parentId: '${parentId}',
        objName: 'Lambda'
      }
    },
    {
      action: 'create',
      nameSpace: 'S48.SYS.WF.PASS',
      buttontext: 'Add pass through',
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.PASS',
        parentId: '${parentId}',
        objName: 'Pass through'
      }
    },
    {
      action: 'create',
      nameSpace: 'S48.SYS.WF.RAISETICKET',
      hide: true,
      buttontext: 'Add ticket',
      object: {
        nameSpace: 'S48.SYS.WF.RAISETICKET',
        parentId: '${parentId}',
        objName: 'Ticket'
      }
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
