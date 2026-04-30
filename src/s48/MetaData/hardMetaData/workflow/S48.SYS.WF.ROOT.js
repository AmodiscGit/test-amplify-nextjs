export const metaData = {
  obId: 'WORKFLOWROOT',
  icon: 'hugeicons:workflow-circle-06',
  windowWidth: 1800,
  taskbartip: 'WORKFLOW ROOT',
  childLimit: 1,
  properties: [
    [
      {
        key: 'WORKFLOWTABS',
        type: 'TABS',
        controls: [
          {
            key: 'WORKFLOWGO',
            label: 'Workflow diagram',
            controls: [
              {
                key: 'displayhorizontally',
                type: 'BOOL',
                tooltip:
                  'This will use child actions rather than the main workflow action. It will only work if there are child actions as direct children of this workflow root.',
                label: 'Display horizontally',
                colsize: 4
              },
              {
                key: 'WORKFLOWGO',
                type: 'WORKFLOWGO'
              }
            ]
          },

          {
            key: 'OVERVIEW',
            label: 'Overview',
            controls: [
              {
                key: 'workflowname',
                type: 'STR',
                tooltip: 'Workflow name',
                defaultvalue: 'New Workflow',
                mandatory: 'true',
                label: 'Name',
                colsize: 4,
                setname: false
              },
              {
                key: 'objName',
                type: 'STR',
                tooltip: 'Workflow order name',
                colsize: 4,
                mandatory: 'true',
                label: 'Workflow order name'
              },
              {
                key: 'buttontext',
                type: 'STR',
                tooltip: 'The text on the workflow button',
                defaultvalue: 'New Workflow',
                colsize: 4,
                mandatory: 'true',
                label: 'Button text'
              },
              {
                key: 'maintablabel',
                type: 'STR',
                label: 'Main tab label',
                colsize: 12
              },
              {
                key: 'displayhorizontally',
                type: 'BOOL',
                tooltip:
                  'This will use child actions rather than the main workflow action. It will only work if there are child actions as direct children of this workflow root.',
                label: 'Display horizontally',
                colsize: 4
              },
              {
                key: 'continuationwf',
                type: 'BOOL',
                tooltip: 'If this is a continuation worlflow or not',
                label: 'Continuation only workflow',
                colsize: 4
              },
              {
                key: 'usechildactions',
                type: 'BOOL',
                tooltip:
                  'This will use child actions rather than the main workflow action. It will only work if there are child actions as direct children of this workflow root.',
                label: 'Use child actions',
                colsize: 4
              },
              {
                key: 'wforder',
                type: 'NUM',
                tooltip: 'Order',
                defaultvalue: '0',
                label: 'Order',
                colsize: 3
              },
              {
                key: 'description',
                type: 'STR',
                defaultvalue: 'Description of the workflow',
                label: 'description',
                colsize: 6
              },
              {
                key: 'deadlinedays',
                type: 'NUM',
                tooltip: 'The number of days to the deadline',
                defaultvalue: '20',
                objname: 'true',
                mandatory: 'true',
                label: 'Working days to deadline'
              }
            ]
          },
          {
            key: 'PERMISSIONS',
            label: 'Permissions',
            controls: [
              {
                key: 'initperms',
                type: 'JSON',
                label: 'Initialization permissions'
              }
            ]
          },
          {
            key: 'CONSTANTS',
            label: 'Constants',
            controls: [
              {
                key: 'constants',
                type: 'JSON',
                tooltip: 'custom constants ',
                defaultvalue: '{}',
                mandatory: 'false',
                label: 'Custom constants'
              }
            ]
          },

          {
            key: 'NODES',
            label: 'All Nodes',
            controls: []
          },
          {
            key: 'NOTIFICATIONS',
            label: 'Notifications',
            controls: []
          },
          {
            key: 'ACTIVE',
            label: 'Active items',
            controls: []
          }
        ]
      }
    ]
  ],
  actions: [
    {
      action: 'transform',
      buttontext: 'Deactivate Workflow',
      hide: false,
      nsvisibility: {
        'S48.SYS.WF.ROOT': true,
        'S48.SYS.WF.ROOT>>INACTIVE': false
      },
      transform: {
        nameSpace: 'S48.SYS.WF.ROOT>>INACTIVE'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.ROOTACTION',
      buttontext: 'Add Root Action',
      tooltip: null,
      color: null,
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.ROOTACTION',
        objName: 'New root action',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.CREATE',
      buttontext: 'Add Create Process',
      tooltip: null,
      color: null,
      hide: true,
      object: {
        nameSpace: 'S48.SYS.WF.PROCESS.CREATE',
        objName: 'New Create Process',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.GETOBJECT',
      buttontext: 'Add Get Object Process',
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.PROCESS.GETOBJECT',
        objName: 'New Get Object Process',
        parentId: '${params.parentId}'
      }
    },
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
        parentId: '${params.parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.CLIPBOARD',
      buttontext: 'Add clipboard',
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.CLIPBOARD',
        objName: 'Clipboard',
        parentId: '${params.parentId}'
      }
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
