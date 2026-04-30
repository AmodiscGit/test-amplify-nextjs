// import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
// import { isVisibleCalc } from './propVisibility'
// import { modPropPerms } from './propUpdatability'
// import { cloneDeep } from 'lodash'
// import chalk from 'chalk'

// const log = (message, object = {}) => console.log(chalk.whiteBright.bgGray(`>>>> TEMPLATE ${message}`), object)
// const logError = (message, error) => console.error(chalk.redBright(`Error: ${message}`), error?.message)

// const applyTemplateOverridesToItem = (item, templateOverrides) => {
//   if (templateOverrides) {
//     //log(`has templateOverrides  ${item?.label ?? item.key} templateOverrides`, templateOverrides)
//     const overrides = templateOverrides[item.key]
//     if (overrides) {
//       //log(`has override for this key  ${item?.label ?? item.key} overrides`, overrides)
//       // Merge the overrides into the item, excluding the "key" property from being altered
//       const alteredItem = { ...item, ...overrides }
//       alteredItem[`overrides`] = overrides
//       //log(`altered item`, alteredItem)
//       return alteredItem
//     }
//   }
//   return cloneDeep(item) // Return the item unchanged if there are no overrides for it
// }

// // Utility function to fetch a chunk by its obId
// // Utility function to fetch a chunk by its obId
// const fetchChunk = async obId => {
//   try {
//     const response = await gqlAPI.gqlAPIGetById(obId)
//     if (response && response.object && response.object.template) {
//       const template = JSON.parse(response.object.template)
//       //log(`chunk template`, template)
//       return template // Ensure this returns an object or array
//     } else {
//       logError(`Chunk data not found for ${obId}`, {})
//       return null
//     }
//   } catch (error) {
//     logError(`Error fetching chunk ${obId}`, error)
//     return null
//   }
// }

// const processNestedControls = async (controls, props, validationList, user, tid) => {
//   //log(`processNestedControls props`, props)
//   const processedControls = []
//   for (const control of controls) {
//     const controlWithOverrides = applyTemplateOverridesToItem(control, props.templateOverrides)
//     controlWithOverrides['tid'] = tid
//     if (!isVisibleCalc({ prop: controlWithOverrides, formObject: props.formObject })) {
//       continue // Skip processing this control if it's not visible
//     }

//     const processedControl = await processControlOrChunk(controlWithOverrides, { ...props }, validationList, user, tid)
//     if (Array.isArray(processedControl)) {
//       processedControls.push(...processedControl)
//     } else if (processedControl !== null) {
//       processedControls.push(processedControl)
//     }
//   }
//   return processedControls.filter(Boolean)
// }

// const processControlOrChunk = async (item, props, validationList, user, tid) => {
//   //log(`processControlOrChunk props`, props)
//   let itemWithOverrides = applyTemplateOverridesToItem(item, props.templateOverrides)
//   //log("itemWithOverrides", itemWithOverrides)
//   try {
//     itemWithOverrides['tid'] = tid
//   } catch (error) {}

//   // Perform the visibility check using isVisibleCalc
//   let isVisible = isVisibleCalc({ prop: itemWithOverrides, formObject: props.formObject })

//   if (!isVisible) {
//     // If isVisibleCalc returns false, skip this item by returning null
//     return null
//   }

//   //NOW WE CHECK THE PERMISSIONS....
//   itemWithOverrides = modPropPerms({ prop: itemWithOverrides, user: user })
//   //console.log(`Post modPropPerms`, itemWithOverrides)

//   if (itemWithOverrides?.validation && itemWithOverrides?.readonly !== true && itemWithOverrides.visible !== false) {
//     validationList.push(itemWithOverrides)
//   }

//   if (itemWithOverrides.type === 'CHUNK' && itemWithOverrides.visible !== false) {
//     //console.log('>> CHUNK itemWithOverrides', itemWithOverrides)
//     const chunkTemplate = await fetchChunk(itemWithOverrides.obId)
//     if (chunkTemplate) {
//       const processedControls = await processTemplate({
//         ...props,
//         user: user,
//         template: chunkTemplate,
//         validationList,
//         tid: itemWithOverrides.obId
//       })
//       return processedControls.templateBuild
//     } else {
//       return null
//     }
//   } else if (itemWithOverrides.controls && Array.isArray(itemWithOverrides.controls)) {
//     // Process nested controls if present
//     itemWithOverrides.controls = await processNestedControls(
//       itemWithOverrides.controls,
//       props,
//       validationList,
//       user,
//       tid
//     )
//     itemWithOverrides['tid'] = tid
//     return itemWithOverrides
//   } else {
//     // Apply visibility and updatability logic here, if applicable
//     itemWithOverrides['tid'] = tid
//     return itemWithOverrides // Directly return the item if it's not a CHUNK and has no nested controls
//   }
// }

