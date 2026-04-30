import { useState, useEffect, useRef } from 'react'

import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'

import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'
//import { jsonrepair } from 'jsonrepair'
import Editor from '@monaco-editor/react'

export const HTMLInput = props => {
  const { prop, setProperty, formObject, designMode } = props
  const [htmlText, setHtmlText] = useState('<HTML></HTML>')
  const [isValidJSON, setIsValidJSON] = useState(true)
  const [isEdited, setIsEdited] = useState(false)
  const [repairMessage, setRepairMessage] = useState(undefined)

  const originalHTML = useRef('')

  useEffect(() => {
    if (formObject && formObject[prop.key]) {
      //const formattedJSON = formatJSON(formObject[prop.key])
      setHtmlText(formObject[prop.key])
      originalHTML.current = unFormatJSON(formObject[prop.key])
      //console.log('formObject[prop.key]', formObject[prop.key])
    }
  }, [formObject, prop.key])

  const unFormatJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      return JSON.stringify(parsed)
    } catch (error) {
      return null
    }
  }

  // const formatJSON = (JSONString) => {
  //   try {
  //     const parsed = JSON.parse(JSONString);
  //     const permsString = JSON.stringify(parsed, null, 2)
  //     return permsString
  //   } catch (error) {
  //     setIsValidJSON(false)
  //     return JSONString
  //   }
  // }

  // const validateJSON = (JSONString) => {
  //   try {
  //     const parsed = JSON.parse(JSONString);
  //     setIsValidJSON(true)
  //   } catch (error) {
  //     setIsValidJSON(false)
  //   }
  // }

  const onSetTextCode = value => {
    setHtmlText(value) // Update this line
    //validateJSON(value)
    // console.log("originalJSON", originalJSON.current)
    //console.log("editedJSON", unFormatJSON(value))
    setIsEdited(originalHTML.current !== value)
  }

  const onDiscardChanges = () => {
    //const formattedJSON = formatJSON(originalHTML.current)
    setHtmlText(originalHTML.current)
    setIsEdited(false)
  }

  // const onRepair = () => {
  //   try {
  //     const repaired = jsonrepair(htmlText)
  //     const formattedJSON = formatJSON(repaired)
  //     setHtmlText(formattedJSON)
  //     setRepairMessage(null)
  //     validateJSON(repaired)
  //     setIsEdited(originalHTML.current !== unFormatJSON(repaired))
  //   } catch (error) {
  //     setRepairMessage("Unable to repair JSON")
  //   }
  // }

  const onApplyChanges = () => {
    if (isValidJSON === true) {
      setProperty(prop.key, htmlText, prop)
    }
  }

  return (
    <Grid container spacing={2}>
      {/* {prop?.label ? (<Grid item xs={12}>
        <Typography>{prop?.label}</Typography>

      </Grid>) : null} */}

      <Grid item xs={12}>
        <>
          {isEdited === false ? null : (
            <Alert
              severity='success'
              action={
                <>
                  <Button color='inherit' size='small' sx={{ mr: 2 }} onClick={onDiscardChanges}>
                    Discard
                  </Button>
                  <Button color='inherit' variant='outlined' size='small' onClick={onApplyChanges}>
                    Apply changes
                  </Button>
                </>
              }
            >
              HTML Edited edited
            </Alert>
          )}
        </>
      </Grid>
      <Grid item xs={12}>
        <div>
          <ErrorBoundary>
            <Editor
              height='300px'
              defaultLanguage='html'
              value={htmlText}
              onChange={value => onSetTextCode(value ?? '')}
              theme='vs-dark'
              options={{
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                fontSize: 14,
                automaticLayout: true
              }}
            />
          </ErrorBoundary>
        </div>
      </Grid>
    </Grid>
  )
}

export default HTMLInput
