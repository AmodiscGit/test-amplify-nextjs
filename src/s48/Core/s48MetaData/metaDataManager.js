import { gqlAPIGetById } from '../s48GQL/gqlAPI'
import { loadHardMeta } from 'src/s48/MetaData/hardMetaData/hardMetaLoader'

// Cache object to store responses and promises separately
const metaDataCache = {
  data: {},
  promises: {},
  ttl: 4000, // TTL in milliseconds (4 seconds)

  set(key, value) {
    const entry = {
      value: value,
      expiry: Date.now() + this.ttl
    }
    this.data[key] = entry
    // Optionally, leave the promise intact or clear it if you want
    // delete this.promises[key]
  },

  get(key) {
    const entry = this.data[key]
    if (entry && Date.now() <= entry.expiry) {
      return entry.value
    }
    return null
  },

  // Gets the cached promise for an ongoing request
  getPromise(key) {
    return this.promises[key]
  },

  setPromise(key, promise) {
    this.promises[key] = promise
  },

  // Clear only the cached data (for example, on expiry or manual refresh)
  clearData(key) {
    delete this.data[key]
  },

  // Clear only the promise cache (if needed)
  clearPromise(key) {
    delete this.promises[key]
  },

  // Clear both if that is absolutely desired.
  clearAll(key) {
    this.clearData(key)
    this.clearPromise(key)
  }
}

const fetchReuseCounts = {}

export const clearMetadataCache = key => {
  console.log(`>>>> clearMetadataCache`, key)
  metaDataCache.clearAll(key)
}

export const fetchBlankMetaData = () => {
  return loadHardMeta('BLANK')
}

//Calls the API to fetch metadata for a given namespace.

export const fetchMetaData = async nameSpace => {
  //NO Longer caches - up to the implementer to cache
  //console.log(`metadataManager fetchMetaData`, nameSpace)
  if (!nameSpace) {
    return null
  }
  try {
    if (nameSpace.indexOf('>>') !== -1) {
      nameSpace = nameSpace.split('>>')[0]
    }

    if (nameSpace.indexOf('S48.SYS') > -1) {
      const hardMeta = loadHardMeta(nameSpace)
      ///console.log(`///////// getMetaData HARD METADATA`, hardMeta)

      if (hardMeta) {
        return hardMeta
      }
    }

    if (nameSpace === 'S48.SYS.METADATA') {
      throw new Error(`Should not be here - as it should be handled by the hardMetaLoader`)
    }

    const metadataKey = `METADATA||${nameSpace}`

    const metaDataQuery = await gqlAPIGetById(metadataKey)
    if (metaDataQuery?.object) {
      const metaData = makeMetaDataObjectFromData(metaDataQuery.object)
      return metaData
    }
  } catch (error) {
    console.error(`Error fetching metadata for ${nameSpace}:`, error)
  }
}

export const getMetaData = async nameSpace => {
  throw new Error(`getMetadata is depricated. Use fetchMetaData instead.`)
}

export const makeMetaDataObjectFromData = dataObject => {
  const blankMetaData = {
    obId: '',
    vid: '',
    icon: '',
    taskbartip: '',
    properties: [],
    actions: [],
    useCustomTemplate: 'false',
    templates: [],
    permissions: [],
    allowedparents: [],
    windowWidth: null,
    windowHeight: null,
    moduleURL: ''
  }

  const newInstance = { ...blankMetaData }
  try {
    newInstance.obId = dataObject.obId
  } catch (error) {}
  try {
    newInstance.vid = dataObject.vid
  } catch (error) {}
  try {
    newInstance.icon = dataObject['icon']
  } catch (error) {}
  try {
    newInstance.moduleURL = dataObject['moduleurl']
  } catch (error) {}
  try {
    newInstance.taskbartip = dataObject['taskbartip']
  } catch (error) {}
  try {
    newInstance.titledisplay = dataObject['titledisplay']
  } catch (error) {}
  try {
    newInstance.windowWidth = +dataObject['windowwidth']
  } catch (error) {}
  try {
    newInstance.childLimit = +dataObject['childLimit']
  } catch (error) {}
  try {
    newInstance.windowHeight = +dataObject['windowheight']
  } catch (error) {}
  try {
    newInstance.infoColor = dataObject['infocolor']
  } catch (error) {}
  try {
    newInstance.useCustomTemplate = dataObject['usecustomtemplate'] === 'true'
  } catch (error) {}
  try {
    newInstance.properties = JSON.parse(dataObject['properties'])
  } catch (error) {}
  try {
    newInstance.disableSave = dataObject['disabledefaultsave'] ?? 'false'
  } catch (error) {}
  try {
    newInstance.disableInvalidSave = dataObject['diableinvalidsave'] ?? 'false'
  } catch (error) {}

  try {
    newInstance.actions = JSON.parse(dataObject['defaultactions'])
  } catch (error) {}
  try {
    newInstance.allowedparents = JSON.parse(dataObject['allowedparants'])
  } catch (error) {}
  try {
    newInstance.templates = JSON.parse(dataObject['templates'])
  } catch (error) {}
  try {
    newInstance.permissions = JSON.parse(dataObject['permissions'])
  } catch (error) {}
  return newInstance
}
