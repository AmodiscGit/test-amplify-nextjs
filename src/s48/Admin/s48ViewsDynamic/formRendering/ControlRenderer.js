import { useRef, memo } from 'react'
import chalk from 'chalk'

//import { store } from 'src/store'
import { useObject, useWindowManager, useValidation } from 'src/s48/Admin/s48Hooks/appHooks'
import { controlRenderers } from './ControlRenderers'
import { runLogic } from 'src/s48/Utilities/logicUtils'
import { controlSpecificOverrides } from './ControlSpecificOverrides'
import { focusControl, exposeFocusToWindow } from './focusManager'

const propLog = (prop, message, object) => {
  if (prop?.debug === true) {
    if (object) {
      console.log(chalk.white.bgBlack(`@@@ PROPLOG ControlRenderer: ${prop.key}: ${message}`), object)
    } else {
      console.log(chalk.white.bgBlack(`@@@ PROPLOG ControlRenderer: ${prop.key}: ${message}`))
    }
  }
}

const propertyConditionCheck = (params, formObject) => {
  // Check if the value visibility condition is met
  if (params) {
    const { key, value, condition, pattern } = params
    const fieldValue = formObject?.[key]
    switch (condition) {
      case 'EQUALS':
        return fieldValue === value
      case 'NOT_EQUALS':
        return fieldValue !== value
      case 'INCLUDES':
        return Array.isArray(fieldValue) && fieldValue.includes(value)
      case 'EXISTS':
        return fieldValue !== undefined && fieldValue !== null && fieldValue !== ''
      case 'NOT_EXISTS':
        return fieldValue === undefined || fieldValue === null || fieldValue === ''
      case 'STARTS_WITH':
        return typeof fieldValue === 'string' && typeof value === 'string' && fieldValue.startsWith(value)
      case 'GT':
        return fieldValue > value
      case 'GTE':
        return fieldValue >= value
      case 'LT':
        return fieldValue < value
      case 'LTE':
        return fieldValue <= value
      case 'REGEX':
        if (typeof fieldValue === 'string' && typeof pattern === 'string') {
          try {
            const regex = new RegExp(pattern)
            return regex.test(fieldValue)
          } catch (e) {
            return false
          }
        }
        return false
      default:
        return true
    }
  }
  return true
}

const isDisabledCalc = ({ prop, formObject }) => {
  if (prop?.disabled?.value === true) {
    console.log('has prop disabled')
    return true
  }

  if (prop?.valuesDisable) {
    //is an array of values that meet a condition
    let disabled = false
    // { key: 'email', value: '', condition: 'EQUALS' }
    if (Array.isArray(prop?.valuesDisable)) {
      for (const visibilityParams of prop?.valuesDisable) {
        //console.log('Checking visibility condition', visibility)
        if (propertyConditionCheck(visibilityParams, formObject)) {
          disabled = true
          break
        }
      }
    } else {
      //this is if its one line not an array
      disabled = propertyConditionCheck(prop?.valuesDisable, formObject)
    }
    if (disabled === true) {
      return true
    }
  }

  if (prop?.disabled?.required) {
    const missingFields = prop.disabled.required.filter(propKey => !formObject[propKey] || formObject[propKey] === '')
    if (missingFields.length > 0) {
      propLog(prop, 'Disabled due to required props being null or empty:', missingFields)
      return true
    }
  }
  return false
}

const isVisibleCalc = ({ prop, formObject }) => {
  // if (prop.type === 'ALERT') {
  //   console.log('isVisibleCalc prop', prop)
  // }

  if (prop?.valuesVisibility) {
    //is an array of values that meet a condition
    let visible = false
    // { key: 'email', value: '', condition: 'EQUALS' }
    if (Array.isArray(prop?.valuesVisibility)) {
      for (const visibilityParams of prop?.valuesVisibility) {
        //console.log('Checking visibility condition', visibility)
        if (propertyConditionCheck(visibilityParams, formObject)) {
          visible = true
          break
        }
      }
    } else {
      //this is if its one line not an array
      visible = propertyConditionCheck(prop?.valuesVisibility, formObject)
    }
    if (visible === false) {
      //propLog(prop, 'Not visible to valuesVisibility condition')
      return false
    }
  }

  if (prop?.nsVisibility || prop?.nameSpaceVisibility) {
    const _visibility = prop?.nsVisibility ?? prop?.nameSpaceVisibility
    if (Array.isArray(_visibility)) {
      const hasNS = _visibility.includes(formObject?.nameSpace)
      return hasNS
    }
  }

  if (prop?.visible === false || prop?.visible?.value === false) {
    return false
  }
  if (prop?.visible?.required) {
    const missingFields = prop.visible.required.filter(propKey => !formObject[propKey] || formObject[propKey] === '')
    if (missingFields.length > 0) {
      //propLog(prop, 'Not visible to required props being null or empty:', missingFields)
      return false
    }
  }
  if (prop?.visible?.conditions) {
    //propLog(prop, 'has prop visible conditions')

    const calc = runLogic(prop.visible.conditions, { formObject })
    //propLog(prop, 'calc result', calc)
    if (calc !== true) {
      //console.log('calc result us false - should hide', calc)
      return false
    }
  }
  //propLog(prop, 'isVisibleCalc default true ')
  return true
}

