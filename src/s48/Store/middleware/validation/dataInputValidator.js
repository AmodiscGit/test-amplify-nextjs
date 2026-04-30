import { validateString } from './dataInputValidators/strValidator'
import { validateBoolean } from './dataInputValidators/boolValidator'
import { validateJSON } from './dataInputValidators/jsonValidator'
import { validateNumber } from './dataInputValidators/numValidator'
import { validateDate } from './dataInputValidators/dateValidator'
import { validateFiles } from './dataInputValidators/filesValidator'
import { validateNotes } from './dataInputValidators/notesValidator'
import chalk from 'chalk'

const propValidationLog = (prop, message, object) => {
  if (prop?.validation?.debug === true) {
    console.log(chalk.whiteBright.bgGray(`@@@ PROP VALIDATION? ${prop.key} ${message}`), object)
  }
}

const propOverride = props => {
  //looks at the node and template to override the properties of prop metadata...
  //If no overrides then remains as it is
  //node will override any template overrides

  try {
    const { prop, appState } = props
    let thisProp = { ...prop }
    const layoutObject = appState?.selectedWfLayoutObject

    if (layoutObject) {
      let templateOverrides = layoutObject?.fieldoverrides
      if (templateOverrides) {
        try {
          templateOverrides = JSON.parse(templateOverrides)
          //propLog(prop, 'Template Field Overrides', templateOverrides)
          const overrideData = templateOverrides[thisProp.key]
          if (overrideData) {
            //propLog(thisProp, 'Template Field Override exists for prop', overrideData)
            thisProp = { ...thisProp, ...overrideData }
          }
        } catch (error) {
          console.warn('Could not parse templateOverrides. Disabling this feature', templateOverrides)
          templateOverrides = null
        }
      }
    }

    const selectedNode = appState?.selectedWfNodeObject
    if (selectedNode) {
      let nodeOverrides = selectedNode?.templatefieldoverrides
      if (nodeOverrides) {
        try {
          nodeOverrides = JSON.parse(nodeOverrides)
          //
          const overrideData = nodeOverrides[thisProp.key]
          if (overrideData) {
            //propLog(thisProp, 'Node Field Override exists for prop', overrideData)
            thisProp = { ...thisProp, ...overrideData }
          }
        } catch (error) {
          console.warn('Could not parse nodeOverrides. Disabling this feature', nodeOverrides)
          nodeOverrides = null
        }
      }
    }
    return thisProp
  } catch (error) {
    console.error('Error in validation whilst checking field overrides', error.message)
  }
}

export const validateObjectFromList = (validationList, object, fileStore) => {
  // console.log('validateObjectFromList validationList', validationList)
  let falseCount = 0
  const messages = []
  const allMessages = []
  let rules = {}
  let propMessages = {}
  let disableSaveCount = 0
  if (object) {
    try {
      validationList.forEach(prop => {
        try {
          let validationResult = null

          if (prop.type !== 'FILE' && prop?.validation && prop?.readonly !== true) {
            validationResult = validateInput(prop, object[prop.key])
          }
          if (prop.type === 'FILE' && prop?.validation && prop?.readonly !== true) {
            //bypasses validateInput as its a different kind of validation
            validationResult = validateFiles(fileStore, prop, object)
          }

          if (validationResult) {
            if (!validationResult?.overallStatus) {
              // console.log(`validationResult for: ${prop.key} type: ${prop.type}`, validationResult)
              falseCount++
              if (validationResult.messages[0]) {
                messages.push(validationResult.messages[0])

                allMessages.push(...validationResult.messages)
                propMessages[prop.key] = validationResult.messages[0]
                rules[prop.key] = validationResult.rules[0]
                if (validationResult.rules[0]?.mandatory?.disableSave) {
                  disableSaveCount++
                }
                if (validationResult.rules[0]?.regex?.disableSave) {
                  disableSaveCount++
                }
              }
            }
          }
        } catch (error) {
          console.warn(`Had a problem validating property ${prop.key}`, error.message)
        }

        //console.log("validationResult", validationResult)
      })

      const validationResponse = {
        valid: falseCount < 1,
        saveValid: disableSaveCount < 1,
        messages: messages,
        rules: rules,
        propMessages: propMessages,
        allMessages: allMessages
      }
      //console.log("FORM IS VALID:", validationResponse.valid)
      return validationResponse
    } catch (error) {
      console.error(`dataInputValidator validateObject`, error.message)
    }
  } else {
    console.warn(`Cannot validate null object`)
  }
}

