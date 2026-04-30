import { s48ObjectInterface } from './objectInterfaces'
import { formatISODateShort, formatISODateLong, formatDateTemplate } from '../../s48Utilities/timeUtils'
import { getHash } from '../../s48Utilities/cryptoUtils'
import { gqlAPIListByParentAndName, gqlAPISaveObject } from '../../s48GQL/gqlAPI'
import { cloneDeep } from 'lodash'
// import { tr } from 'date-fns/locale'

/**
 * Description placeholder
 * @date 5/12/2023 - 9:25:36 AM
 * Interface defines the core s48 Object properties and functions
 * @type {s48ObjectInterface}
 */
const objectInterimInstance: s48ObjectInterface = {
  isNew: false,
  obId: '',
  vid: '',
  prvid: '',
  parentId: '',
  objName: '',
  environment: '',
  props: [],
  tempProps: {},
  perms: [],
  roles: [],
  seclock: false,
  nameSpace: '',
  subObs: {},
  subObsJson: '',
  siloA: '',
  siloB: '',
  siloC: '',
  siloD: '',
  siloE: '',
  siloF: '',
  siloG: '',
  nodeId: '',
  wfId: '',
  owner: '',
  creator: '',
  creatorSub: '',
  editor: '',
  order: '',
  assignedToId: 'NA',
  assignStart: 'NA',
  assignNote: '',
  assignedToGroupId: '',
  assignUrgency: '',
  assignDeadline: 'NA',
  assignedToName: '',
  assignedToGroupName: '',
  assignedById: 'NA',
  createdAt: '',
  updatedAt: '',
  metaData: null,
  metaIcon: 'ic:sharp-data-object',
  children: [],
  extension: {},
  addExtension(classDefinition: any, subProp: string): void {
    try {
      this.extension = new classDefinition(this)
    } catch (error) {
      console.error('Error adding extension', error.message)
    }
  },
  idAsNumber(): number {
    return parseInt(this.obId, 36)
  },
  propsAsString(): string {
    const nullProcessed = processNulls(this.props)

    const result = JSON.stringify(nullProcessed)
      .replace(/"key":/g, 'key:')
      .replace(/"value":/g, 'value:')
      .replace(/"type":/g, 'type:')
    return result
  },
  setTempProp(key, value): void {
    this.tempProps[key] = value
  },
  deleteProperty(fieldKey: string): string {
    delete this[fieldKey]
    return 'OK'
  },
  // async getMetaData(): Promise<any> {
  //   if (!this.metaData) {
  //     const metaD = await loadMetaData(this.nameSpace)
  //     this.metaData = metaD
  //   }
  //   return this.metaData
  // },
  async saveLive(): Promise<s48ObjectInterface> {
    try {
      const saved = await gqlAPISaveObject(this)
      return saved
    } catch (error) {
      console.error('Error saving object', error.message)
    }
  },
  archive(): Promise<boolean> {
    return null
  },
  move(): Promise<s48ObjectInterface> {
    return null
  },
  takeOwnership(): Promise<s48ObjectInterface> {
    return null
  },
  releaseOwnership(): Promise<s48ObjectInterface> {
    return null
  },
  async getChildren(nameSpace: string): Promise<s48ObjectInterface[]> {
    const childrenResult = await gqlAPIListByParentAndName(this.obId)
    //console.log('getChildren childrenResult', childrenResult)
    this.children = childrenResult['objects']
    return null
  },
  setWorkflow(wfId: string, nodeId: string) {
    console.log(`objectInstance Setting workflow`, wfId, nodeId)
    this.wfId = wfId
    this.nodeId = nodeId
    return null
  },
  setChildren(children: []) {
    this.children = children
    return null
  },
  async getAncestors(nameSpace: string): Promise<s48ObjectInterface[]> {
    return null
  },
  clone(): s48ObjectInterface {
    return null
  },
  toJSON(): string {
    try {
      return JSON.stringify(this)
    } catch (error) {
      return 'Error stringifying'
    }
  }
  // addSubObj(name: string, value: s48ObjectInterface): void {
  //   this.subObs[name] = value
  //   try {
  //     const subOpsJson = JSON.stringify(this.subOps)
  //     this.subObsJson = subOpsJson
  //   } catch (error) {
  //     console.error("Error parsing this.subOps")
  //   }
  //   throw new Error('Function not implemented.')
  // }
}

