export interface s48ObjectLightInterface {
  obId: string
  parentId: string
  vid: string
  prvid: string
  objName: string
  props: s48PropInterface[]
  nameSpace: string
  creator: string
  editor: string
  order: string
  createdAt: string
  updatedAt: string
  metaIcon: string
  siloA: string
  siloB: string
  siloC: string
  siloD: string
  siloE: string
  siloF: string
  siloG: string
  metaData: any | null | undefined
  children: any[]
  // getMetaData(nameSpace: string): Promise<any>
}

export interface s48PropInterface {
  key: string
  value: any
  type: string
}
