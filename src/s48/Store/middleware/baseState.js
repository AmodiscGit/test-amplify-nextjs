export const baseState = {
  //app settings
  processingMessage: null,
  config: null,
  instanceId: '',
  stateName: '',
  appTitle: '',
  appIcon: '',
  rootNS: null,
  appRoot: null,
  workingRoot: null,
  isWindow: false,
  windowId: null,
  appPath: '',
  defaultCreateNS: null,
  defaultCreateText: null,
  //data
  rootList: [],
  objectList: [],
  objectListFiltered: null,
  objectQueryLists: {}, //can store results of queries under a key name
  treeStructure: null,
  treeStructureNested: null,
  treeStructureFlattened: null,
  selectedObject: null,
  formObjectObId: null,
  formObjectVid: null,
  formObject: null,
  formObjectEdit: false,
  lastSavedObject: null,
  infoObject: null, //used for displaying read only info object
  selectedHistory: [],
  //secondary object stuff
  selectedObjectSecondary: null,
  //workflow stuff
  workflowRootList: null,
  selectedWorkflowRoot: null,
  selectedWfObjectList: [],
  selectedWfObjectListFilterName: null,
  selectedWfObjectListsFiltered: {}, //named filtered lists... (can be set in config)
  selectedWfObjectListsDisplay: [],
  selectedWfNodeObjectList: [],
  selectedWfNodeObjectListsFiltered: {}, //named filtered lists...
  selectedWfUserNodesList: [],
  selectedWfNodeObject: null,
  selectedWfNodeActions: null,
  selectedWfLayoutObject: null,
  workflowItemLogList: [],
  workflowRootLogList: [],
  workflowReportBuildStatus: null,
  wfLayout: null,
  formValidation: { valid: false, messages: [], propMessages: {}, allMessages: [] },
  //Property / template editing and management
  propEditing: {
    workingTemplateId: null,
    originalTemplateObj: null, //Just the template object
    originalTemplate: null, //the template as an object
    editTemplate: null,
    templateEdited: false,
    originalProp: null,
    editProp: null,
    editCalc: null,
    nodeObject: null,
    workingNodeId: null,
    originalOverrides: null, //the overrides from the node
    editOverrides: null, //the edited overrides from the node
    originalPropOverride: null, //the specific overrides
    editPropOverride: null,
    editPropOverrideKey: null, //the specific overrides
    overridesEdited: false
  },
  //Ticket stuff (for selected object)
  selectedTicket: null,
  openTicketList: [],
  closedTicketList: [],
  selectedTicketChats: [],
  //GUI Stuff
  uiVars: {},
  customContentAreaControl: null,
  selectedNote: null,
  notes: {}, //to handle notes in an admin... will be relevant to the selectedObject but grouped by key of note {notes2 : [{}], notes3: [{}]}
  toastEvent: null,
  saveDialogVisible: false,
  uiInfoMessage: null,
  uiWarningMessage: null,
  uiErrorMessage: null,
  lookupLists: {},
  searchQuery: null,
  drawerOpen: false,
  mainTab: `tab0`,
  drawerTab: 'FORM',
  objectJSONTab: 'OBJECT',
  selectedChildObjects: [],
  childrenFound: -1,
  historyObjects: [],
  currentPath: [],
  storeLock: false
}
