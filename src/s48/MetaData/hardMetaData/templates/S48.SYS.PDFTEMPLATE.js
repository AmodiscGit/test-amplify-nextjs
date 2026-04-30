import { size } from 'lodash'

export const metaData = {
  obId: 'S48.SYS.PDFTEMPLATE',
  icon: 'tabler:template',
  taskbartip: 'PDF Template',
  properties: [
    [
      {
        key: 'Tabs',
        type: 'TABS',
        controls: [
          {
            key: 'PROPERTIES',
            label: 'Page properties',
            controls: [
              { key: 'obId', readonly: true, type: 'STR', label: 'Template Id', colsize: 6 },
              {
                key: 'templatename',
                type: 'STR',
                tooltip: ' ',
                defaultvalue: 'New Template',
                label: 'Template name',
                colsize: 6,
                setname: true
              },
              { key: 'sizeheight', type: 'NUM', label: 'Page height', defaultvalue: '842', colsize: 4 },
              { key: 'sizewidth', type: 'NUM', label: 'Page width', defaultvalue: '595', colsize: 4 },
              { key: 'defaultrowheight', type: 'NUM', label: 'default row height', defaultvalue: '20', colsize: 4 },
              { key: 'margintop', type: 'NUM', label: 'Margin top', defaultvalue: '20', colsize: 2 },
              { key: 'marginbottom', type: 'NUM', label: 'Margin bottom', defaultvalue: '20', colsize: 2 },
              { key: 'marginleft', type: 'NUM', label: 'Margin left', defaultvalue: '20', colsize: 2 },
              { key: 'marginright', type: 'NUM', label: 'Margin right', defaultvalue: '20', colsize: 2 },

              { key: 'defaultfont', type: 'STR', label: 'default font', defaultvalue: 'TimesRoman', colsize: 6 },
              {
                key: 'defaultfontsize',
                type: 'NUM',
                label: 'default font size',
                defaultvalue: 'TimesRoman',
                colsize: 6
              }
            ]
          },
          {
            key: 'TEMPLATE',
            label: 'Template',
            controls: [
              {
                key: 'template',
                type: 'JSON',
                defaultvalue: '[]'
              }
            ]
          },
          {
            key: 'MOCKDATATAB',
            label: 'MOCK DATA',
            controls: [
              {
                key: 'mockdata',
                type: 'JSON',
                defaultvalue: '[]'
              }
            ]
          },
          {
            key: 'DATAMAPTAB',
            label: 'DATAMAPPING',

            controls: [
              {
                key: 'datamap',
                type: 'JSON',
                defaultvalue: '[]'
              }
            ]
          },
          {
            key: 'TESTS',
            label: 'TEST RESULTS',

            controls: [
              { key: 'testopbid', type: 'STR', label: 'Get data from object of id' },
              {
                key: 'testsresults',
                type: 'FILES',
                label: 'Tests'
              },
              { key: 'notes', type: 'STR', label: 'Notes' }
            ]
          },
          {
            key: 'PERMS',
            label: 'Permissions',
            controls: [
              {
                key: 'forcereadonly',
                type: 'BOOL',
                label: 'Force read only',
                infotext: 'Forces all controls to render read only'
              },
              {
                key: 'updateperms',
                type: 'JSON',
                defaultvalue: '[]',
                label: 'Update perms',
                infotext:
                  'Update perms that will apply to the whole template. Making all fields read only if you do not have update perms'
              }
            ]
          }
        ]
      }
    ]
  ],
  actions: [],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: false,
  disableInvalidSave: false
}
