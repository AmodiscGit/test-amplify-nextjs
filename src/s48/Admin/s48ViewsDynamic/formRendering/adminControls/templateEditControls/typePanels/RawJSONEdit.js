import React from 'react'
import PropTypes from 'prop-types'

import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'

import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
import { jsonrepair } from 'jsonrepair'
import Editor from '@monaco-editor/react'

import PerfectScrollbar from 'react-perfect-scrollbar'
import 'react-perfect-scrollbar/dist/css/styles.css'

import debounce from 'lodash.debounce'

class RawJSONEditor extends React.PureComponent {
  constructor(props) {
    super(props)
    console.log('RawJSONEditor props', props)

    // Determine if props.value is an object
    let jsonText
    if (props.value && typeof props.value === 'object') {
      try {
        // Stringify the object with indentation for readability
        jsonText = JSON.stringify(props.value, null, 2)
      } catch (error) {
        console.error('Failed to stringify props.value:', error)
        jsonText = '{}'
      }
    } else {
      // Use props.value directly if it's a string, or default to '{}'
      jsonText = props.value || '{}'
    }

    console.log('RawJSONEditor jsonText', jsonText)

    this.state = {
      jsonText: jsonText,
      isValidJSON: true,
      isEdited: false,
      repairMessage: undefined,
      successMessage: undefined
    }

    // Initialize originalJSON with the unformatted JSON string
    this.originalJSON = props.value ? this.unFormatJSON(jsonText) : '{}'

    // Bind debounced validation
    this.debouncedValidate = debounce(this.debouncedValidate.bind(this), 400)
    this.editorInstance = null
    this.isApplying = false
  }

  componentDidMount() {
    this.validateJSON(this.state.jsonText)
  }

  componentDidUpdate(prevProps) {
    if (prevProps.value !== this.props.value) {
      let formattedJSON
      let originalJSON
      if (this.props.value && typeof this.props.value === 'object') {
        try {
          formattedJSON = JSON.stringify(this.props.value, null, 2)
          originalJSON = this.unFormatJSON(formattedJSON)
        } catch (error) {
          console.error('Failed to stringify props.value:', error)
          formattedJSON = '{}'
          originalJSON = '{}'
        }
      } else {
        formattedJSON = this.props.value || '{}'
        originalJSON = this.unFormatJSON(formattedJSON)
      }

      this.setState({
        jsonText: formattedJSON,
        isValidJSON: true,
        isEdited: false,
        repairMessage: undefined,
        successMessage: undefined
      })

      this.originalJSON = originalJSON
    }
  }

  unFormatJSON = jsonString => {
    try {
      const parsed = JSON.parse(jsonString)
      return JSON.stringify(parsed)
    } catch (error) {
      console.error('Error in unFormatJSON:', error.message)
      return null
    }
  }

  formatJSON = jsonString => {
    try {
      const parsed = JSON.parse(jsonString)
      return JSON.stringify(parsed, null, 2)
    } catch (error) {
      console.error('Error in formatJSON:', error.message)
      return jsonString
    }
  }

  isValidJSON = jsonString => {
    try {
      JSON.parse(jsonString)
      return true
    } catch (error) {
      return false
    }
  }

  debouncedValidate(value) {
    const isValid = this.isValidJSON(value)
    const isEdited = this.originalJSON !== this.unFormatJSON(value)
    this.setState({
      isValidJSON: isValid,
      isEdited: isEdited
    })
  }

  validateJSON = jsonString => {
    const isValid = this.isValidJSON(jsonString)
    this.setState({ isValidJSON: isValid })
  }

  onSetTextCode = value => {
    // Direct state update; avoid multiple setState calls
    this.setState({ jsonText: value, successMessage: undefined })
    this.debouncedValidate(value)
  }

  onDiscardChanges = () => {
    const formattedJSON = this.formatJSON(this.originalJSON)
    this.setState({ jsonText: formattedJSON, isEdited: false, repairMessage: undefined, successMessage: undefined })
  }

  onRepair = () => {
    const { jsonText } = this.state
    try {
      const repaired = jsonrepair(jsonText)
      const formattedJSON = this.formatJSON(repaired)
      const isValid = this.isValidJSON(repaired)
      const isEdited = this.originalJSON !== this.unFormatJSON(repaired)

      this.setState({
        jsonText: formattedJSON,
        isValidJSON: isValid,
        repairMessage: null,
        isEdited: isEdited,
        successMessage: isValid ? 'JSON repaired successfully!' : undefined
      })
    } catch (error) {
      console.error('Error repairing JSON:', error)
      this.setState({ repairMessage: 'Unable to repair JSON' })
    }
  }

  onApplyChanges = evt => {
    const { isValidJSON, jsonText } = this.state
    console.log('RawJSONEditor onApplyChanges', evt)
    if (isValidJSON) {
      try {
        const parsedJSON = JSON.parse(jsonText)
        this.originalJSON = this.unFormatJSON(jsonText)
        this.setState({ isEdited: false, repairMessage: undefined, successMessage: 'Changes applied successfully!' })
      } catch (error) {
        console.error('Error applying changes:', error)
        this.setState({ isValidJSON: false, repairMessage: 'Failed to apply changes due to invalid JSON.' })
      }
    } else {
      this.setState({ repairMessage: 'Cannot apply changes because JSON is invalid.' })
    }
  }

  render() {
    const { prop, label, onApply } = this.props
    const { jsonText, isValidJSON, isEdited, repairMessage, successMessage } = this.state

    return (
      <Grid container spacing={2} style={{ width: '100%' }}>
        <Grid item xs={12}>
          <Typography variant='h6'>{label}</Typography>
        </Grid>

        {successMessage && (
          <Grid item xs={12}>
            <Alert severity='success'>{successMessage}</Alert>
          </Grid>
        )}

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
                    <Button color='inherit' size='small' sx={{ mr: 2 }} onClick={this.onApplyChanges}>
                      Apply
                    </Button>
                    <Button color='inherit' size='small' sx={{ mr: 2 }} onClick={this.onDiscardChanges}>
                      Discard
                    </Button>
                  </>
                }
              >
                JSON valid
              </Alert>
            )}
          </Grid>
        )}

        <Grid item xs={12} sx={{ height: '600px', overflow: 'auto' }}>
          <ErrorBoundary>
            <div
              style={{
                flexGrow: 1,
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <PerfectScrollbar>
                <Editor
                  height='560px'
                  defaultLanguage='json'
                  defaultValue={jsonText ?? '{}'}
                  onChange={val => this.onSetTextCode(val ?? '{}')}
                  onMount={editor => {
                    this.editorInstance = editor
                    try {
                      const current = editor.getValue()
                      if (current !== this.state.jsonText) editor.setValue(this.state.jsonText)
                    } catch (_) {}
                  }}
                  theme='vs-dark'
                  options={{
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    wordWrap: 'on',
                    fontSize: 14,
                    automaticLayout: true
                  }}
                />
              </PerfectScrollbar>
            </div>
          </ErrorBoundary>
        </Grid>
      </Grid>
    )
  }
}

RawJSONEditor.propTypes = {
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  prop: PropTypes.shape({
    key: PropTypes.string.isRequired
  }).isRequired,
  setProperty: PropTypes.func.isRequired,
  label: PropTypes.string,
  onApply: PropTypes.func
}

RawJSONEditor.defaultProps = {
  value: '{}',
  label: 'JSON Editor',
  onApply: () => {}
}

export default RawJSONEditor
