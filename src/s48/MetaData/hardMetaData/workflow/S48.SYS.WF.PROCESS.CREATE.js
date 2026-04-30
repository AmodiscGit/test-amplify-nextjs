import { rows } from 'src/@fake-db/table/static-data'

export const metaData = {
  obId: 'S48.SYS.WF.PROCESS.CREATE',
  icon: '',
  taskbartip: 'CREATE OBJECT PROCESS',
  childLimit: 1,
  windowwidth: 900,
  windowheight: 600,
  properties: [
    [
      {
        key: 'tabs',
        type: 'TABS',
        controls: [
          {
            key: 'GENERAL',
            label: 'General',
            controls: [
              {
                key: 'nodename',
                type: 'STR',
                tooltip: 'Node name',
                defaultvalue: 'Create object process',
                mandatory: 'true',
                setname: true,
                label: 'Name of node'
              },
              {
                key: 'description',
                type: 'STR',
                defaultvalue: 'Description of the node',
                label: 'Description'
              },
              {
                key: 'saveobject',
                type: 'BOOL',
                label: 'Save object'
              },
              {
                key: 'dontmakewfobject',
                type: 'BOOL',
                label: 'Do not make this the workflow object'
              }
            ]
          },
          {
            key: 'OBJDEV',
            label: 'Object definition',
            controls: [
              {
                key: 'INFOTYPO',
                type: 'TYPO',
                label:
                  'To use values from the input params: ${requestProps.nameofparam}. To get info from the root: ${wfRoot.nameofparam}. From the node: ${wfNode.nameofparam}'
              },
              {
                key: 'objectdef',
                type: 'JSON',
                label: 'Object definition'
              }
            ]
          },
          {
            key: 'PERMS',
            label: 'Permissions',
            controls: [
              {
                key: 'initperms',
                type: 'ADMIN_ABILS',
                label: 'Permissions'
              }
            ]
          },
          {
            key: 'DEV',
            label: 'Dev',

            controls: [
              {
                key: 'notes',
                type: 'STR',
                rows: 4,
                label: 'Notes'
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
      namespace: 'S48.SYS.WF.NOTIFY',
      buttontext: 'Add Notification',
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.NOTIFY',
        objName: 'New Notification',
        parentId: '${parentId}'
      }
    },
    {
      action: 'create',
      namespace: 'S48.SYS.WF.NODE',
      buttontext: 'Add User Node',
      tooltip: null,
      hide: true,
      color: null,
      object: {
        nameSpace: 'S48.SYS.WF.NODE',
        objName: 'New Node',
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
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
