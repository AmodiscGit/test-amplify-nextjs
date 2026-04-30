export const myStuffNav = [
  {
    title: 'My Stuff',
    visible: true,
    icon: 'bi:inboxes',
    perms: [{ action: 'read', subject: 'App' }],
    children: [
      {
        title: 'Reports',
        visible: true,
        icon: 'mdi:report-line',
        path: '/app/reports',
        perms: [{ action: 'read', subject: 'App' }]
      },
      {
        title: 'Dashboards',
        icon: 'tabler:smart-home',
        visible: true,
        badgeContent: 'new',
        badgeColor: 'error',
        children: [
          {
            title: 'Analytics',
            path: '/dashboards/analytics'
          },
          {
            title: 'CRM',
            path: '/dashboards/crm'
          },
          {
            title: 'eCommerce',
            path: '/dashboards/ecommerce'
          }
        ]
      },
      {
        title: 'Inbox',
        visible: false,
        icon: 'charm:inbox',
        path: '/mystuff/inbox',
        perms: [{ action: 'read', subject: 'App' }]
      },
      {
        title: 'Watching',
        icon: 'mdi:eye-outline',
        visible: false,
        path: '/mystuff/watching',
        perms: [{ action: 'read', subject: 'App' }]
      },
      // {
      //   title: 'Tickets',
      //   icon: 'pajamas:issue-type-incident',
      //   path: '/mystuff/tickets',
      //   perms: [{ action: 'read', subject: 'Tickets' }]
      // },
      {
        title: 'Files',
        icon: 'material-symbols:folder-outline',
        path: '/apps/filestorage',
        perms: [{ action: 'read', subject: 'App' }]
      }
    ]
  },
  {
    title: 'Favorites',
    visible: false,
    icon: 'uim:favorite',
    perms: [{ action: 'read', subject: 'App' }],
    children: []
  },
  {
    title: 'Dev Zone',
    icon: 'material-symbols:developer-mode-tv-outline',
    path: '/sy/devzone',
    devModeOnly: true,
    perms: [{ action: 'update', subject: 'Developer' }] //TODO: In the CanView code use the subject lookup on the path
  },
  {
    title: 'Tickets',
    icon: 'pajamas:issue-type-incident',
    path: '/app/tickets',
    perms: [{ action: 'read', subject: 'Tickets' }] //TODO: In the CanView code use the subject lookup on the path
  },
  {
    title: 'Chat',
    icon: 'tabler:messages',
    perms: [
      { action: 'read', subject: 'App' },
      { action: 'read', subject: 'Chat' }
    ],
    children: []
  }
]