// // Main function to process the template recursively
// export const processTemplate = async params => {
//   log(`>>>> PROCESS TEMPLATE`, props)
//   const {
//     template: inputTemplate,
//     formObject,
//     metaData,
//     commonStore,
//     stateName,
//     templateOverrides,
//     validationList,
//     devMode = false
//   } = params

//   const _validationList = validationList ?? []
//   const user = commonStore.user
//   // Initial template might come from props or be loaded based on formObject
//   let template = inputTemplate
//   let _templateOverrides = templateOverrides
//   let tid = params?.tid
//   let wfNodeDetails = null

//   if (!template && formObject) {
//     //log(`if (!template && formObject)`);
//     if (!formObject?.nodeId) {
//       const _metaData = metaData ?? formObject?.metaData
//       if (_metaData?.properties) {
//         //set template to the props
//         template = _metaData.properties
//       }
//     }

//     if (formObject?.nodeId) {
//       wfNodeDetails = await getWFNodeDetails(formObject)
//     }
//     if (wfNodeDetails && wfNodeDetails.template) {
//       tid = wfNodeDetails.tid
//       try {
//         template = JSON.parse(wfNodeDetails.template)
//       } catch (error) {
//         logError(`Could not parse the node's template`)
//       }
//       try {
//         if (wfNodeDetails.templateOverrides && !_templateOverrides) {
//           _templateOverrides = JSON.parse(wfNodeDetails.templateOverrides)
//         }
//       } catch (error) {
//         logError(`Could not parse the node's templateOverrides`)
//       }
//     }
//   }

//   if (!template) {
//     logError(`Template is undefined or null after attempting to load`)
//     return []
//   }

//   //log('Processing template', template);
//   const processedTemplate = []
//   if (Array.isArray(template)) {
//     for (const item of template) {
//       const processedItem = await processControlOrChunk(
//         item,
//         { formObject, commonStore, stateName, templateOverrides: _templateOverrides },
//         _validationList,
//         user,
//         tid
//       )
//       // Since processControlOrChunk might return an array (for chunks) or a single item, handle both cases
//       if (Array.isArray(processedItem)) {
//         processedTemplate.push(...processedItem)
//       } else {
//         processedTemplate.push(processedItem)
//       }
//     }
//   }

//   // Filter out any null values from the processedTemplate
//   const finalTemplate = processedTemplate.filter(Boolean)
//   //log('validationList', _validationList);
//   //log('template output', finalTemplate);
//   return {
//     templateBuild: finalTemplate,
//     validationProps: _validationList,
//     wfNode: wfNodeDetails?.node
//   }
// }

// const getWFNodeDetails = async formObject => {
//   try {
//     if (formObject.nodeId) {
//       const nodeQuery = await gqlAPI.gqlAPIGetById(formObject.nodeId)
//       if (!nodeQuery.object) {
//         console.warn(`The node could not be found`, formObject?.nodeId)
//         return null
//       }
//       const layoutObject = await getWFNodeTemplate(nodeQuery.object.layout)

//       if (!layoutObject) {
//         console.warn(`The form template could not be found`, nodeQuery?.object?.layout)
//       }
//       return {
//         node: nodeQuery.object,
//         layoutObject,
//         tid: layoutObject.obId,
//         template: layoutObject?.template,
//         templateOverrides: nodeQuery.object?.templatefieldoverrides
//       }
//     } else {
//       return null
//     }
//   } catch (error) {
//     logError('getWFNodeDetails', error)
//     return null
//   }
// }

// const getWFNodeTemplate = async templateId => {
//   //log(`processTemplate HAS A WORKFLOW NODE LOAD TEMPLATE :`, templateId)
//   try {
//     const templateQuery = await gqlAPI.gqlAPIGetById(templateId)
//     if (templateQuery.object) {
//       return templateQuery.object
//     } else {
//       return null
//     }
//   } catch (error) {
//     console.error('processTemplate getWFNodeTemplate', error.message)
//   }
// }
