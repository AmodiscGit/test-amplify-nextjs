import { formatISODateShort, formatISODateLong } from '../s48Utilities/timeUtils'
import { getHash } from '../s48Utilities/cryptoUtils'

export const superLightInstance = object => {
  try {
    return new s48SuperLightObject(object)
  } catch (error) {
    console.error(`superLightInstance construction error`, error.message)
  }
}

export const newLightObject = () => {
  return new s48SuperLightObject()
}

export class s48SuperLightObject {
  constructor(dataIn) {
    this.#defineReadOnlyProperty('isNew', dataIn?.isNew ?? false)
    this.#defineReadOnlyProperty('obId', dataIn?.obId)
    this.#defineReadOnlyProperty('vid', dataIn?.vid)
    this.#defineReadOnlyProperty('nodeId', dataIn?.nodeId)
    this.#defineReadOnlyProperty('wfId', dataIn?.wfId)
    this.#defineReadOnlyProperty('prvid', dataIn?.prvid)
    this.#defineReadOnlyProperty('assignDeadline', dataIn?.assignDeadline)
    this.#defineReadOnlyProperty('assignNote', dataIn?.assignNote)
    this.#defineReadOnlyProperty('assignStart', dataIn?.assignStart)
    this.#defineReadOnlyProperty('assignUrgency', dataIn?.assignUrgency)
    this.#defineReadOnlyProperty('assignedById', dataIn?.assignedById)
    this.#defineReadOnlyProperty('assignedToGroupId', dataIn?.assignedToGroupId)
    this.#defineReadOnlyProperty('assignedToGroupName', dataIn?.assignedToGroupName)
    this.#defineReadOnlyProperty('assignedToId', dataIn?.assignedToId)
    this.#defineReadOnlyProperty('assignedToName', dataIn?.assignedToName)
    this.#defineReadOnlyProperty('createdAt', dataIn?.createdAt)
    this.#defineReadOnlyProperty('creator', dataIn?.creator)
    this.#defineReadOnlyProperty('creatorSub', dataIn?.creatorSub)
    this.#defineReadOnlyProperty('editor', dataIn?.editor)
    this.#defineReadOnlyProperty('updatedAt', dataIn?.updatedAt)
    this.#defineReadOnlyProperty('perms', dataIn?.perms ?? [])
    this.#defineReadOnlyProperty('props', dataIn?.props ?? [])
    this.#defineReadOnlyProperty('environment', dataIn?.environment)

    this.objName = dataIn?.objName
    this.subObs = dataIn?.subObs
    this.nameSpace = dataIn?.nameSpace
    this.parentId = dataIn?.parentId
    this.order = dataIn?.order
    this.siloA = dataIn?.siloA
    this.siloB = dataIn?.siloB
    this.siloC = dataIn?.siloC
    this.siloD = dataIn?.siloD
    this.siloE = dataIn?.siloE
    this.siloF = dataIn?.siloF
    this.metaData = null
    if (this?.props) {
      this.props.forEach(prop => {
        this[prop.key] = this.#parseValue(prop.value)
      })
    }
  }

  setProp = (key, value) => {
    const nativeProps = [
      'objName',
      'nameSpace',
      'parentId',
      'order',
      'siloA',
      'siloB',
      'siloC',
      'siloD',
      'siloE',
      'siloF'
    ]
    const isNative = nativeProps.includes(key)
    if (isNative) {
      //Update a native key
      this[key] = value
      return this.clone()
    }

    const index = this.props.findIndex(prop => prop.key === key)
    if (index > -1) {
      // Update existing key
      this.props[index].value = value
      this[key] = value
    } else {
      // Add new key-value pair
      this.props.push({ key, value })
      this[key] = value
    }
    return this.clone()
  }

  save = async () => {
    throw new Error(`Save not implemented yet - will return saved version of itself`)
  }
  archive = async () => {
    throw new Error(`Archive not implemented yet`)
  }
  move = async parentId => {
    throw new Error(`move not implemented yet`)
  }
  getParent = async () => {
    throw new Error(`getParent not implemented yet. Gets its immediate parent`)
  }
  getAncestors = async (nameSpaceStop = null, depth = null) => {
    throw new Error(`getAncestors not implemented yet`)
  }
  listChildren = async (nameSpace = null) => {
    throw new Error(`listChildren not implemented yet`)
  }
  setPermission = () => {
    throw new Error(`setPermission not implemented yet`)
  }

  clone() {
    return superLightInstance(this)
  }

  propsAsString() {
    const nullProcessed = this.#processNulls(this.props)

    const result = JSON.stringify(nullProcessed)
      .replace(/"key":/g, 'key:')
      .replace(/"value":/g, 'value:')
      .replace(/"type":/g, 'type:')
    return result
  }

  get hash() {
    try {
      let hashString = JSON.stringify(this.propsAsString)
      hashString = `${hashString}${this.objName}${this.nameSpace}${this.parentId}${this?.siloA}${this?.siloB}${this?.siloC}${this?.siloD}${this?.siloE}${this?.siloF}`
      return getHash(hashString)
    } catch (error) {
      console.log('Error hashing', error.message)
      return null
    }
  }

  get createDateLong() {
    return formatISODateLong(this.createdAt)
  }

  get createDateShort() {
    return formatISODateShort(this.createdAt)
  }
  get updateDateLong() {
    return formatISODateLong(this.updatedAt)
  }

  get updateDateShort() {
    return formatISODateShort(this.updatedAt)
  }

  get s48FreeText() {
    if (!this.freeText) {
      this.freeText = this.buildFreeText()
    }
    return this.freeText
  }

  buildFreeText() {
    if (this.props.length) {
      let searchString = ''
      this.props.forEach(prop => {
        try {
          if (prop.value) {
            searchString = `${searchString} ${prop.value.toLowerCase().replace(/[^a-zA-Z0-9\s]/g, '')}`
          }
        } catch (error) {
          console.error('Search string', error.message)
        }
      })
      searchString = `${searchString} ${this.obId} ${this?.siloA} ${this?.siloB} ${this?.siloC} ${this?.siloD} ${this?.siloE} ${this?.siloF} ${this?.subObsJson}`
      return searchString
    }
    return ''
  }

  #defineReadOnlyProperty(propName, value) {
    if (value) {
      Object.defineProperty(this, propName, {
        value: value,
        writable: false, // Makes the property read-only
        enumerable: true, // Property shows up during enumeration
        configurable: false // Cannot delete or redefine the property
      })
    }
  }

  #parseValue(value) {
    try {
      // Attempt to parse JSON if the value is a JSON string
      return JSON.parse(value)
    } catch {
      // Return the value as is if it's not JSON
      return value
    }
  }

  #processNulls(props) {
    return props.filter(item => item.value !== null && item.value !== undefined)
  }
}
