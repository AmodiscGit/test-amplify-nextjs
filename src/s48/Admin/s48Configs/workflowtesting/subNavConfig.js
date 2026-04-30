export const subNavConfig = [
  {
    "name": "Active",
    "path": "live",
    "default": true,
    "icon": "tabler:package",
    "type": "nameSpace",
    "typeFilter": "S48.SYS.MODULE",
    "showCount": true,
    "contentArea": "table",
    "tableColumns": "standard",
    "processingText": "Loading active modules...",
    "actions": [
      "addModule"
    ]
  },
  {
    "name": "Inactive",
    "path": "inactive",
    "default": true,
    "icon": "tabler:package-off",
    "type": "nameSpace",
    "typeFilter": "S48.SYS.MODULE.INACTIVE",
    "showcount": true,
    "contentArea": "table",
    "tableColumns": "standard",
    "actions": []
  }
]
