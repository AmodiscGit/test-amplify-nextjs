import { validate } from 'numeral'

export const metaData = {
  obId: 'S48.SYS.WF.PROCESS.LAMBDA',
  icon: 'tabler:file-lambda',
  taskbartip: 'LAMBDA EXECUTION PROCESS',
  childLimit: 1,
  properties: [
    [
      {
        key: 'LAMBDA',
        type: 'CARD',
        label: 'Default',
        colsize: 12,
        controls: [
          {
            key: 'name',
            type: 'STR',
            label: 'Name',
            setname: true,
            colsize: 12,
            validation: {
              preventSave: true,
              mandatory: {
                message: 'You must enter a name'
              }
            }
          },
          {
            key: 'lambdaarn',
            type: 'STR',
            label: 'Lambda arn',
            colsize: 12,
            validation: {
              preventSave: true,
              mandatory: {
                message: 'You must enter a lambda arn'
              }
            }
          },
          {
            key: 'responsekey',
            type: 'STR',
            label: 'Response Key',
            colsize: 6,
            validation: {
              preventSave: true,
              mandatory: {
                message: 'You must enter a response key'
              }
            }
          },
          {
            key: 'wait',
            type: 'BOOL',
            label: 'Wait',
            colsize: 6
          },
          {
            key: 'description',
            type: 'STR',
            label: 'Description',
            colsize: 12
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
      tooltip: null,
      hide: true,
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
      hide: true,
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
