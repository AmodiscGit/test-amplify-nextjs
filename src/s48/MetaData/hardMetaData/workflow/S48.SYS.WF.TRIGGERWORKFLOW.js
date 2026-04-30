export const metaData = {
  obId: 'S48.SYS.WF.TRIGGERWORKFLOW',
  icon: 'ph:flow-arrow-bold',
  taskbartip: 'TRIGGER WORKFLOW',
  childLimit: 0,
  windowwidth: 900,
  windowheight: 600,
  properties: [
    [
      {
        key: 'triggercard',
        type: 'CARD',
        controls: [
          {
            key: 'objName',
            type: 'STR',
            defaultvalue: '',
            label: 'Name'
          },
          {
            key: 'triggerwf',
            type: 'STR',
            defaultvalue: '',
            label: 'Target Workflow',
            colsize: 6
          },
          {
            key: 'triggerwfnode',
            type: 'STR',
            defaultvalue: '',
            label: 'Target Workflow optional node',
            colsize: 6
          },
          {
            key: 'triggerwfsendobject',
            type: 'BOOL',
            defaultvalue: '',
            label: 'Send workflow object in trigger',
            colsize: 6
          },
          {
            key: 'params',
            type: 'JSON',
            defaultvalue: '',
            label: 'Parameters'
          },
          {
            key: 'description',
            type: 'STR',
            defaultvalue: 'Description of the workflow',
            label: 'description'
          },
          {
            key: 'notes',
            type: 'STR',
            rows: 5,
            label: 'description'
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
      hide: true,
      color: null,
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
      hide: true,
      tooltip: null,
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
      buttontext: 'Add Goto',
      tooltip: null,
      hide: true,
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
      buttontext: 'Add Cancel process',
      hide: true,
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
      buttontext: 'Add ticket',
      hide: true,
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
