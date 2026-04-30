import { rows } from 'src/@fake-db/table/static-data'

export const metaData = {
  obId: 'S48.SYS.WF.ACTION',
  icon: 'line-md:play-filled',
  taskbartip: 'USER ACTION BUTTON',
  childLimit: 1,
  windowwidth: 900,
  windowheight: 600,
  properties: [
    {
      key: 'ACTIONTABS',
      type: 'TABS',
      controls: [
        {
          key: 'TABGENERAL',
          label: 'General',
          controls: [
            {
              key: 'buttontext',
              type: 'STR',
              tooltip: 'This will be the text that appears on the action button that appears in the workflow node',
              defaultvalue: 'Button text',
              label: 'button text',
              colsize: 3,
              setname: true,
              validation: {
                mandatory: {
                  message: 'You must enter a name',
                  disableSave: true
                }
              }
            },
            {
              key: 'color',
              type: 'LOOKUP',
              lookup: {
                options: [
                  { label: 'Error', value: 'error' },
                  { label: 'Warning', value: 'warning' },
                  { label: 'Success', value: 'success' },
                  { label: 'Info', value: 'info' },
                  { label: 'Primary', value: 'primary' }
                ]
              },
              label: 'Color',
              colsize: 3,
              tooltip: ''
            },
            {
              key: 'variant',
              type: 'LOOKUP',
              lookup: {
                options: [
                  { label: 'Outline', value: 'outlined' },
                  { label: 'Filled', value: 'contained' },
                  { label: 'Text', value: 'text' }
                ]
              },
              label: 'Type',
              colsize: 3,
              tooltip: ''
            },
            {
              key: 'icon',
              type: 'STR',
              label: 'Button Icon',
              colsize: 3,
              tooltip: 'This will show an icon on the action button'
            },
            {
              key: 'description',
              type: 'STR',
              colsize: 12,
              defaultvalue: '',
              label: 'Description'
            },
            {
              key: 'requiresvalid',
              type: 'BOOL',
              label: 'Requires valid form',
              colsize: 2
            },
            {
              key: 'disableifticket',
              type: 'BOOL',
              label: 'Disable if open ticket',
              colsize: 2
            },
            {
              key: 'hide',
              type: 'BOOL',
              label: 'Hide action',
              colsize: 2
            },
            {
              key: 'showifedited',
              type: 'BOOL',
              label: 'Show if object has been edited',
              tooltip: '',
              colsize: 2
            },
            {
              key: 'savewfobject',
              type: 'BOOL',
              label: 'Save before proceeding',
              tooltip: '',
              colsize: 2
            },

            {
              key: 'showdialog',
              type: 'BOOL',
              defaultvalue: '',
              label: 'Show dialog',
              colsize: 2
            },
            {
              key: 'closewindow',
              type: 'BOOL',
              defaultvalue: '',
              label: 'Close window on execution',
              colsize: 2
            },
            {
              key: 'allowtrigger',
              type: 'BOOL',
              defaultvalue: '',
              label: 'Allow trigger from other workflows',
              colsize: 2
            },
            {
              key: 'childrencollapsed',
              type: 'BOOL',
              colsize: 2,
              label: 'Draw children collapsed'
            },
            {
              key: 'dialogtext',
              type: 'STR',
              rows: 3,
              defaultvalue: '',
              label: 'Dialog text'
            },
            {
              key: 'processingtext',
              type: 'STR',
              defaultvalue: '',
              label: 'Processing text'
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
              defaultvalue: '[]',
              label: 'Conditions'
            }
          ]
        },
        {
          key: 'TABPERMISSIONS',
          label: 'Permissions',
          controls: [
            {
              key: 'reqperms',
              type: 'JSON',
              label: 'Required permissions',
              tooltip: ''
            }
          ]
        },
        {
          key: 'TABLABS',
          label: 'Dev',
          controls: [
            {
              key: 'devaccordion',
              type: 'CARD',
              controls: [
                {
                  key: 'notes',
                  type: 'STR',
                  label: 'Notes',
                  rows: 4,
                  colsize: 12
                },
                {
                  key: 'emittype',
                  type: 'STR',
                  label: 'Emit type',
                  tooltip: 'If present this will override the emit type when this action is executed',
                  colsize: 4,
                  infotext: 'edit, clear'
                }
              ]
            }
          ]
        }
      ]
    }
  ],
  actions: [
    {
      action: 'create',
      namespace: 'S48.SYS.WF.NODE',
      buttontext: 'Add User Node',
      hide: true,
      tooltip: null,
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
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.GOTOWORKFLOW',
        objName: 'Goto workflow',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.TRIGGERWORKFLOW',
      buttontext: 'Add trigger workflow',
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.TRIGGERWORKFLOW',
        objName: 'Trigger workflow',
        parentId: '${parentId}'
      }
    },

    {
      action: 'create',
      namespace: 'S48.SYS.WF.PROCESS.TRANSFORM',
      buttontext: 'Add Data Transform',
      tooltip: null,
      hide: true,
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
      tooltip: null,
      hide: true,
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
  permissions: [{ action: 'manage', subject: 'all' }],
  allowedparents: ['S48.SYS.WF.NODE', 'S48.SYS.WF.ROOT', 'S48.SYS.WF.PASS'],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
