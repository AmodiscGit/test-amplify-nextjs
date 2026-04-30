export const metaData = {
  obId: 'S48.SYS.WF.ROUTER',
  icon: 'bi:question-diamond',
  childLimit: 3,
  properties: [
    [
      {
        key: 'TABS',
        type: 'TABS',
        controls: [
          {
            key: 'TABPROPERTIES',
            label: 'General',
            controls: [
              {
                key: 'name',
                type: 'STR',
                label: 'Name',
                tooltip: ''
              },
              {
                key: 'orderName',
                type: 'STR',
                label: 'Order Name',
                tooltip: '',
                setname: true
              },
              {
                key: 'trueroute',
                type: 'STR',
                label: 'True route',
                colsize: 4
              },
              {
                key: 'falseroute',
                type: 'STR',
                label: 'False route',
                colsize: 4
              },
              {
                key: 'errorroute',
                type: 'STR',
                label: 'Error route',
                colsize: 4
              }
            ]
          },
          {
            key: 'TABCONDITIONS',
            label: 'Conditions',
            controls: [
              {
                key: 'conditions',
                type: 'JSON',
                defaultvalue: '[]'
              }
            ]
          },
          {
            key: 'TABDEV',
            label: 'Dev',
            controls: [
              {
                key: 'DEVCARD',
                type: 'CARD',
                controls: []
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
      hide: true,
      tooltip: null,
      color: null,
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.NODE',
        objName: 'New Node',
        parentId: '${params.parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.NOTIFY',
      buttontext: 'Add Notification',
      hide: true,
      tooltip: null,
      color: null,
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.NOTIFY',
        name: 'Notification',
        parentId: '${params.parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.CREATE',
      buttontext: 'Add Create Process',
      hide: true,
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.PROCESS.CREATE',
        name: 'Create process',
        parentId: '${params.parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.GOTO',
      hide: true,
      buttontext: 'Add Goto',
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.GOTO',
        objName: 'Goto',
        parentId: '${params.parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.GOTOWORKFLOW',
      buttontext: 'Add Goto workflow',
      hide: true,
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.GOTOWORKFLOW',
        objName: 'Goto workflow',
        parentId: '${params.parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.TRANSFORM',
      buttontext: 'Add Data Transform',
      hide: true,
      tooltip: null,
      hide: true,
      color: null
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.CANCEL',
      buttontext: 'Add Cancel process',
      hide: true,
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.PROCESS.CANCEL',
        name: 'Discard workflow',
        parentId: '${params.parentId}'
      }
    },
    {
      action: 'create',
      nameSpace: 'S48.SYS.WF.ROUTER',
      buttontext: 'Add Logic Router',
      hide: true,
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.ROUTER',
        objName: 'New Router',
        parentId: '${params.parentId}'
      }
    },
    {
      action: 'create',
      nameSpace: 'S48.SYS.WF.PROCESS.LAMBDA',
      hide: true,
      buttontext: 'Add Custom Lambda Invoker',
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.PROCESS.LAMBDA',
        parentId: '${params.parentId}',
        objName: 'Custom Lambda'
      }
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [
    'S48.SYS.WF.NODE',
    'S48.SYS.WF.ROOT',
    'S48.SYS.WF.ROUTER',
    'S48.SYS.WF.ACTION',
    'S48.SYS.WF.NOTIFY',
    'S48.SYS.WF.PASS'
  ],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
