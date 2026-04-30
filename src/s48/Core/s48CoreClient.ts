import { s48ReactNativeCoreClient } from './s48Clients/s48ReactNativeClient'
import { s48ReactClient } from './s48Clients/s48ReactClient'


export const loadCoreClient = (): s48ReactClient => {
  return new s48ReactClient()
}

export const loadCoreClientRN = (): s48ReactNativeCoreClient => {
  return new s48ReactNativeCoreClient()
}

export const useCoreClientRN = (): s48ReactNativeCoreClient => {
  return new s48ReactNativeCoreClient()
}

export const useCoreClientReactNative = (): s48ReactNativeCoreClient => {
  return new s48ReactNativeCoreClient()
}

// class s48CoreClient {
//   constructor() {
//     this.API = gqlAPI
//   }

//   createLightObject = (name, nameSpace, parentId) => {
//     const newObj = newLightObject()
//     newObj.objName = name
//     newObj.nameSpace = nameSpace
//     newObj.parentId = parentId
//     return newObj
//   }

//   createObject = (name, nameSpace, parentId) => {

//   }
// }
