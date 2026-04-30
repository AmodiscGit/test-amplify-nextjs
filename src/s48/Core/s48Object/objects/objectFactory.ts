import { merge } from 'lodash'
import { getId } from '../../s48Utilities/idGenerator'
import { getObjectInstance } from './objectInstance'
import { getLightObjectInstance } from './objectLightInstance'
import { s48IncomingObjectInterface } from './objectInterfaces'
import data from 'src/@fake-db/components/data'
//import { getMetaData } from '../../s48MetaData/metaDataManager'

/**
 * Description placeholder
 * @date 5/12/2023 - 9:25:14 AM
 * @param {s48IncomingObjectInterface} dataObject
 * @returns {s48ObjectInterface}
 */
export const makeObjectFromData = async (dataObject: s48IncomingObjectInterface, extensionClass: any = null) => {
  try {
    if (dataObject.nameSpace === 'S48.SYS.SECURITY.USERS.USER') {
      console.log('object factory make USER from DATA', dataObject)
    }

    let obj = getObjectInstance()
    if (dataObject?.subObsJson) {
      try {
        dataObject[`subObs`] = JSON.parse(dataObject.subObsJson)
        if (dataObject.subObs === '' || !dataObject.subObs) {
          dataObject.subObs = {}
        }
      } catch (error) {
        console.error("Could not parse the object's subObsJson")
      }
    }

    merge(obj, dataObject)

    // if (extensionClass) {
    //   //debugger
    //   try {
    //     obj.extension = new extensionClass(obj)
    //     //console.log(`makeObjectFromData: completed wrapped object extension`, obj.extension)
    //   } catch (error) {
    //     console.error('Could not create extension class', error.message)
    //   }
    // }

    //await setMetaData(obj, true)

    return obj
  } catch (error) {
    console.error('makeObjectFromData: Cannot manufacture object from source object...', dataObject)
    console.error('Error', error.message)
  }
}

export const makeEmptyObject = async (
  parentId: string,
  nameSpace: string,
  objName: string,
  siloA: string,
  siloB: string,
  siloC: string,
  siloD: string
) => {
  try {
    //console.log(`objectFactory makeEmptyObject`)
    let obj = getObjectInstance()
    obj.obId = getId()
    obj.vid = 'NEW'
    obj.prvid = ''
    obj.nameSpace = nameSpace ?? 'NONE'
    obj.parentId = parentId ?? 'NONE'
    obj.objName = objName ?? 'New object'
    obj.isNew = true
    //console.log(">>>>> makeEmptyObject result", obj)
    return obj
  } catch (error) {
    console.error('Cannot create empty object...')
    console.error('Error', error.message)
  }
}

export const makeEmptyObjectV2 = async ({
  obId,
  parentId,
  nameSpace,
  objName,
  siloA,
  siloB,
  siloC,
  siloD,
  siloE,
  siloF,
  siloG
}: {
  obId: string
  parentId: string
  nameSpace: string
  objName: string
  siloA: string | null
  siloB: string | null
  siloC: string | null
  siloD: string | null
  siloE: string | null
  siloF: string | null
  siloG: string | null
}) => {
  try {
    let obj = getObjectInstance()
    obj.obId = obId ?? getId()
    obj.vid = 'NEW'
    obj.prvid = ''
    obj.nameSpace = nameSpace ?? 'NONE'
    obj.parentId = parentId ?? 'NONE'
    obj.objName = objName ?? 'New object'
    obj.isNew = true
    obj.siloA = siloA
    obj.siloB = siloB
    obj.siloC = siloC
    obj.siloD = siloD
    return obj
  } catch (error) {
    console.error('Cannot create empty object...')
    console.error('Error', error.message)
  }
}

export const makeLightObjectFromData = async (dataObject: s48IncomingObjectInterface) => {
  //console.log('>>>> makeLightObjectFromData dataObject', dataObject)
  try {
    let obj = getLightObjectInstance()

    // const metaData = await getMetaData(dataObject.nameSpace)
    // obj.metaData = metaData
    merge(obj, dataObject)
    //console.log('>>>> makeLightObjectFromData merges', obj)

    // assuming getMetadata returns a promise
    //console.log(`makeObjectFromData: ObjectFromData metadata`, metadata)
    obj['id'] = obj.obId
    obj['parent'] = obj.parentId
    obj['title'] = obj.objName
    //console.log(`makeLightObjectFromData: completed object`, obj)
    return obj
  } catch (error) {
    console.error('makeObjectFromData: Cannot manufacture object from source object...', dataObject)
    console.error('Error', error.message)
  }
}

export const makeEmptyLightObject = async (parentId: string, nameSpace: string, objName: string) => {
  //console.log('>>>> makeEmptyLightObject')
  try {
    let obj = getLightObjectInstance()
    obj.obId = getId()
    obj.parentId = parentId
    obj.vid = 'NEW'
    obj.prvid = ''
    obj.nameSpace = nameSpace ?? 'NONE'
    obj.objName = objName ?? 'New object'
    return obj
  } catch (error) {
    console.error('Cannot create empty object...')
    console.error('Error', error.message)
  }
}
