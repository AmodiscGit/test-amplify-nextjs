export interface s48ObjectInterface {
  isNew: boolean
  obId: string
  vid: string
  prvid: string
  parentId: string
  objName: string
  environment: string
  props: s48PropInterface[]
  tempProps: {}
  perms: s48Perms[]
  roles: string[]
  seclock: false
  nameSpace: string
  subObs: {} // do not save
  subObsJson: string
  siloA: string
  siloB: string
  siloC: string
  siloD: string
  siloE: string
  siloF: string
  siloG: string
  nodeId: string
  wfId: string
  owner: string
  creator: string
  creatorSub: string
  editor: string
  order: string
  assignedToId: string
  assignStart: string
  assignNote: string
  assignedToGroupId: string
  assignUrgency: string
  assignDeadline: string
  assignedToName: string
  assignedToGroupName: string
  assignedById: string
  createdAt: string
  updatedAt: string
  metaIcon: string
  metaData: any | null | undefined
  children: s48ObjectInterface[] | undefined | any[]
  extension: any
  //readonly updatedAtShort: string
  // newObject(): s48ObjectInterface
  deleteProperty(fieldKey: string): string
  addExtension(classDefinition: any, subProp: string): void
  // createDraft(): Promise<s48ObjectInterface>,
  // saveDraft(): Promise<s48ObjectInterface>,
  // saveDraftToLive(): Promise<s48ObjectInterface>,
  //getMetaData(refresh: boolean): Promise<void>
  saveLive(): Promise<s48ObjectInterface>
  archive(): Promise<boolean>
  move(): Promise<s48ObjectInterface>
  takeOwnership(): Promise<s48ObjectInterface>
  releaseOwnership(): Promise<s48ObjectInterface>
  idAsNumber(): number
  setChildren(children: any[]): void
  getChildren(nameSpace: string): Promise<s48ObjectInterface[]>
  getAncestors(nameSpace: string): Promise<s48ObjectInterface[]>
  clone(): s48ObjectInterface
  setWorkflow(wfId: string, nodeId: string): void
  toJSON(): string
  propsAsString(): string
  setTempProp(key: string, value: string): void
  //getMetaData(nameSpace: string): Promise<any>
  //addSubObj(name: string, value: s48ObjectInterface): void
}

export interface s48PropInterface {
  key: string
  value: any
  type: string
}

export interface s48Perms {
  action: string
  subject: string
}

export interface s48IncomingObjectInterface {
  obId: string
  vid: string
  prvid: string
  parentId: string
  objName: string
  environment: string
  props: s48PropInterface[]
  subObs: {}
  subObsJson: string
  perms: s48Perms[]
  roles: string[]
  lock: false
  nameSpace: string
  metaData: {}
  siloA: string
  siloB: string
  siloC: string
  siloD: string
  owner: string
  creator: string
  creatorSub: string
  editor: string
  order: string
  assignedToId: string
  assignStart: string
  assignNote: string
  assignedToGroupId: string
  assignUrgency: string
  assignDeadline: string
  assignedToName: string
  assignedToGroupName: string
  assignedById: string
  createdAt: string
  updatedAt: string
}
