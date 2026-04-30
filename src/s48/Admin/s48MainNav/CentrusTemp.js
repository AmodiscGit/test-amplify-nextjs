export const centrusTemp = [
  {
    title: 'Operations',
    icon: 'carbon:operations-field',
    children: [
      {
        title: 'Loads',
        path: '/app/loads/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Active TFS',
        path: '/app/activetfs/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      }
      ,
      {
        title: 'Schedule planner',
        path: '/app/scheduleplanner/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      }
    ]
  },
  {
    title: 'Planning',
    icon: 'carbon:plan',
    children: [
      {
        title: 'TFS planner',

        path: '/app/tfsplanner/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Route planner',

        path: '/app/routeplanner/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Router Test',
        icon: 'entypo:lab-flask',
        path: '/app/routetest',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Contracts',

        path: '/app/contractplanning/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      }
    ]
  },
  {
    title: 'Sites',
    icon: 'ic:round-factory',
    children: [
      {
        title: 'Offtake Sites',

        path: '/app/offtakesites/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Producer Sites',

        path: '/app/producersites/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Ports',

        path: '/app/ports/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      }
    ]
  },
  {
    title: 'Databases',
    icon: 'material-symbols:database-outline',
    children: [
      {
        title: 'Contacts',
        path: '/app/contacts/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Offtake Orgs',
        path: '/app/offtakeorgs/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Supplier Orgs',
        path: '/app/supplierorgs/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Hauliers',
        path: '/app/hauliers/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Shippers',
        path: '/app/shippers/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Ships',
        path: '/app/ships/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      },
      {
        title: 'Authorities',
        path: '/app/authorities/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      }
      ,
      {
        title: 'Currencies',
        path: '/app/currencies/',
        perms: [
          { action: 'read', subject: 'App' }
        ]
      }
    ]
  }
]
