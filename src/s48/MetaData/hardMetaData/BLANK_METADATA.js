export const metaData = {
  obId: 'BLANK_METADATA',
  icon: '',
  vid: 'BLANK',
  properties: [
    [
      {
        key: 'metdataccordion',
        type: 'CARD',
        label: 'Default',
        colsize: 12,
        controls: [
          {
            key: 'objName',
            type: 'STR',
            label: 'Name',
            colsize: 6
          },
          {
            key: 'nameSpace',
            type: 'STR',
            readonly: true,
            label: 'nameSpace',
            colsize: 6
          },
          {
            key: 'typo',
            type: 'TYPO',
            label:
              'A metadata definition does not exist for this object. Click the Generate metadata button to create one',
            colsize: 12
          }
        ]
      }
    ]
  ],
  actions: [
    {
      action: 'generatemetadata',
      text: 'Generate metadata',
      saveMode: true,
      readMode: true,
      tooltip: null,
      color: 'warning'
    }
  ],
  templates: [],
  permissions: [],
  allowedparents: [],
  disableSave: 'false',
  disableInvalidSave: 'false'
}