export const validateObject = (objectTemplate, object, fileStore) => {
  console.log(`validateObject. objectMetadata`, objectTemplate)

  if (!objectTemplate || typeof objectTemplate !== 'object') throw new Error('Invalid objectMetadata parameter')
  if (!object || typeof object !== 'object') throw new Error('Invalid object parameter')
  let falseCount = 0
  const messages = []
  const allMessages = []
  let propMessages = {}

  const flattenedArray = flattenNestedObjects(objectTemplate)
  console.log(`validateObject. flattenedArray`, flattenedArray)

  try {
    flattenedArray.forEach(propMetadata => {
      propValidationLog(propMetadata, 'PRE OVERRIDE..', propMetadata)

      // const prop = propOverride({ prop: propMetadata, appState })
      // propValidationLog(prop, "POST OVERRIDE..", prop)

      let validationResult = null

      if (prop.type !== 'FILE' && prop?.validation && prop?.readonly !== true) {
        validationResult = validateInput(prop, object[prop.key], appState)
      }
      // if (prop.type === 'FILE' && prop?.validation && prop?.readonly !== true) {
      //   //bypasses validateInput as its a different kind of validation
      //   validationResult = validateFiles(fileStore, prop, object)
      // }

      //console.log(`validationResult for: ${propMetadata.key} type: ${propMetadata.type}`, validationResult)
      if (validationResult) {
        if (!validationResult?.overallStatus) {
          falseCount++
          if (validationResult.messages[0]) {
            messages.push(validationResult.messages[0])
            allMessages.push(...validationResult.messages)
            propMessages[prop.key] = validationResult.messages[0]
          }
        }
      }

      //console.log("validationResult", validationResult)
    })

    const validationResponse = {
      valid: falseCount < 1,
      messages: messages,
      propMessages: propMessages,
      allMessages: allMessages
    }
    console.log('FORM IS VALID:', validationResponse.valid)
    return validationResponse
  } catch (error) {
    console.error(`dataInputValidator validateObject`, error.message)
  }
}

const flattenNestedObjects = arr => {
  return arr.reduce((acc, obj) => {
    // Iterate over all properties of the object
    for (const key in obj) {
      // Check if the property is an array
      if (Array.isArray(obj[key])) {
        // Recursively call flattenNestedObjects on array properties
        acc = acc.concat(flattenNestedObjects(obj[key]))
      }
    }
    // Only add the object to the accumulator if it has a validation property
    if (obj.validation) {
      acc.push(obj)
    }
    return acc
  }, [])
}

export const validateInput = (propMetadata, value) => {
  try {
    //console.log("Validate input", propMetadata.key)
    const validationRules = propMetadata.validation
    const messages = []
    const rules = []

    let overallStatus = true

    if ((!value || value === '') && propMetadata.type !== 'BOOL' && !validationRules?.mandatory) {
      return { overallStatus: true, messages } //will return true if NOT mandatory and is empty - no other rules will run
    }

    if (propMetadata.type !== 'BOOL' && propMetadata.type !== 'NOTES' && validationRules?.mandatory && !value) {
      messages.push(validationRules.mandatory.message)
      overallStatus = false
    }
    rules.push(validationRules)
    switch (propMetadata.type) {
      case 'STR':
        messages.push(...validateString(value, validationRules))
        break
      case 'NUM':
      case 'CALCSIMPLE': //will need to do the calc
        messages.push(...validateNumber(value, validationRules))
        break
      case 'BOOL':
        messages.push(...validateBoolean(value, validationRules))
        break
      case 'DATE':
        messages.push(...validateDate(value, validationRules))
        break
      case 'JSON':
        messages.push(...validateJSON(value, validationRules))
        break
      // case 'NOTES':
      //   messages.push(...validateNotes(validationRules, appState, propMetadata))
      //   break
      case 'FILE':
        break
      default:
        break
    }

    if (messages.length) {
      overallStatus = false
    }

    return { overallStatus, messages, rules }
  } catch (error) {
    console.error(`Error validating input for ${propMetadata} `, propMetadata, error.message)
  }
}
