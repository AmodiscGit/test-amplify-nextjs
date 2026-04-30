export const metaData = {
  obId: 'BLANK_METADATA',
  icon: '',
  properties: [
    [
      {
        key: 'metdataccordion',
        type: 'ACCORDION',
        colsize: 12,
        controls: [
          {
            key: 'objName',
            type: 'STR',
            label: 'Name',
            colsize: 6
          },
          {
            key: 'description',
            type: 'STR',
            label: 'Description',
            colsize: 6
          },
          {
            key: 'typo',
            type: 'TYPO',
            label:
              'Template Chunks can be used as reusable sub templates in the main templates by calling the type CHUNK and the property obId',
            colsize: 12
          },
          {
            key: 'template',
            type: 'JSON',
            label: 'Template',
            colsize: 12
          }
        ]
      }
    ]
  ],
  actions: [],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
