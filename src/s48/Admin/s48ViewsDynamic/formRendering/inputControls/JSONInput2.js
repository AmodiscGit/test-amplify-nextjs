import React from 'react'

import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'

import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
import { jsonrepair } from 'jsonrepair'
import Editor from '@monaco-editor/react'

import inputBase from '../hocs/InputHOC' // Import your HOC
// Unified JSON editor: supports either form property editing via setProperty/prop.key or generic callbacks via onApplyJSON

class JSONInputControl extends React.PureComponent {
  constructor(props) {
    super(props)
    const initialText = this.normalizeToFormatted(props.value)
    this.state = {
      jsonText: initialText,
      isValidJSON: true,
      isEdited: false,
      repairMessage: undefined
    }
    this.originalJSON = React.createRef(this.normalizeToCanonical(props.value) || '{}')
    this.editorInstance = null
    this.autoApplyTimer = null
    this.isApplying = false
    try {
      this.lastExternalCanonical = this.normalizeToCanonical(props.value) || '{}'
    } catch (e) {
      this.lastExternalCanonical = '{}'
    }
  }

  componentDidMount() {
    const { value } = this.props
    if (value) {
      try {
        const formattedJSON = this.normalizeToFormatted(value)
        this.setState({ jsonText: formattedJSON })
        this.originalJSON.current = this.normalizeToCanonical(value)
      } catch (error) {
        console.error('Error trying to get JSON', error)
      }
    }
  }

  componentDidUpdate(prevProps) {
    // Prefer explicit value prop; fall back to live formObject[prop.key]
    const prevVal = prevProps?.value ?? prevProps?.formObject?.[prevProps?.prop?.key]
    const nextVal = this.props?.value ?? this.props?.formObject?.[this.props?.prop?.key]
    const prevVid = prevProps?.formObject?.vid
    const nextVid = this.props?.formObject?.vid
    if (prevVal !== nextVal || (prevVid !== nextVid && Boolean(nextVid))) {
      // If user is actively editing and external value changes but canonical is same, ignore.
      const nextCanonical = this.normalizeToCanonical(nextVal)
      const externalChanged = nextCanonical && nextCanonical !== this.lastExternalCanonical
      const userMidEdit = this.state.isEdited && !this.isApplying
      if (!userMidEdit && externalChanged) {
        try {
          const formattedJSON = this.normalizeToFormatted(nextVal || '{}')
          this.setState({ jsonText: formattedJSON, isEdited: false, isValidJSON: true })
          this.originalJSON.current = nextCanonical
          this.lastExternalCanonical = nextCanonical
          if (this.editorInstance && typeof formattedJSON === 'string') {
            try {
              const currentVal = this.editorInstance.getValue?.()
              if (currentVal !== formattedJSON) {
                // Only update if different; use setValue since user not editing now.
                this.editorInstance.setValue(formattedJSON)
              }
            } catch {}
          }
        } catch (error) {
          console.error('Error updating JSON', error)
        }
      }
    }
  }

  componentWillUnmount() {
    if (this.autoApplyTimer) {
      clearTimeout(this.autoApplyTimer)
      this.autoApplyTimer = null
    }
  }

  unFormatJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      return JSON.stringify(parsed)
    } catch (error) {
      console.error('Error in unFormatJSON', error.message)
      return null
    }
  }

  normalizeToCanonical = value => {
    if (value == null) return null
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value)
        return JSON.stringify(parsed)
      } catch (e) {
        return null
      }
    }
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value)
      } catch (e) {
        return null
      }
    }
    return null
  }

  normalizeToFormatted = value => {
    if (value == null) return '{}'
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value)
        return JSON.stringify(parsed, null, 2)
      } catch (e) {
        // return raw string if not parseable
        return value
      }
    }
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value, null, 2)
      } catch (e) {
        return '{}'
      }
    }
    return '{}'
  }

  formatJSON = JSONString => {
    if (typeof JSONString === 'object') {
      try {
        return JSON.stringify(JSONString, null, 2)
      } catch (_) {
        return '{}'
      }
    }
    try {
      const parsed = JSON.parse(JSONString)
      return JSON.stringify(parsed, null, 2)
    } catch (error) {
      this.setState({ isValidJSON: false })
      return JSONString
    }
  }

  validateJSON = JSONString => {
    try {
      JSON.parse(JSONString)
      this.setState({ isValidJSON: true })
    } catch (error) {
      this.setState({ isValidJSON: false })
    }
  }

  onSetTextCode = value => {
    // Combined state update to reduce rerenders; keep editor uncontrolled
    let isValid = true
    let canonical = null
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value)
        canonical = JSON.stringify(parsed)
      } catch (e) {
        isValid = false
      }
    } else if (typeof value === 'object') {
      try {
        canonical = JSON.stringify(value)
      } catch (e) {
        isValid = false
      }
    }
    const isEdited = isValid ? this.originalJSON.current !== canonical : true
    this.setState({ jsonText: value, isValidJSON: isValid, isEdited })

    if (this.autoApplyTimer) clearTimeout(this.autoApplyTimer)
    const delay = this.props?.autoApplyDelay ?? 700
    if (isValid && isEdited) {
      this.autoApplyTimer = setTimeout(() => {
        const { isValidJSON, isEdited: stillEdited } = this.state
        if (isValidJSON && stillEdited) this.onApplyChanges()
      }, delay)
    }
  }

  onDiscardChanges = () => {
    const formattedJSON = this.formatJSON(this.originalJSON.current)
    this.setState({ jsonText: formattedJSON, isEdited: false })
  }

  onRepair = () => {
    const { jsonText } = this.state
    try {
      const repaired = jsonrepair(jsonText)
      const formattedJSON = this.formatJSON(repaired)
      this.setState({ jsonText: formattedJSON, repairMessage: null })
      this.validateJSON(repaired)
      const isEdited = this.originalJSON.current !== this.unFormatJSON(repaired)
      this.setState({ isEdited })
    } catch (error) {
      this.setState({ repairMessage: 'Unable to repair JSON' })
    }
  }

  onApplyChanges = () => {
    const { isValidJSON, jsonText } = this.state
    const { prop, setProperty, onApplyJSON } = this.props
    if (isValidJSON === true) {
      this.isApplying = true
      // If a form-based property editor context
      if (setProperty && prop?.key) setProperty(prop.key, jsonText, prop)
      // Generic callback gets both raw text and parsed JSON
      if (onApplyJSON) {
        try {
          const parsed = JSON.parse(jsonText)
          onApplyJSON(jsonText, parsed)
        } catch (_) {
          // ignore parse error; validity already checked
        }
      }
      try {
        const canonical = this.normalizeToCanonical(jsonText)
        this.originalJSON.current = canonical
        this.lastExternalCanonical = canonical
      } catch {}
      this.setState({ isEdited: false }, () => {
        setTimeout(() => {
          this.isApplying = false
        }, 0)
      })
    }
  }

  render() {
    const { prop, label, isDisabled, hasError, errorStyle, canUpdate, showLabel } = this.props
    const { jsonText, isValidJSON, isEdited, repairMessage } = this.state

    return (
      <Grid container spacing={2} style={{ width: '100%' }}>
        {prop?.label && showLabel !== false ? (
          <Grid item xs={12}>
            <Typography>{label}</Typography>
          </Grid>
        ) : null}

        {isValidJSON === false ? (
          <Grid item xs={12}>
            <Alert
              severity='warning'
              action={
                <Button color='inherit' variant='outlined' size='small' sx={{ mr: 2 }} onClick={this.onRepair}>
                  Repair
                </Button>
              }
            >
              {`JSON is not valid. ${repairMessage ?? 'Click repair to try to fix common issues.'}`}
            </Alert>
          </Grid>
        ) : (
          <Grid item xs={12} sx={{ marginBottom: '5px' }}>
            {isEdited === false ? (
              <Alert severity='info'>JSON is valid</Alert>
            ) : (
              <Alert
                severity='success'
                action={
                  <>
                    <Button color='inherit' size='small' sx={{ mr: 2 }} onClick={this.onDiscardChanges}>
                      Discard
                    </Button>
                    {/* Auto-applies when valid; keep button for explicit apply if needed */}
                    <Button
                      color='inherit'
                      variant='outlined'
                      sx={{ mr: 2 }}
                      size='small'
                      onClick={this.onApplyChanges}
                    >
                      Apply now
                    </Button>
                  </>
                }
              >
                JSON valid and edited (auto-saving)
              </Alert>
            )}
          </Grid>
        )}

        <Grid item xs={12} sx={{ height: prop?.style?.height ?? '600px', overflow: 'auto' }}>
          <ErrorBoundary>
            <div
              style={{
                flexGrow: 1,
                display: 'flex',
                flexDirection: 'column',
                height: '100%'
              }}
            >
              <Editor
                key={`json-editor-${this.props?.formObject?.obId || 'unknown'}-${this.props?.formObject?.vid || '0'}-${
                  prop?.key
                }`}
                height='100%'
                defaultLanguage='json'
                defaultValue={jsonText ?? '{}'}
                // Uncontrolled editor; we manage external sync manually to avoid caret jumps
                onChange={val => this.onSetTextCode(val ?? '')}
                theme='vs-dark'
                path={`${this.props?.formObject?.obId || 'unknown'}-${this.props?.formObject?.vid || '0'}-${
                  prop?.key
                }.json`}
                onMount={(editor /*, monaco*/) => {
                  this.editorInstance = editor
                  try {
                    if (typeof this.state.jsonText === 'string') {
                      const current = editor.getValue()
                      if (current !== this.state.jsonText) editor.setValue(this.state.jsonText)
                    }
                  } catch {}
                }}
                options={{
                  readOnly: isDisabled || canUpdate === false,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  fontSize: 15,
                  fontFamily: 'Menlo, monospace',
                  folding: true,
                  foldingStrategy: 'indentation',
                  showFoldingControls: 'always',
                  wordWrap: 'on',
                  automaticLayout: true,
                  formatOnPaste: true,
                  formatOnType: true
                }}
              />
            </div>
          </ErrorBoundary>
        </Grid>
      </Grid>
    )
  }
}

export default inputBase(JSONInputControl)
// Named export (unwrapped) for reuse in consolidated JSON editor wrappers
export { JSONInputControl as BaseJSONEditorControl }
