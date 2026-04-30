import { auto } from '@popperjs/core'

export const metaData = {
  obId: 'S48.SYS.METADATA',
  icon: 'lucide:file-json',
  moduleurl: '/sy/devzone/',
  taskbartip: 'Metadata',
  windowwidth: 1200,
  properties: [
    [
      {
        key: 'metdatatabs',
        type: 'TABS',
        controls: [
          {
            key: 'TABproperties',
            label: 'Properties',
            autoCard: false,
            controls: [
              {
                key: 'METADATAJSONCARD',
                type: 'CARD',

                colsize: 12,
                controls: [
                  {
                    key: 'metaname',
                    type: 'STR',
                    label: 'Name',
                    setname: true,
                    colsize: 4
                  },
                  {
                    key: 'taskbartip',
                    type: 'STR',
                    label: 'Task Bar Tip',
                    colsize: 4
                  },
                  {
                    key: 'icon',
                    type: 'STR',
                    label: 'Icon',
                    colsize: 4
                  },
                  {
                    key: 'infocolor',
                    type: 'COLORPICKER',
                    label: 'Info Bar Color',
                    colsize: 2
                  },
                  {
                    key: 'titledisplay',
                    type: 'STR',
                    label: 'Title Display',
                    colsize: 6
                  },
                  {
                    key: 'moduleurl',
                    type: 'STR',
                    label: 'Module link',
                    colsize: 2
                  },
                  {
                    key: 'fwdtonamespace',
                    type: 'STR',
                    label: 'Forward to metadata',
                    colsize: 2
                  },
                  {
                    key: 'windowwidth',
                    type: 'NUM',
                    label: 'Window width',
                    colsize: 2
                  },
                  {
                    key: 'windowheight',
                    type: 'NUM',
                    label: 'Window height',
                    colsize: 2
                  },
                  { key: 'groupactions', type: 'BOOL', label: 'Group actions', colsize: 4 },
                  {
                    key: 'devnotes',
                    type: 'STR',
                    label: 'Notes',
                    rows: 30
                  }
                ]
              }
            ]
          },
          {
            key: 'PROPERTIESJSONTAB',
            label: 'JSON',
            controls: [
              {
                key: 'properties',
                type: 'JSON'
              }
            ]
          },
          {
            key: 'actionstab',
            label: 'actions',
            controls: [
              {
                key: 'defaultactions',
                type: 'JSON',
                label: 'Actions'
              }
            ]
          },
          {
            key: 'rtutab',
            label: 'RTU',
            controls: []
          },

          {
            key: 'allowedparants',
            label: 'parents',
            controls: [
              {
                key: 'allowedparants',
                type: 'JSON',
                label: 'Allowed parents'
              }
            ]
          }
        ]
      }
    ]
  ],
  actions: [
    {
      text: 'Duplicate',
      action: 'duplicate',
      color: 'warning',
      saveMode: false,
      readMode: true,
      save: true,
      closeDraw: false,
      perms: [],
      showDialog: true,
      dialogtext: 'Are you sure you want to duplicate this object'
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
