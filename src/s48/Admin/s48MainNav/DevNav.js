export const devNav = [
  {
    title: 'Core',
    icon: 'ri:coreos-fill',
    perms: [
      { action: 'update', subject: 'SYS' },
      { action: 'update', subject: 'DEV' },
      { action: 'update', subject: 'Security' }
    ],
    children: [
      {
        title: 'Metadata',
        icon: 'material-symbols:data-object',
        path: '/sy/metadata',
        perms: [{ action: 'update', subject: 'MetaData' }] //TOD//TODO: In the CanView code use the subject lookup on the path
      },
      {
        title: 'Modules',
        icon: 'ph:puzzle-piece-duotone',
        path: '/sy/modules',
        perms: [{ action: 'update', subject: 'Modules' }] //TODO: In the CanView code use the subject lookup on the path
      },
      {
        title: 'Security',
        icon: 'ic:sharp-security',
        path: '/sy/security',
        perms: [{ action: 'update', subject: 'Security' }] //TODO: In the CanView code use the subject lookup on the path
      },
      {
        title: 'Nav Manager',
        icon: 'fluent-mdl2:global-nav-button-active',
        path: '/sy/navmanager',
        perms: [{ action: 'update', subject: 'Nav' }] //TODO: In the CanView code use the subject lookup on the path
      },

      {
        title: 'Invokables',
        icon: 'carbon:run-mirror',
        path: '/sy/invokables',
        perms: [{ action: 'update', subject: 'Invokables' }] //TODO: In the CanView code use the subject lookup on the path
      },
      {
        title: 'Workflow',
        icon: 'ic:baseline-account-tree',
        path: '/sy/workflow',
        perms: [
          { action: 'manage', subject: 'All' },
          { action: 'update', subject: 'Workflow' }
        ]
      },
      {
        title: 'Workflow Testing',
        icon: 'entypo:lab-flask',
        path: '/sy/workflowtesting',
        perms: [
          { action: 'manage', subject: 'All' },
          { action: 'update', subject: 'WorkflowTesting' }
        ]
      },
      {
        title: 'Header Templates',
        icon: 'pixelarticons:layout-header',
        path: '/sy/headertemplates',
        perms: [
          { action: 'update', subject: 'headerTemplates' },
          { action: 'update', subject: 'AllTemplates' }
        ] //TODO: In the CanView code use the subject lookup on the path
      },
      {
        title: 'Form Templates',
        icon: 'tabler:template',
        path: '/sy/formtemplates',
        perms: [
          { action: 'update', subject: 'FormTemplates' },
          { action: 'update', subject: 'AllTemplates' }
        ] //TODO: In the CanView code use the subject lookup on the path
      },

      {
        title: 'Form Templates Chunks',
        icon: 'eos-icons:templates-outlined',
        path: '/sy/formtemplatechunks',
        perms: [
          { action: 'update', subject: 'FormTemplateChunks' },
          { action: 'update', subject: 'AllTemplates' }
        ] //TOD //TODO: In the CanView code use the subject lookup on the path
      },
      {
        title: 'Email Templates',
        icon: 'fluent:mail-template-16-regular',
        path: '/sy/emailtemplates',
        perms: [
          { action: 'update', subject: 'EmailTemplates' },
          { action: 'update', subject: 'AllTemplates' }
        ] //TOD//TODO: In the CanView code use the subject lookup on the path
      },
      {
        title: 'Pdf Templates',
        icon: 'ph:file-pdf-bold',
        path: '/sy/pdftemplates',
        perms: [
          { action: 'update', subject: 'PdfTemplates' },
          { action: 'update', subject: 'AllTemplates' }
        ] //TOD//TODO: In the CanView code use the subject lookup on the path
      }
    ]
  }
]
