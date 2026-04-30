import chalk from 'chalk'
import { useCallback } from 'react'
import { useSelector, shallowEqual } from 'react-redux'

export const useValidation = obId => {
  const log = (message, ...args) => {
    console.log(chalk.black.bgRedBright(`✅ useValidation: ${message}`), ...args)
  }

  //so validation info for an object is stored in the state.objects.objectValidations.[obId]
  const validations = useSelector(state => state?.objects?.objectValidations?.[obId] || null, shallowEqual)

  const validateProperty = useCallback(
    (propDef, value, validationOverride) => {
      //looks at the object and the propDef to determine if the value is valid
      //then will add or remove from the state?.objects?.objectValidations
      log('useValidation validateProperty', { validation: validationOverride ?? propDef.validation, value })
    },
    [validations]
  )

  const propValidationState = useCallback(
    propKey => {
      // log('useValidation validationInfo', {
      //   propKey,
      //   validations: validations.allMessages,
      //   isValid: validations?.valid
      // })
      try {
        if (validations && validations[propKey]) {
          return validations[propKey]
        } else {
          return null
        }
      } catch (error) {
        console.error('Error in validationInfo', error.message)
        return null
      }
    },
    [validations]
  )

  if (!obId) {
    //log(`######## useObject obId is NULL`)
    return { validateProperty }
  } else {
    //log(`######## useObject ${obId}`, validations)
    return { validations, validateProperty, propValidationState }
  }
}