const processNulls = props => {
  return props.filter(item => item.value !== null && item.value !== undefined)
}

/**
 * Description placeholder
 * @date 5/12/2023 - 9:25:36 AM
 * Returns an instance of the s48 object interface
 * @returns {s48ObjectInterface}
 */
export const getObjectInstance = (): s48ObjectInterface => {
  const initialized = cloneDeep(objectInterimInstance)

  const createProxy = (target: s48ObjectInterface): s48ObjectInterface => {
    function buildFreeText() {
      if (target.props.length) {
        let searchString = ''
        //console.log(`props`, target.props)
        target.props.forEach(prop => {
          try {
            if (prop.value) {
              searchString = `${searchString} ${prop.value.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, '')}`
            }
          } catch (error) {
            console.error('Search string', error.message)
          }
        })
       // const objName = target.objName ? target.objName.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, ' ') : ''
        searchString = `${searchString} ${target.objName.toLowerCase()} ${target.obId} ${target?.siloA} ${target?.siloB} ${target?.siloC} ${target?.siloD} ${target?.siloE} ${target?.siloF} ${target?.siloG} ${target?.subObsJson}`
        //console.log("buildFreeText()", searchString)
        return searchString
      }
      // console.log("buildFreeText() NO TEXT")
      return ''
    }

    const proxy = new Proxy(target, {
      get(target, prop, receiver) {
        prop = prop.toString()

        if (prop === 's48FreeText') {
          //console.log(`Object FreeText Asked for`)
          return buildFreeText()
        }

        if (prop.startsWith('subObs.')) {
          let keys = prop.split('.').slice(1) // Extract keys from dot-notation
          let current = target.subObs
          for (let key of keys) {
            if (current[key] === undefined) {
              return undefined // If any key in the chain doesn't exist, return undefined
            }
            current = current[key]
          }
          return current // Return the final value
        }

        if (Reflect.has(target, prop)) {
          return Reflect.get(target, prop, receiver)
        }
        const specGets = getSpecificGets(prop, target)
        if (specGets) return specGets
        if (target.props.length) {
          const property = target.props.find(item => item.key === prop)
          return property ? property.value : undefined
        } else {
          return undefined
        }
      },
      set(target, prop, value, receiver) {
        try {
          //console.log('Object instance set target, prop', target, prop)
          prop = prop.toString()
          value = typeof value === 'number' ? String(value) : value

          //console.log("Object instance set target, prop", target, prop)

          // Handling the dynamic setting of properties under 'subObs'
          if (prop.startsWith('subObs.')) {
            //console.log("Setting subOb property")
            let keys = prop.split('.').slice(1) // Exclude 'subObs' and get the rest
            let current = target.subObs
            while (keys.length > 1) {
              let key = keys.shift()
              if (!current[key]) {
                current[key] = {} // Create a new object if it doesn't exist
              }
              current = current[key]
            }
            current[keys[0]] = value // Set the final property
            //console.log(`Target post subOb edit...`, target)
            try {
              const subObsJSON = JSON.stringify(target.subObs)
              target.subObsJson = subObsJSON
            } catch (error) {}
            return true
          }

          if (Reflect.has(target, prop)) {
            // If it's an object property, handle it directly.
            if (prop === 'metaData') {
              console.log(`Reflect found metadata, value`, value)
            }
            target[prop] = value
            //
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
            // 'siloA',
            // 'siloB',
            // 'siloC',
            // 'siloD',
            'nodeId',
            'wfId',
            'subObs'
          ]
          if (blockedProperties.includes(prop)) {
            //console.warn(`Setting ${prop} to the props array is not allowed.`);
            return false // Prevent setting the property directly in target.props
          }

          let property = undefined
          if (target.props.length) {
            property = target.props.find(item => item.key === prop)
          }
          const valueType = determineType(value)
          if (property) {
            //console.log('?? Proxy Setting object property')
            property.value = value
            property.type = valueType
          } else {
            //console.log('Proxy Setting custom')
            target.props.push({ key: prop, value: value, type: valueType })
          }
          return true
        } catch (error) {
          console.warn('Error setting property in core objectInstance', error.message)
        }
      },
      deleteProperty(target, prop) {
        // Intercept attempts to delete a property
        const isPropKey = typeof prop === 'string' && target.props.some(p => p.key === prop)
        if (isPropKey) {
          // Find the index of the item in the props array
          const index = target.props.findIndex(p => p.key === prop)
          if (index > -1) {
            // Remove the item from the props array without reassigning it
            target.props.splice(index, 1)
            return true // Indicate that the deletion was successful
          }
        }
        // Fallback for properties not found or not matching the condition
        return false
      }
    })

    target.clone = () => {
      const clonedTarget = cloneDeep(target)
      return createProxy(clonedTarget)
    }

    return proxy
  }

  function determineType(param) {
    //console.log('determining property type', param)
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

  function formatRelativeTime(isoDate: string): string {
    if (!isoDate) return ''
    const date = new Date(isoDate)
    if (isNaN(date.getTime())) return ''

    const now = new Date()
    const diffMs = date.getTime() - now.getTime()
    const absDiffMs = Math.abs(diffMs)
    const isFuture = diffMs > 0

    const mins = Math.round(absDiffMs / (1000 * 60))
    const hours = Math.floor(absDiffMs / (1000 * 60 * 60))
    const minsRemainder = Math.round((absDiffMs % (1000 * 60 * 60)) / (1000 * 60))
    const days = Math.floor(absDiffMs / (1000 * 60 * 60 * 24))

    if (absDiffMs < 60 * 60 * 1000) {
      // within the hour
      if (mins <= 1) return isFuture ? 'in 1 min' : '1 min ago'
      return isFuture ? `in ${mins} mins` : `${mins} mins ago`
    } else if (absDiffMs < 12 * 60 * 60 * 1000) {
      // within 12 hours
      let str = ''
      if (hours > 0) str += `${hours} hour${hours > 1 ? 's' : ''}`
      if (minsRemainder > 0) str += (str ? ' ' : '') + `${minsRemainder} min${minsRemainder > 1 ? 's' : ''}`
      return isFuture ? `in ${str}` : `${str} ago`
    } else if (absDiffMs < 24 * 60 * 60 * 1000) {
      // within 24 hours
      const dateStr = date.toLocaleDateString('en-GB')
      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      return `${dateStr} ${timeStr}`
    } else if (absDiffMs < 7 * 24 * 60 * 60 * 1000) {
      // within 1 week
      if (days === 1) return isFuture ? 'in 1 day' : '1 day ago'
      return isFuture ? `in ${days} days` : `${days} days ago`
    } else {
      // over 1 week
      return date.toLocaleDateString('en-GB')
    }
  }

  const getSpecificGets = (prop: string, target: s48ObjectInterface) => {
    switch (prop) {
      case 'createdAtTime':
        return formatDateTemplate(target.createdAt, 'hh:mi')
      case 'createdAtMin':
        return formatDateTemplate(target.createdAt, 'dd mm YY')
      case 'createdAtShort':
        return formatISODateShort(target.createdAt)
      case 'createdAtLong':
        return formatISODateLong(target.createdAt)
      case 'updatedAtShort':
        return formatISODateShort(target.updatedAt)
      case 'updatedAtRelative':
        return formatRelativeTime(target.updatedAt)
      case 'updatedAtComplex':
        return formatISODateShort(target.updatedAt)
      case 'updatedAtLong':
        return formatISODateLong(target.updatedAt)
      case 'hash':
        try {
          let hashString = JSON.stringify(target.props.map(item => item.value))
          hashString = `${hashString}${target.subObsJson}${target.objName}${target.nameSpace}${target.parentId}${target?.siloA}${target?.siloB}${target?.siloC}${target?.siloD}${target?.siloE}${target?.siloF}${target?.siloG}`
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
