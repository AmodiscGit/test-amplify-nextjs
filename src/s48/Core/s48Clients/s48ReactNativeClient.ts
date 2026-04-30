import * as gqlRNAPI from '../s48GQL/gqlAPIRN'
import { newLightObject, s48SuperLightObject } from '../s48SuperLightObject/s48LightObject'
import { FileManager } from './clientClasses/FileManager'

export const useReactNativeClient = () => {
  return new s48ReactNativeCoreClient()
}

export class s48ReactNativeCoreClient {
  API: typeof gqlRNAPI
  files: FileManager
  constructor() {
    this.API = gqlRNAPI
    this.files = new FileManager()
  }

  //Copies the object locally (in memory without persisting to the  back end)
  //the object will be identical other than the object identifiers
  copyObject = (obj: s48SuperLightObject): s48SuperLightObject => {
    return obj
  }

  //Creates a new object in memory that can then be edited and saved to the API
  createObject = (name: string, nameSpace: string, parentId: string): s48SuperLightObject => {
    const newObj = newLightObject()
    newObj.objName = name
    newObj.nameSpace = nameSpace
    newObj.parentId = parentId
    return newObj
  }

  //Saves the object passed into the function
  //It returns the new Version of the object.
  //its important to start using the returned version of the object
  //If you try to edit and save the older version it will not save
  saveObjectAPI = async (obj: s48SuperLightObject): Promise<s48SuperLightObject> => {
    //const query = await obj
    throw new Error(`Not yet implemented`)
    return null
  }

  archiveObjectAPI = async (obId: string): Promise<boolean> => {
    throw new Error(`Not yet implemented`)
    return null
  }

  getObjectAPI = async (obId: string, useCache = true): Promise<s48SuperLightObject> => {
    const query = await this.API.gqlAPIGetById(obId, useCache)
    return query?.object
  }

  listChildrenAPI = async (parentId: string, name = null): Promise<[s48SuperLightObject]> => {
    const query = await this.API.gqlAPIListByParentAndName(parentId, name)
    return query?.objects
  }

  listByNameSpaceAPI = async (parentId: string, name = null): Promise<[s48SuperLightObject]> => {
    const query = await this.API.gqlAPIListByNameSpaceAndName(parentId, name)
    return query?.objects
  }

}
