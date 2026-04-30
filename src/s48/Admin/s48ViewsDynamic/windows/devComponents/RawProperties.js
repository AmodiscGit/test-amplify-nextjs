import React, { useEffect, useState, memo, useMemo } from 'react'
import { useDispatch } from 'react-redux'
// Replaced DataGrid with a simple editable list per request
import { TabContext, TabList, TabPanel } from '@mui/lab'
import Tab from '@mui/material/Tab'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Grid from '@mui/material/Grid'
import Alert from '@mui/material/Alert'
// Save icons removed; use main save controls
import List from '@mui/material/List'
import Button from '@mui/material/Button'
import { isEqual } from 'lodash'
import Editor from '@monaco-editor/react'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Icon from 'src/@core/components/icon'

import { useObject, useSecurity, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import { setProperty } from 'src/s48/Store/slices/objects'

//

const RawProperties = props => {
  const formObject = useObject(props.id)
  const dispatch = useDispatch()
  //console.log('RawProperties render', formObject?.props)
  const [activeTab, setActiveTab] = useState('properties')
  const { dataPerms } = useSecurity()
  const canEdit = dataPerms.canDevData() !== false
  const { openWindow } = useWindowManager()
  // Per-line save removed
  // useEffect(() => {
  //   if (formObject) {
  //     const formObjectJSON = formObject.toJSON()
  //     console.log(`formObjectJSON`, formObjectJSON)
  //     //setObjectJSON(JSON.stringifyformObject, null, 2))
  //   }
  // }, [formObject])

  // Utility helpers for list UI
  const toDisplayString = val => (typeof val === 'object' ? JSON.stringify(val) : val ?? '')

  // Helpers to detect/show ID openers
  const hasValue = v => v !== undefined && v !== null && String(v).trim().length > 0
  const siloKeys = new Set(['siloA', 'siloB', 'siloC', 'siloD', 'siloE', 'siloF', 'siloG'])
  const isIdKey = key => {
    if (!key) return false
    if (siloKeys.has(key)) return true // include silos explicitly
    if (key === 'obId') return true
    return /id$/i.test(key) // ends with Id/id (e.g., parentId, wfId, nodeId, customPropId)
  }
  // Heuristic: treat common ID-looking values as openable even if key name is not ID-like
  const isIdValue = v => {
    if (v == null) return false
    if (typeof v === 'number' && Number.isFinite(v)) return true
    const s = String(v).trim()
    if (!s) return false
    // UUID
    if (/^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$/.test(s)) return true
    // Alphanumeric token (8+ chars), optional hyphens
    if (/^[A-Za-z0-9-]{8,}$/.test(s)) return true
    return false
  }
  const IdOpenAdornment = ({ value }) => {
    const disabled = !hasValue(value)
    return (
      <InputAdornment position='end'>
        <Tooltip title={disabled ? 'No ID value' : 'Open in window'}>
          {/* span wrapper to allow tooltip on disabled buttons */}
          <span>
            <IconButton size='small' disabled={disabled} onClick={() => openWindow(value)}>
              <Icon icon='lucide:external-link' />
            </IconButton>
          </span>
        </Tooltip>
      </InputAdornment>
    )
  }

  const handlePropChange = (key, value) => {
    if (!canEdit) return
    dispatch(setProperty({ obId: formObject.obId, value, key }))
  }

  const handleOnChange = e => {
    if (dataPerms.canDevData() !== false) {
      const { name, value } = e.target
      console.log('handleOnChange', name, value)
      dispatch(setProperty({ obId: formObject.obId, value, key: name }))
    }
  }

  // New property add controls
  const [newPropKey, setNewPropKey] = useState('')
  const [newPropValue, setNewPropValue] = useState('')
  const existingPropKeys = useMemo(() => new Set((formObject?.props ?? []).map(p => p.key)), [formObject?.props])
  const trimmedNewKey = newPropKey.trim()
  const isDuplicateKey = trimmedNewKey.length > 0 && existingPropKeys.has(trimmedNewKey)
  const canAddProp = Boolean(canEdit && formObject?.obId && trimmedNewKey.length > 0 && !isDuplicateKey)
  const handleAddProp = () => {
    if (!canAddProp) return
    dispatch(setProperty({ obId: formObject.obId, key: trimmedNewKey, value: newPropValue }))
    setNewPropKey('')
    setNewPropValue('')
  }

  // Async, depth-limited JSON build to avoid UI lockups when switching tabs.
  const [jsonString, setJsonString] = useState('{}')
  useEffect(() => {
    if (activeTab !== 'json') return
    let cancelled = false

    const buildLimitedJSON = input => {
      const maxDepth = 3
      const maxEntries = 100
      const maxArrayLength = 100
      const seen = new WeakSet()

      const prune = (val, depth) => {
        const t = typeof val
        if (val == null || t === 'number' || t === 'boolean' || t === 'string') return val
        if (t === 'bigint') return val.toString()
        if (t === 'function' || t === 'symbol' || t === 'undefined') return undefined
        if (val instanceof Date) return val.toISOString()

        if (seen.has(val)) return '[Circular]'
        seen.add(val)

        if (depth >= maxDepth) {
          if (Array.isArray(val)) return `[Array(${val.length})]`
          return '[Object]'
        }

        if (Array.isArray(val)) {
          const out = []
          const len = Math.min(val.length, maxArrayLength)
          for (let i = 0; i < len; i++) out.push(prune(val[i], depth + 1))
          if (val.length > len) out.push(`... +${val.length - len} more`)
          return out
        }

        const out = {}
        const keys = Object.keys(val)
        const len = Math.min(keys.length, maxEntries)
        for (let i = 0; i < len; i++) {
          const k = keys[i]
          const v = prune(val[k], depth + 1)
          if (v !== undefined) out[k] = v
        }
        if (keys.length > len) out['...'] = `+${keys.length - len} more`
        return out
      }

      try {
        return JSON.stringify(prune(input, 0), null, 2)
      } catch (_) {
        return '{\n  "error": "Error building JSON"\n}'
      }
    }

    const compute = () => {
      try {
        // Prefer the virtual object raw payload if available to avoid proxy/materialization overhead
        const source =
          formObject && formObject.__raw
            ? formObject.__raw
            : typeof formObject?.toJSON === 'function'
            ? formObject.toJSON()
            : formObject
        if (typeof source === 'string') {
          const trimmed = source.trim()
          if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
            try {
              const parsed = JSON.parse(trimmed)
              const out = buildLimitedJSON(parsed)
              if (!cancelled) setJsonString(out)
              return
            } catch (_) {
              if (!cancelled) setJsonString(source)
              return
            }
          }
          if (!cancelled) setJsonString(source)
          return
        }
        const out = buildLimitedJSON(source)
        if (!cancelled) setJsonString(out)
      } catch (_) {
        // Last-resort attempt on the raw object
        const out = buildLimitedJSON(formObject)
        if (!cancelled) setJsonString(out)
      }
    }

    const id = setTimeout(compute, 0) // yield to paint before heavy work
    return () => {
      cancelled = true
      clearTimeout(id)
    }
  }, [formObject, activeTab])

  return (
    <TabContext value={activeTab}>
      <TabList onChange={(e, newValue) => setActiveTab(newValue)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label='Properties' value='properties' />
        <Tab label='JSON' value='json' />
        <Tab label='Window Props' value='windowProps' />
      </TabList>
      {!dataPerms.canDevData() && <Alert severity='error'>You do not have permissions to edit in this area</Alert>}
      <TabPanel value='properties' sx={{ padding: '0px' }}>
        {dataPerms.canDevData() && (
          <Alert severity='success' sx={{ mb: 2 }}>
            You have dev data perms so can edit here
          </Alert>
        )}
        {/* Per-line save buttons are shown beside edited fields below */}
        <Grid
          container
          spacing={3}
          sx={{
            backgroundColor: 'white',
            marginTop: '5px',
            width: 'calc(100% - 10px)',
            marginLeft: '0px',
            marginBottom: '80px'
          }}
        >
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='obId'
              value={formObject?.obId}
              inputProps={{ readOnly: true }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='vid'
              value={formObject?.vid}
              inputProps={{ readOnly: true }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='parentId'
              name='parentId'
              defaultValue={formObject?.parentId}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.parentId} /> }}
            />
          </Grid>

          <Grid item xs={6} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='nameSpace'
              value={formObject?.nameSpace}
              name='nameSpace'
              defaultValue={formObject?.nameSpace}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
            />
          </Grid>
          {/* ========= */}
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='siloA'
              name='siloA'
              defaultValue={formObject?.siloA}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.siloA} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='siloB'
              value={formObject?.siloB}
              name='siloB'
              defaultValue={formObject?.siloB}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.siloB} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='siloC'
              name='siloC'
              defaultValue={formObject?.siloC}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.siloC} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='siloD'
              name='siloD'
              defaultValue={formObject?.siloD}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.siloD} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='siloE'
              name='siloE'
              defaultValue={formObject?.siloE}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.siloE} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='siloF'
              name='siloF'
              defaultValue={formObject?.siloF}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.siloF} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='siloG'
              name='siloG'
              defaultValue={formObject?.siloG}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.siloG} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='Workflow ID'
              name='wfId'
              defaultValue={formObject?.wfId}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.wfId} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='Node ID'
              name='nodeId'
              defaultValue={formObject?.nodeId}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.nodeId} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='Assigned To ID'
              name='assignedToId'
              defaultValue={formObject?.assignedToId}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.assignedToId} /> }}
            />
          </Grid>
          <Grid item xs={2} sx={{ padding: '0px' }}>
            <TextField
              fullWidth
              variant='standard'
              label='Assigned To Group ID'
              name='assignedToGroupId'
              defaultValue={formObject?.assignedToGroupId}
              onChange={handleOnChange}
              inputProps={{ readOnly: !dataPerms.canDevData() }}
              InputProps={{ endAdornment: <IdOpenAdornment value={formObject?.assignedToGroupId} /> }}
            />
          </Grid>
          <Grid item xs={12}>
            <Box
              sx={{ backgroundColor: 'white', borderRadius: 1, border: theme => `1px solid ${theme.palette.divider}` }}
            >
              {/* Add new property (key/value) aligned to list layout */}
              <Box
                sx={{
                  px: 2,
                  py: 0,
                  height: 60,
                  display: 'flex',
                  alignItems: 'center',
                  borderBottom: theme => `1px solid ${theme.palette.divider}`,
                  backgroundColor: theme => theme.palette.action.hover
                }}
              >
                <Box
                  sx={{
                    flex: '0 0 25%',
                    pr: 2,
                    textAlign: 'right',
                    display: 'flex',
                    justifyContent: 'flex-end'
                  }}
                >
                  <TextField
                    size='small'
                    label='Key'
                    placeholder='propertyKey'
                    variant='standard'
                    value={newPropKey}
                    onChange={e => setNewPropKey(e.target.value)}
                    error={isDuplicateKey}
                    helperText={isDuplicateKey ? 'Key already exists' : ' '}
                    sx={{ width: { xs: '100%', sm: 260 } }}
                    disabled={!canEdit}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddProp()
                      }
                    }}
                  />
                </Box>
                <Box sx={{ flex: '1 1 auto', pr: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TextField
                    fullWidth
                    size='small'
                    label='Value'
                    placeholder='value'
                    variant='standard'
                    value={newPropValue}
                    onChange={e => setNewPropValue(e.target.value)}
                    helperText={' '}
                    disabled={!canEdit}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddProp()
                      }
                    }}
                  />
                  <Button variant='contained' size='small' onClick={handleAddProp} disabled={!canAddProp}>
                    Add
                  </Button>
                </Box>
              </Box>
              <List disablePadding>
                {(formObject?.props ?? []).map(p => {
                  const key = p.key
                  // Prefer value from formObject direct assignment if available
                  const currentVal = formObject?.[key] !== undefined ? formObject[key] : p.value
                  const displayVal = toDisplayString(currentVal)
                  const showOpen = hasValue(currentVal) && (isIdKey(key) || isIdValue(currentVal))
                  return (
                    <Box key={key} sx={{ px: 2, py: 1, display: 'flex', alignItems: 'center' }}>
                      <Box
                        sx={{
                          flex: '0 0 25%',
                          pr: 2,
                          color: 'text.secondary',
                          textAlign: 'right',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {key}
                      </Box>
                      <Box sx={{ flex: '1 1 auto', pr: 1 }}>
                        <TextField
                          fullWidth
                          size='small'
                          variant='outlined'
                          value={displayVal}
                          onChange={e => handlePropChange(key, e.target.value)}
                          disabled={!canEdit}
                          inputProps={{ readOnly: !canEdit }}
                        />
                      </Box>
                      {/* Open-in-window for ID-like props (including silos) */}
                      <Box sx={{ flex: '0 0 auto' }}>
                        <Tooltip title={showOpen ? 'Open in window' : 'Requires ID value'}>
                          <span>
                            <IconButton
                              size='small'
                              onClick={() => openWindow(currentVal)}
                              disabled={!showOpen}
                              edge='end'
                            >
                              <Icon icon='lucide:external-link' />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </Box>
                    </Box>
                  )
                })}
              </List>
            </Box>
          </Grid>
          {/* Props list renders below; DataGrid removed per request */}
        </Grid>
      </TabPanel>

      <TabPanel value='json' sx={{ p: 0 }}>
        <Alert severity='info' sx={{ m: 2, mb: 1 }}>
          JSON view is read only
        </Alert>
        {activeTab === 'json' && (
          <Box sx={{ px: 2, pb: 2, height: 'calc(100vh - 220px)' }}>
            <Editor
              height='100%'
              defaultLanguage='json'
              value={jsonString}
              theme='vs-dark'
              options={{ minimap: { enabled: false }, wordWrap: 'on', automaticLayout: true, readOnly: true }}
            />
          </Box>
        )}
      </TabPanel>

      <TabPanel value='windowProps'>
        <Editor
          height='300px'
          defaultLanguage='json'
          value={'{}'}
          theme='vs-dark'
          options={{ minimap: { enabled: false }, wordWrap: 'on', automaticLayout: true }}
        />
      </TabPanel>
    </TabContext>
  )
}

export default memo(RawProperties, (prev, next) => {
  return isEqual(prev.formObject, next.formObject) && isEqual(prev.winConfig, next.winConfig)
})
