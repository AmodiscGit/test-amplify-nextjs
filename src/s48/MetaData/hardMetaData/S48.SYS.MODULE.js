import de from 'dayjs/locale/de'

export const metaData = {
  obId: 'S48.SYS.MODULE',
  icon: 'icon-park-twotone:puzzle',
  taskbartip: 'Module definition',
  properties: [
    [
      {
        key: 'modultabbing',
        type: 'TABS',
        controls: [
          {
            key: 'PROPERTIESTAB',
            label: 'Properties',
            autoCard: false,
            controls: [
              {
                key: 'moduleCARD',
                type: 'CARD',
                colsize: 12,
                controls: [
                  {
                    key: 'modulenavname',
                    type: 'STR',
                    label: 'Main navigation name',
                    default: 'New Module',
                    // Use module name or object name as default nav label
                    //defaultExpr: '${siloB || objName}',
                    colsize: 4
                  },

                  {
                    key: 'siloB',
                    type: 'STR',
                    label: 'url path name',
                    setname: true,
                    mask: '*a',
                    transform: {
                      siloA: '/app/${siloB}'
                    },
                    colsize: 3,
                    validation: {
                      mandatory: {
                        message: 'You must enter a url path'
                      }
                    }
                  },
                  {
                    key: 'siloA',
                    type: 'STR',
                    readonly: true,
                    label: 'Module path',
                    // Derive a slug-path from module name
                    //defaultExpr: '${(siloB||"").toLowerCase().replace(/\\s+/g, "-")}',
                    colsize: 5
                  },
                  {
                    key: 'groupname',
                    type: 'STR',
                    label: 'Group name',
                    default: 'General',
                    colsize: 6
                  },
                  {
                    key: 'moduleicon',
                    type: 'STR',
                    label: 'Module icon',
                    default: 'streamline-sharp:module-remix',
                    colsize: 6
                  },
                  {
                    key: 'modulecontentareadefault',
                    type: 'LOOKUP',
                    label: 'Content area',
                    lookup: {
                      options: [
                        {
                          label: 'Table',
                          value: 'Table'
                        },
                        {
                          label: 'Tree',
                          value: 'Tree'
                        }
                      ]
                    },
                    // Default content area
                    default: 'Table',
                    colsize: 4
                  },
                  {
                    key: 'moduledefaultcolums',
                    type: 'STR',
                    label: 'Default column definition',
                    default: '',
                    colsize: 4
                  },
                  {
                    key: 'disabled',
                    type: 'BOOL',
                    label: 'Disabled',
                    default: 'false',
                    colsize: 2
                  },
                  {
                    key: 'hidden',
                    type: 'BOOL',
                    label: 'Hidden',
                    default: 'false',
                    colsize: 2
                  },
                  {
                    key: 'moduledescription',
                    type: 'STR',
                    label: 'Module description',
                    default: '',
                    colsize: 12
                  }
                ]
              }
            ]
          },
          {
            key: 'SUBNAVTAB',
            label: 'Sub Nav',
            controls: [
              {
                key: 'modulesubnav',
                type: 'JSON',
                editControl: 'subNav',
                label: 'Sub nav',
                default:
                  '[{"tid":"${generateId()}","name":"Sub nav item","default":true,"icon":"teenyicons:contract-solid","listType":"nameSpaceLists","primaryKey":"EMPTYNAMESPACE","showCount":true,"badgeColor":"primary","contentArea":"table","tableColumns":"supplier","hidePath":true, "actions":["defaultAction"]}]',
                colsize: 12,
                actions: ['defaultAction']
              }
            ]
          },
          {
            key: 'ACTIONS',
            label: 'Actions',
            controls: [
              {
                key: 'actioninfo',
                type: 'TYPO',
                label:
                  "This defines all the actions that can be used in this module. Each action should have a unique reference name that the sub navs can use. This area defines the actions. To use them add the reference name to the 'actions' array in the sub navigation definition."
              },

              {
                visible: true,
                key: 'moduleactiondefs',
                type: 'JSON',

                default:
                  '[{"tid":"defaultAction","name":"defaultAction","text":"DEFINE ACTION","perms":[{"action":"manage","subject":"All"}],"action":"create","object":{"objName":"New thing","nameSpace":""},"color":"primary","variant":"contained"}]',
                colsize: 12
              }
            ]
          },
          {
            key: 'COLLUMNS',
            label: 'Columns',
            controls: [
              {
                key: 'modulecolumns',
                type: 'JSON',

                default:
                  '{"standard":[{"col":"preview"},{"field":"objName","headerName":"Name","linkField":"obId"},{"col":"updatedAtShort"}]}',
                colsize: 12
              }
            ]
          }
        ]
      }
    ]
  ],
  actions: [
    {
      text: 'Make inactive',
      action: 'transform',
      color: 'warning',
      saveMode: false,
      readMode: true,
      save: true,
      closeDraw: true,
      transform: {
        nameSpace: 'S48.SYS.MODULE>>INACTIVE'
      },
      nsvisibility: { 'S48.SYS.MODULE': true },
      perms: [],
      showDialog: true,
      dialogtext: 'Are you sure you want to make this module inactive'
    },
    {
      text: 'Reactivate',
      action: 'transform',
      color: 'success',
      saveMode: false,
      readMode: true,
      save: true,
      closeDraw: true,
      transform: {
        nameSpace: 'S48.SYS.MODULE'
      },
      nsvisibility: { 'S48.SYS.MODULE>>INACTIVE': true },
      perms: [],
      showDialog: true,
      dialogtext: 'Are you sure you want to make this module active'
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
