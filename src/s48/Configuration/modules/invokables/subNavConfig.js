export const subNavConfig = [
  {
    name: 'Active',
    path: 'live',
    default: true,
    icon: 'tabler:package',
    listType: 'nameSpaceLists',
    typeFilter: 'S48.SYS.INVOKABLE.LAMBDA',
    showCount: true,
    contentArea: 'table',
    tableColumns: 'invokableLambdaTable',
    processingText: 'Loading active invokables...',
    actions: []
  }
]
