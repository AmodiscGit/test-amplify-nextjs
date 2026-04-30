// UnifiedJSONEditor.js
// Wrapper around JSONInput2 consolidated editor adding support for simple value/onApply usage
// without needing a backing formObject + setProperty.

import React, { useRef } from 'react'
import JSONInput2, { BaseJSONEditorControl } from 'src/s48/Admin/s48ViewsDynamic/formRendering/inputControls/JSONInput2'

// Try parse helper
const tryParse = text => {
  try {
    return JSON.parse(text)
  } catch (_) {
    return undefined
  }
}

const UnifiedJSONEditor = ({
  value,
  prop,
  formObject,
  onApplyJSON, // (text, parsed)
  label,
  autoApplyDelay,
  readOnly,
  height,
  ...rest
}) => {
  const internalVidRef = useRef(0)
  const effectiveProp = prop || { key: '__json', label: label || 'JSON', style: { height: height || '400px' } }

  // Ensure we have a formObject carrying the JSON under the prop key so InputHOC supplies it as `value`
  let effectiveFormObject = formObject || { obId: 'json-editor', vid: String(internalVidRef.current) }
  const propKey = effectiveProp.key
  if (value !== undefined) {
    const asString =
      typeof value === 'string'
        ? value
        : (() => {
            try {
              return JSON.stringify(value, null, 2)
            } catch {
              return '{}'
            }
          })()
    if (effectiveFormObject[propKey] !== asString) {
      // clone to avoid mutating caller object
      effectiveFormObject = { ...effectiveFormObject, [propKey]: asString }
    }
  }

  // Provide optional setProperty adapter if caller did not supply one, mapping to onApplyJSON
  const setProperty =
    rest.setProperty ||
    ((k, text /*, meta */) => {
      if (onApplyJSON) onApplyJSON(text, tryParse(text))
    })

  return (
    <JSONInput2
      {...rest}
      prop={effectiveProp}
      formObject={effectiveFormObject}
      setProperty={setProperty}
      onApplyJSON={onApplyJSON}
      autoApplyDelay={autoApplyDelay}
      isDisabled={readOnly}
      showLabel={label !== false}
    />
  )
}

export default UnifiedJSONEditor
export { BaseJSONEditorControl }
