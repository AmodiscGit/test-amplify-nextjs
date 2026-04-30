import { cloneDeep } from 'lodash'
import { updateProperty } from 'src/s48/Store/slices/common'

export class validationBizLogic {
  constructor({ propertyDef, dispatchFunc, stateName }) {
    this.propDef = propertyDef
    this.dispatch = dispatchFunc

    this.stateName = stateName
  }

  alterTextPropInValidation = (value, validationType, key) => {
    try {
      const editable = cloneDeep(this.propDef)
      const validationDef = editable?.validation[validationType]
      if (validationDef !== undefined) {
        editable.validation[validationType][key] = value
        this.dispatch(updateProperty({ prop: editable, stateName: this.stateName }))
      } else {
        console.warn(`There is no validation type`, validationType)
      }
    } catch (error) {
      console.error(`Error setting a property value in validation of ${key} type ${validationType}`, error.message)
    }
  }

  toggleMandatory = value => {
    const editable = cloneDeep(this.propDef)
    if (value === true) {
      //we are going to change the mandatory property value - as the validation is determined by the existence of the property
      if (editable?.validation?.mandatoryX) {
        editable.validation['mandatory'] = editable.validation.mandatoryX
        delete editable.validation.mandatoryX
      } else {
        if (!editable.validation) {
          editable['validation'] = {}
        }
        editable.validation['mandatory'] = { message: `${editable.label} is mandatory` }
      }
    } else if (value === false) {
      if (editable?.validation?.mandatory) {
        editable.validation['mandatoryX'] = editable.validation.mandatory
        delete editable.validation.mandatory
      }
    }

    this.dispatch(updateProperty({ prop: editable, stateName: this.stateName }))
  }

  toggleRegex = value => {
    const editable = cloneDeep(this.propDef)
    if (value === true) {
      //we are going to change the mandatory property value - as the validation is determined by the existence of the property
      if (editable?.validation?.regexX) {
        editable.validation['regex'] = editable.validation.regexX
        delete editable.validation.regexX
      } else {
        if (!editable.validation) editable['validation'] = {}
        editable.validation['regex'] = { pattern: '', message: `${editable.label} does not match the pattern required` }
      }
    } else if (value === false) {
      if (editable?.validation?.regex) {
        editable.validation['regexX'] = editable.validation.regex
        delete editable.validation.regex
      }
    }
    this.dispatch(updateProperty({ prop: editable, stateName: this.stateName }))
  }

  toggleGreaterThan = value => {
    const editable = cloneDeep(this.propDef)
    if (value === true) {
      //we are going to change the mandatory property value - as the validation is determined by the existence of the property
      if (editable?.validation?.greaterthanX) {
        editable.validation['greaterthan'] = editable.validation.greaterthanX
        delete editable.validation.greaterthanX
      } else {
        if (!editable.validation) editable['validation'] = {}
        editable.validation['greaterthan'] = { value: 0, message: `${editable.label} should be greater than...` }
      }
    } else if (value === false) {
      if (editable?.validation?.greaterthan) {
        editable.validation['greaterthanX'] = editable.validation.greaterthan
        delete editable.validation.greaterthan
      }
    }
    this.dispatch(updateProperty({ prop: editable, stateName: this.stateName }))
  }

  toggleLessThan = value => {
    const editable = cloneDeep(this.propDef)
    if (value === true) {
      //we are going to change the mandatory property value - as the validation is determined by the existence of the property
      if (editable?.validation?.lessthanX) {
        editable.validation['lessthan'] = editable.validation.lessthanX
        delete editable.validation.lessthanX
      } else {
        if (!editable.validation) editable['validation'] = {}
        editable.validation['lessthan'] = { value: 0, message: `${editable.label} should be less than...` }
      }
    } else if (value === false) {
      if (editable?.validation?.lessthan) {
        editable.validation['lessthanX'] = editable.validation.lessthan
        delete editable.validation.lessthan
      }
    }
    this.dispatch(updateProperty({ prop: editable, stateName: this.stateName }))
  }
}
