import { useEffect, useState, forwardRef } from 'react'
import { cloneDeep } from 'lodash'

// ** MUI Imports
import { styled } from '@mui/material/styles'
import { useTheme } from '@mui/material/styles'
import { Box, Button, FormControl, InputLabel, MenuItem, Select, Tab, TextField, Typography } from '@mui/material'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Fade from '@mui/material/Fade'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import TabContext from '@mui/lab/TabContext'
import JSONEdit from './JSONEdit'
import ObjectEditor from './ObjectEditor'
import ErrorBoundary from 'src/s48/Admin/s48ViewsDynamic/ErrorBoundary'

import Editor from '@monaco-editor/react'

export const JSONMiniEditor = props => {
  const { editJSON, setEditJSON } = props

  const formatJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      const permsString = JSON.stringify(parsed, null, 2)
      return permsString
    } catch (error) {
      return JSONString
    }
  }

  return (
    <Grid item xs={12} sx={{ marginTop: '10px' }}>
      {editJSON ? (
        <div>
          <ErrorBoundary>
            <Editor
              height='180px'
              defaultLanguage='json'
              value={formatJSON(editJSON)}
              theme='vs-dark'
              options={{
                readOnly: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                fontSize: 12,
                automaticLayout: true
              }}
            />
          </ErrorBoundary>
        </div>
      ) : null}
    </Grid>
  )
}

export default JSONMiniEditor
