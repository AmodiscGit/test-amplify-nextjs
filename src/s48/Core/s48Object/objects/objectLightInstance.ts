import { s48ObjectLightInterface } from './objectLightInterface'
import { formatISODateShort, formatISODateLong } from '../../s48Utilities/timeUtils'
import { getHash } from '../../s48Utilities/cryptoUtils'
//import { fetchMetaData } from '../metaData/metaData'
import { cloneDeep } from 'lodash'

/**
 * Description placeholder
 * @date 5/12/2023 - 9:25:36 AM
 * Interface defines the core s48 Object properties and functions
 * @type {s48ObjectLightInterface}
 */
const objectInterimInstance: s48ObjectLightInterface = {
  obId: '',
  parentId: '',
  vid: '',
  prvid: '',
  objName: '',
  props: [],
  siloA: '',
  siloB: '',
  siloC: '',
  siloD: '',
  siloE: '',
  siloF: '',
  siloG: '',
  nameSpace: '',
  creator: '',
  editor: '',
  order: '',
  createdAt: '',
  updatedAt: '',
  metaIcon: '',
  metaData: undefined,
  children: []
  // getMetaData(nameSpace: string): Promise<any> {
  //   return null //this can be implemented in any libararies using this
  // }
}

/**
 * Description placeholder
 * @date 5/12/2023 - 9:25:36 AM
 * Returns an instance of the s48 object interface
 * @returns {s48ObjectLightInterface}
 */
export const getLightObjectInstance = (): s48ObjectLightInterface => {
  const initialized = cloneDeep(objectInterimInstance)

  const createProxy = (target: s48ObjectLightInterface): s48ObjectLightInterface => {
    const proxy = new Proxy(target, {
      get(target, prop, receiver) {
        prop = prop.toString()
        if (Reflect.has(target, prop)) {
          return Reflect.get(target, prop, receiver)
        }
        const specGets = getSpecifiedGets(prop, target)
        if (specGets) return specGets
        if (target.props.length) {
          const property = target.props.find(item => item.key === prop)
          return property ? property.value : undefined
        } else {
          return undefined
        }
      },
      set(target, prop, value, receiver) {
        prop = prop.toString()
        value = value
        if (Reflect.has(target, prop)) {
          // If it's an object property, handle it directly.
          target[prop] = value
          return true
        }

        const blockedProperties = [
          'parentId',
          'assignedToGroupId',
          'assignedToId',
          'assignedToGroupName',
          'assignedToName',
          'environment',
          'perms',
          'siloA',
          'siloB',
          'siloC',
          'siloD',
          'siloE',
          'siloF',
          'siloG'
        ]
        if (blockedProperties.includes(prop)) {
          //console.count(`Setting ${prop} to the props array is not allowed.`);
          return false // Prevent setting the property directly in target.props
        }

        let property = undefined
        if (target.props.length) {
          property = target.props.find(item => item.key === prop)
        }
        const valueType = determineType(value, prop)
        if (property) {
          //console.log('Proxy Setting object property')
          property.value = value
          property.type = valueType
        } else {
          //console.log('Proxy Setting custom')
          target.props.push({ key: prop, value: value, type: valueType })
        }
        return true
      }
    })
    return proxy
  }

  function determineType(param: string, prop: string) {
    //console.log('determining property type', param)
    if (prop.indexOf('ABIL') > -1) {
      return 'ABIL'
    }
    if (parseFloat(param)) {
      //console.log('Number')
      return 'NUM'
    } else if (typeof param === 'string') {
      try {
        const parsedJSON = JSON.parse(param)
        if (typeof parsedJSON === 'object') {
          return 'JSON'
        }
      } catch (error) {
        //console.log('JSON parse error')
        return 'STR'
      }
    }
    return 'STR' // Default to String if not a number or string
  }

  const getSpecifiedGets = (prop: string, target: s48ObjectLightInterface) => {
    switch (prop) {
      case 'createdAtShort':
        return formatISODateShort(target.createdAt)
      case 'createdAtLong':
        return formatISODateLong(target.createdAt)
      case 'updatedAtShort':
        return formatISODateShort(target.updatedAt)
      case 'updatedAtLong':
        return formatISODateLong(target.updatedAt)
      case 'hash':
        try {
          let hashString = JSON.stringify(target.props)
          hashString = `${hashString}${target.objName}${target.nameSpace}`
          return getHash(hashString)
        } catch (error) {
          console.log('Error hashing', error.message)
          return null
        }
      default:
        break
    }
  }

  const objectInstance = createProxy(initialized)

  return objectInstance
}
