export const actionConfig = [
  {
    tid: 'addTemplate',
    text: 'New Template',
    toolTip: 'This will create a new document template',
    action: 'invokeWorkflow',
    wfId: '0S27RJ0TCW',
    perms: [
      {
        action: 'manage',
        subject: 'All'
      },
      {
        action: 'create',
        subject: 'S48.SYS.PDFTEMPLATE'
      }
    ],
    openWindow: true
  }
]