const canUpdateCalc = ({ prop, abilitiesCan }) => {
  if (prop?.readonly === true) {
    return false
  }
  if (prop?.updateperms) {
    const cando = abilitiesCan(prop.updateperms)
    propLog(prop, 'can update (prop?.updateperms)', cando)
    return cando
  }
  return true
}

const propOverrides = ({ prop, node, layoutObject }) => {
  //these are properties that are overriden by entries in the node
  const thisProp = { ...prop }

  //let templateOverrides = layoutObject?.fieldoverrides

  //we should have this from the template processor...
  let nodeOverrides = node?.templatefieldoverrides

  // if (templateOverrides) {
  //   try {
  //     templateOverrides = JSON.parse(templateOverrides)
  //     const overrideData = templateOverrides[thisProp.key]
  //     if (overrideData) {
  //       propLog(thisProp, 'Template Field Override exists for prop', overrideData)
  //       Object.assign(thisProp, overrideData)
  //     }
  //   } catch (error) {
  //     console.warn('Could not parse templateOverrides. Disabling this feature', templateOverrides)
  //   }
  // }

  if (nodeOverrides) {
    try {
      nodeOverrides = JSON.parse(nodeOverrides)
      const overrideData = nodeOverrides[thisProp.key]
      if (overrideData) {
        propLog(thisProp, 'Node Field Override exists for prop', overrideData)
        Object.assign(thisProp, overrideData)
      }
      // New structure support: { TABS: { maximised: true, selectedTab: "TABKEY" } }
      let selectedTabKey = null
      if (thisProp.type === 'TABS' && overrideData && typeof overrideData === 'object') {
        if (overrideData.selectedTab && Array.isArray(thisProp.controls)) {
          selectedTabKey = String(overrideData.selectedTab)
          thisProp.selectedTab = selectedTabKey
          thisProp.controls = thisProp.controls.map(t => ({ ...t, selected: t.key === selectedTabKey }))
        }
      }
      // New: tab selection overrides using dotted notation TABSKEY.TABKEY => select TABKEY within TABSKEY
      // If key itself contains a dot and matches thisProp.key exactly we already handled above
      // We also support overrides without the TABSKEY. part that match a tab key anywhere
      if (thisProp.type === 'TABS' && typeof nodeOverrides === 'object' && Array.isArray(thisProp.controls)) {
        const prefix = `${thisProp.key}.`
        // Dotted overrides: TABSKEY.TABKEY => apply all props (e.g., visible, label, selected)
        Object.keys(nodeOverrides).forEach(ovKey => {
          if (!ovKey.includes('.')) return
          if (ovKey.startsWith(prefix)) {
            const tabKey = ovKey.substring(prefix.length)
            const ovVal = nodeOverrides[ovKey]
            if (!ovVal || typeof ovVal !== 'object') return
            const { selected, ...rest } = ovVal
            thisProp.controls = thisProp.controls.map(t =>
              t.key === tabKey
                ? {
                    ...t,
                    ...rest,
                    selected: selectedTabKey ? t.key === selectedTabKey : selected ? true : t.selected === true
                  }
                : { ...t, selected: selectedTabKey ? t.key === selectedTabKey : t.selected === true }
            )
          }
        })
        // Plain overrides: TABKEY => apply when key matches a child tab (scoped broadly)
        Object.keys(nodeOverrides).forEach(ovKey => {
          if (ovKey.includes('.')) return
          const ovVal = nodeOverrides[ovKey]
          if (!ovVal || typeof ovVal !== 'object') return
          thisProp.controls = thisProp.controls.map(t => {
            if (t.key !== ovKey) return { ...t, selected: t.selected === true }
            const { selected, ...rest } = ovVal
            return {
              ...t,
              ...rest,
              selected: selectedTabKey ? t.key === selectedTabKey : selected ? true : t.selected === true
            }
          })
        })
      }
    } catch (error) {
      console.warn('Could not parse nodeOverrides. Disabling this feature', nodeOverrides)
    }
  }

  if (controlSpecificOverrides[thisProp.type]) {
    const overrideData = controlSpecificOverrides[thisProp.type]
    // console.log(`ControlRenderer propOverrides for ${thisProp.type}`, overrideData)
  }

  return { prop: thisProp }
}

