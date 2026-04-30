//the AclGuard can look up the permission required for the route here...
//uses casl
const abilityMap = { //the convention is always to capitalize the subject
  reads: [ //TODO: ROADMAP: this can go in the database
    // { path: "/apps/email", subject: "Email" },
    // { path: "/apps/email/[folder]", subject: "Email" },
    // { path: "/apps/email*", subject: "Email" },
    // { path: "/sy/objects", subject: "Dev" },
    // { path: "/sy/objects/[folder]", subject: "Dev" },
    // { path: "/apps/objects*", subject: "Dev" }
  ]
}

export const getReadSubject = (routePath) => {
  const match = abilityMap.reads.find(abilityMapItem => {
    return abilityMapItem.path === routePath //TODO: add wildcard matches
  })
  if (match) { return match.subject } else return null
}
