export const actionConfig = {
  addLambda: {
    text: "Add New Module",
    perms: [
      { action: "create", subject: "S48.SYS.MODULE" },
      { action: "manage", subject: "All" }
    ],
    toolTip: "This will create a new Module",
    action: "create",
    parentNamespace: "S48.SYS.MODULES",
    object: {
      "objName": "New module",
      "nameSpace": "S48.SYS.MODULE",
      "parentId": "NONE"
    }
  }
}
