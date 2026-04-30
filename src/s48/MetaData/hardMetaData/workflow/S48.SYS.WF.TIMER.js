export const metaData = {
  obId: 'S48.SYS.WF.TIMER',
  icon: 'gg:timer',
  childLimit: 1,
  properties: [
    [
      {
        key: 'TABS',
        type: 'TABS',
        controls: [
          {
            key: 'GENERAL',
            label: 'General',
            controls: [
              {
                key: 'GENERALCARD',
                type: 'CARD',
                controls: [
                  { key: 'name', type: 'STR', defaultvalue: '', label: 'Name', setname: true },
                  { key: 'runlimit', type: 'NUM', defaultvalue: '', label: 'Run limit' },
                  { key: 'message', type: 'STR', defaultvalue: '', label: 'Message' }
                ]
              }
            ]
          },
          {
            key: 'OBJDEV',
            label: 'Dev',
            controls: [
              {
                key: 'OBJDEVCARD',
                type: 'CARD',
                controls: [{ key: 'notes', rows: 5, type: 'STR', defaultvalue: '', label: 'Notes' }]
              }
            ]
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
