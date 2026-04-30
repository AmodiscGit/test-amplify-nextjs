import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { isVisibleCalc } from './propVisibility'
import { modPropPerms } from './propUpdatability'
import { cloneDeep } from 'lodash'
import chalk from 'chalk'

const enableLogs = false

const logInfo = (message, object = {}) => {
  if (enableLogs) {
    console.log(chalk.whiteBright.bgGray(`TEMPLATE RENDERER ${message}`), object)
  }
}
const logError = (message, error) => console.error(chalk.redBright(`Error: ${message}`), error?.message)

const applyTemplateOverridesToItem = (item, templateOverrides) => {
  if (templateOverrides) {
    //log(`has templateOverrides  ${item?.label ?? item.key} templateOverrides`, templateOverrides)
    const overrides = templateOverrides[item.key]
    if (overrides) {
      //log(`has override for this key  ${item?.label ?? item.key} overrides`, overrides)
      // Merge the overrides into the item, excluding the "key" property from being altered
      const alteredItem = { ...item, ...overrides }
      alteredItem[`overrides`] = overrides
      //log(`altered item`, alteredItem)
      return alteredItem
    }
  }
  return cloneDeep(item) // Return the item unchanged if there are no overrides for it
}

// Utility function to fetch a chunk by its obId
// Utility function to fetch a chunk by its obId
const fetchChunk = async obId => {
  try {
    const response = await gqlAPI.gqlAPIGetById(obId)
    if (response && response.object && response.object.template) {
      const template = JSON.parse(response.object.template)
      logInfo(`chunk template`, template)
      return template // Ensure this returns an object or array
    } else {
      logError(`Chunk data not found for ${obId}`, {})
      return null
    }
  } catch (error) {
    logError(`Error fetching chunk ${obId}`, error)
    return null
  }
}

const processNestedControls = async (controls, props, user, tid, devMode) => {
  //log(`processNestedControls props`, props)
  const processedControls = []
  for (const control of controls) {
    const controlWithOverrides = applyTemplateOverridesToItem(control, props.templateOverrides)
    try {
      controlWithOverrides['tid'] = tid
    } catch (error) {}

    if (devMode !== true && !isVisibleCalc({ prop: controlWithOverrides, formObject: props.formObject })) {
      continue // Skip processing this control if it's not visible
    }

    const processedControl = await processControlOrChunk(controlWithOverrides, { ...props }, user, tid)

    //log('processNestedControls processedControl', processedControl)

    if (Array.isArray(processedControl)) {
      processedControls.push(...processedControl)
    } else if (processedControl !== null) {
      processedControls.push(processedControl)
    }
  }
  return processedControls.filter(Boolean)
}

const processControlOrChunk = async (item, props, user, tid, devMode) => {
  //log(`processControlOrChunk item`, item)
  let itemWithOverrides = applyTemplateOverridesToItem(item, props.templateOverrides)
  //log("itemWithOverrides", itemWithOverrides)
  try {
    itemWithOverrides['tid'] = tid
  } catch (error) {}

  // Perform the visibility check using isVisibleCalc
  let isVisible = isVisibleCalc({ prop: itemWithOverrides, formObject: props.formObject }) ////////

  if (devMode !== true && !isVisible) {
    // If isVisibleCalc returns false, skip this item by returning null
    return null
  }

  //NOW WE CHECK THE PERMISSIONS....
  itemWithOverrides = modPropPerms({ prop: itemWithOverrides, user: user })
  //console.log(`Post modPropPerms`, itemWithOverrides)

  // if (itemWithOverrides?.validation && itemWithOverrides?.readonly !== true && itemWithOverrides.visible !== false) {
  //   //console.log(`Pushing item to validation list`, itemWithOverrides)
  //   validationList.push(itemWithOverrides)
  // }

  if (itemWithOverrides.type === 'CHUNK' && itemWithOverrides.visible !== false) {
    //console.log('>> CHUNK itemWithOverrides', itemWithOverrides)
    const chunkTemplate = await fetchChunk(itemWithOverrides.obId)
    if (chunkTemplate) {
      const processedControls = await renderTemplate({
        ...props,
        user: user,
        template: chunkTemplate,
        tid: itemWithOverrides.obId,
        devMode
      })
      return processedControls.templateBuild
    } else {
      return null
    }
  } else if (itemWithOverrides.controls && Array.isArray(itemWithOverrides.controls)) {
    // Process nested controls if present
    itemWithOverrides.controls = await processNestedControls(itemWithOverrides.controls, props, user, tid, devMode)
    try {
      itemWithOverrides['tid'] = tid
    } catch (error) {}

    //log(`processControlOrChunk Result of processing one control... `, itemWithOverrides)
    return itemWithOverrides
  } else {
    // Apply visibility and updatability logic here, if applicable
    try {
      itemWithOverrides['tid'] = tid
    } catch (error) {}

    return itemWithOverrides // Directly return the item if it's not a CHUNK and has no nested controls
  }
}

// Main function to process the template recursively

