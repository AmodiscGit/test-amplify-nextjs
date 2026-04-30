//create, createChild, transform, archive, duplicate, move, invokeWorkflow,
// invokeWorkflow calls workflowStoreFuncs.initializeWorkflow({ data: dynamicAction })
//the action structure for invoke is:
// {
//   wfId: 'the workflow ID',
//   object: 'an optional structured object - these properties will be sent as params to the workflow init'
//   openWindow: true, // defaults to false if not set
// }