//Respoinsible for parsing the template and loading the appropriate
//controls in the ControRenderers
export const ControlRenderer = memo(
  props => {
    //console.log(`ControlRenderer props for ${props?.prop?.type}`)
    const { devMode } = useWindowManager()

    const { formObject } = props
    const { validateProperty } = useValidation()
    const { fetchObject } = useObject()
    const wfNode = useObject(formObject?.nodeId)

    let thisProps = { ...props, ...propOverrides(props, wfNode) }
    const { prop } = thisProps
    //console.log('ControlRenderer prop', prop)

    // if (prop?.lookup?.key) {
    //   console.log(`Lookup props`, prop.lookup)
    //   console.log(`Lookup props lookup object id`, formObject?.[prop.lookup.key])
    // }
    const objRef = useObject(prop?.lookup?.key ? formObject?.[prop.lookup.key] : undefined)

    // if (objRef) {
    //   console.log('########## ControlRenderer objRef', objRef)
    // }

    thisProps.validateProperty = validateProperty
    thisProps.canUpdate = canUpdateCalc(thisProps)
    thisProps.isDisabled = isDisabledCalc(thisProps)
    thisProps.objectRef = objRef
    //thisProps.useRefHookProp = useRefHookProp

    // Disable dev features for system namespaces
    const ns = (formObject?.nameSpace || '').split('>>')[0]
    const safeDevMode = devMode === true && !(typeof ns === 'string' && ns.startsWith('S48.SYS'))

    thisProps.devMode = safeDevMode
    if (thisProps.isDisabled) {
      thisProps.canUpdate = false
    }

    const isHidden = prop?.hidden?.value ?? prop?.hidden === true ?? false
    const isVisible = isVisibleCalc(thisProps, formObject)
    thisProps.isVisible = isVisible
    thisProps.isHidden = isHidden
    thisProps.fetchObject = fetchObject

    // if (props?.prop?.devOnly === true) {
    //   console.log(`>>> ControlRenderer: prop ${prop?.key} is devOnly`, props?.prop?.devOnly)
    //   console.log(`devMode is ${devMode}`)
    // }
    if (props?.prop?.devOnly === true && safeDevMode === false) {
      //console.log(`>>> ControlRenderer: prop ${prop?.key} is devOnly and not in devMode`)
      thisProps.isVisible = false
      thisProps.isHidden = true
      return null
    }

    // Ensure debugger helper is available in dev
    if (process?.env?.NODE_ENV !== 'production') exposeFocusToWindow()

    if ((isVisible !== false && isHidden !== true) || safeDevMode === true) {
      try {
        //console.log(`Rendering control in ControlRenderer ${prop?.key} of type ${prop?.type}`, thisProps)
        const renderer = controlRenderers[prop?.type] || controlRenderers['DEFAULT']
        return renderer({ ...thisProps })
      } catch (error) {
        console.error(`Could not render control ${prop?.key}`, error.message)
      }

      //}
    }
    return null
  },
  (prevProps, nextProps) => {
    // Custom comparison function for React.memo
    // Only rerender if the specific property value for this control has changed
    const prevProp = prevProps.prop
    const nextProp = nextProps.prop
    const prevFormObject = prevProps.formObject
    const nextFormObject = nextProps.formObject

    // If the prop definition itself changed, rerender
    if (prevProp !== nextProp) {
      return false
    }

    // If formObject reference is the same, don't rerender
    if (prevFormObject === nextFormObject) {
      return true
    }

    // **KEY OPTIMIZATION**: If vid hasn't changed, treat objects as equivalent for most purposes
    // Only check specific value changes, not the entire object reference
    const vidChanged = prevFormObject?.vid !== nextFormObject?.vid

    if (!vidChanged) {
      // VID is the same - only rerender if this specific control's value changed
      if (prevFormObject?.[prevProp.key] !== nextFormObject?.[nextProp.key]) {
        return false
      }

      // Check dependent keys even with same vid (they might change during editing)
      const getDependentKeys = prop => {
        const keys = new Set()

        // Add visibility dependency keys
        if (prop?.valuesVisibility) {
          const visibility = Array.isArray(prop.valuesVisibility) ? prop.valuesVisibility : [prop.valuesVisibility]
          visibility.forEach(v => v?.key && keys.add(v.key))
        }

        // Add disabled dependency keys
        if (prop?.valuesDisable) {
          const disable = Array.isArray(prop.valuesDisable) ? prop.valuesDisable : [prop.valuesDisable]
          disable.forEach(v => v?.key && keys.add(v.key))
        }

        // Add required field keys
        if (prop?.visible?.required) {
          prop.visible.required.forEach(key => keys.add(key))
        }

        if (prop?.disabled?.required) {
          prop.disabled.required.forEach(key => keys.add(key))
        }

        // Add lookup dependency
        if (prop?.lookup?.key) {
          keys.add(prop.lookup.key)
        }

        return keys
      }

      const dependentKeys = getDependentKeys(prevProp)
      for (const key of dependentKeys) {
        if (prevFormObject?.[key] !== nextFormObject?.[key]) {
          return false
        }
      }

      // Same vid, no relevant value changes - skip rerender
      return true
    }

    // VID changed - this is a different object (e.g., after save), so rerender
    return false
  }
)

export default ControlRenderer