export const renderTemplate = async params => {
  const {
    template: inputTemplate,
    formObject,
    metaData,
    templateOverrides,
    user,
    devMode = false,
    isMock = false
  } = params
  logInfo(`renderTemplate params`, params)
  //console.log('>>>>>> renderTemplate metaData', metaData)
  // Initial template might come from props or be loaded based on formObject
  //let template = inputTemplate
  let template = null

  if (inputTemplate) {
    if (Object.keys(inputTemplate).length > 0 || isArray(inputTemplate)) {
      template = inputTemplate
    }
  }

  //logInfo(`template`, template)
  // return []

  let _templateOverrides = templateOverrides
  let tid = params?.tid
  let wfNodeDetails = null

  const _metaData = metaData ?? formObject?.metaData //
  //logInfo(`_metaData`, _metaData)
  //logInfo(`template in`, template)

  if (formObject?.nodeId) {
    wfNodeDetails = await getWFNodeDetails(formObject)
    logInfo(`Object is in workflow: `, wfNodeDetails?.objName)
    if (wfNodeDetails?.templateOverrides && !_templateOverrides) {
      try {
        _templateOverrides = JSON.parse(wfNodeDetails.templateOverrides)
      } catch (error) {
        logError(`Could not parse the workflow node templateOverrides`)
      }
    }
  }

  if (_metaData?.useCustomTemplate !== true) {
    logInfo(`_metaData.useCustomTemplate`, _metaData?.useCustomTemplate)
    if (!template) {
      logInfo(`Rendering workflow node from metadata`, _metaData)
      template = _metaData.properties
      tid = _metaData.obId
    }
  } else if (wfNodeDetails?.template && !template) {
    try {
      logInfo(`Rendering workflow node from workflow tempalte`, _metaData)
      template = JSON.parse(wfNodeDetails.template)
      tid = wfNodeDetails.tid
    } catch (error) {
      logError(`Could not parse the workflow node template`)
    }
  }

  if (!template) {
    logError(`Template is undefined or null after attempting to load`)
    return []
  }

  //log('STARTING TO PROCESS TEMPLATE', template)

  const processedTemplate = []
  // Determine effective devMode (disable for S48.SYS namespaces)
  const ns = (formObject?.nameSpace || '').split('>>')[0]
  const effectiveDevMode = devMode === true && !(typeof ns === 'string' && ns.startsWith('S48.SYS'))

  if (Array.isArray(template)) {
    for (const item of template) {
      const processedItem = await processControlOrChunk(
        item,
        { formObject, templateOverrides: _templateOverrides },
        user,
        tid,
        effectiveDevMode
      )
      // Since processControlOrChunk might return an array (for chunks) or a single item, handle both cases
      if (Array.isArray(processedItem)) {
        // log('processedItem array', processedItem)
        processedTemplate.push(...processedItem)
      } else {
        //log('processedItem', processedItem)
        processedTemplate.push(processedItem)
      }
    }
  }

  // Filter out any null values from the processedTemplate
  const finalTemplate = processedTemplate.filter(Boolean)

  const _validationList = findValidatedControls(finalTemplate)

  //console.log('validationList', _validationList)

  return {
    templateBuild: finalTemplate,
    validationProps: _validationList,
    wfNode: wfNodeDetails?.node
  }
}

const findValidatedControls = (node, result = []) => {
  if (Array.isArray(node)) {
    node.forEach(item => findValidatedControls(item, result))
  } else if (typeof node === 'object' && node !== null) {
    if (node.validation) {
      result.push(node)
    }
    if (node.controls) {
      findValidatedControls(node.controls, result)
    }
  }
  return result
}

const getWFNodeDetails = async formObject => {
  try {
    if (formObject.nodeId) {
      const nodeQuery = await gqlAPI.gqlAPIGetById(formObject.nodeId)
      if (!nodeQuery.object) {
        console.warn(`The node could not be found`, formObject?.nodeId)
        return null
      }

      let layoutObject = null
      if (nodeQuery?.object?.usecustomtemplate === 'true' && nodeQuery?.object?.layout) {
        layoutObject = await getWFNodeTemplate(nodeQuery.object.layout)
        if (!layoutObject) {
          console.warn(`The form template could not be found`, nodeQuery?.object?.layout)
        }
      }
      return {
        node: nodeQuery.object,
        layoutObject,
        tid: layoutObject?.obId,
        template: layoutObject?.template,
        templateOverrides: nodeQuery.object?.templatefieldoverrides
      }
    } else {
      return null
    }
  } catch (error) {
    logError('getWFNodeDetails', error)
    return null
  }
}

const getWFNodeTemplate = async templateId => {
  //log(`processTemplate HAS A WORKFLOW NODE LOAD TEMPLATE :`, templateId)
  try {
    const templateQuery = await gqlAPI.gqlAPIGetById(templateId)
    if (templateQuery.object) {
      return templateQuery.object
    } else {
      return null
    }
  } catch (error) {
    console.error('renderTemplate getWFNodeTemplate', error.message)
  }
}
