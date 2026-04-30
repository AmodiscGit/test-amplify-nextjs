import { useEffect, useRef, useState, useCallback } from 'react'
import { jsonrepair } from 'jsonrepair'
import useDebouncedAutoApply from './useDebouncedAutoApply'

export const useJsonEditor = ({ value, onApply, delay = 200, readOnly = false }) => {
  // Synchronous initial formatting so uncontrolled editor defaultValue is populated immediately
  const initialRef = useRef(true)
  const initialFormatted = (() => {
    try {
      if (typeof value === 'string') {
        const parsed = JSON.parse(value)
        return JSON.stringify(parsed, null, 2)
      }
      return JSON.stringify(value ?? {}, null, 2)
    } catch (_) {
      return typeof value === 'string' ? value : '{}'
    }
  })()
  const [jsonText, setJsonText] = useState(initialFormatted)
  const [isValidJSON, setIsValidJSON] = useState(true)
  const [isEdited, setIsEdited] = useState(false)
  const [repairMessage, setRepairMessage] = useState(undefined)
  const originalJSON = useRef(null)
  const editorRef = useRef(null)
  const externalUpdateRef = useRef(false) // suppress edit side-effects when we programmatically set value

  const toFormatted = input => {
    try {
      const parsed = typeof input === 'string' ? JSON.parse(input) : input
      return JSON.stringify(parsed, null, 2)
    } catch (e) {
      setIsValidJSON(false)
      return typeof input === 'string' ? input : JSON.stringify(input)
    }
  }

  const toUnformatted = input => {
    try {
      const parsed = JSON.parse(input)
      return JSON.stringify(parsed)
    } catch (e) {
      return null
    }
  }

  const validate = text => {
    try {
      JSON.parse(text)
      setIsValidJSON(true)
      return true
    } catch (e) {
      setIsValidJSON(false)
      return false
    }
  }

  useEffect(() => {
    // External value change handling
    const formatted = toFormatted(value ?? '{}')
    const canonical = toUnformatted(formatted)
    if (!initialRef.current && canonical && canonical === originalJSON.current) return // no semantic change
    externalUpdateRef.current = true
    setJsonText(formatted)
    originalJSON.current = canonical
    setIsEdited(false)
    setRepairMessage(undefined)
    // Imperatively sync editor without using controlled value to avoid caret jump
    if (editorRef.current) {
      try {
        const current = editorRef.current.getValue?.()
        if (current !== formatted) {
          editorRef.current.setValue(formatted)
        }
      } catch (_) {}
    }
    setTimeout(() => {
      externalUpdateRef.current = false
    }, 0)
    initialRef.current = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(value)])

  const onChange = text => {
    if (externalUpdateRef.current) return
    setJsonText(text)
    validate(text)
    setIsEdited(originalJSON.current !== toUnformatted(text))
  }

  const onDiscard = () => {
    const formatted = toFormatted(originalJSON.current ?? '{}')
    setJsonText(formatted)
    setIsEdited(false)
  }

  const onRepair = () => {
    try {
      const repaired = jsonrepair(jsonText)
      const formatted = toFormatted(repaired)
      setJsonText(formatted)
      setRepairMessage(null)
      validate(repaired)
      setIsEdited(originalJSON.current !== toUnformatted(repaired))
    } catch (e) {
      setRepairMessage('Unable to repair JSON')
    }
  }

  const apply = () => {
    if (readOnly) return
    if (!isValidJSON) return
    try {
      const parsed = JSON.parse(jsonText)
      onApply && onApply(jsonText, parsed)
      originalJSON.current = JSON.stringify(parsed)
      setIsEdited(false)
    } catch (e) {}
  }

  useDebouncedAutoApply({ value: jsonText, isValid: isValidJSON, isEdited, apply, delay })

  const onEditorMount = useCallback(
    editor => {
      editorRef.current = editor
      try {
        if (jsonText) {
          const current = editor.getValue?.()
          if (current !== jsonText) editor.setValue(jsonText)
        }
      } catch (_) {}
    },
    [jsonText]
  )

  return { jsonText, isValidJSON, isEdited, repairMessage, onChange, onDiscard, onRepair, apply, onEditorMount }
}

export default useJsonEditor
