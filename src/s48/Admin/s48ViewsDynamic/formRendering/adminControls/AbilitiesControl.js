import { useState, useEffect } from 'react'
import { Button, TextField, Paper, Grid, FormControl, InputLabel, Select, MenuItem, Tab } from '@mui/material'
import { TabList, TabPanel, TabContext } from '@mui/lab'
import Editor from '@monaco-editor/react'

export const AbilitiesEditor = props => {
  const { prop, formObject } = props

  const [permissions, setPermissions] = useState({ text: '', perms: [] })
  const [tempPermissions, setTempPermissions] = useState({ text: '', perms: [] })
  const [controlTab, setControlTab] = useState('CONTROL')
  const [validJSON, setValidJSON] = useState(true)

  useEffect(() => {
    let permsArray = []
    try {
      console.log(`useEffect formObject`, formObject, prop.key)
      console.log(`formObject[prop.key]`, formObject[prop.key])
      let permsString = formatJSON(formObject[prop.key])
      permsArray = JSON.parse(permsString)
      if (Array.isArray(permsArray?.perms)) {
        const permsObj = {
          text: permsString,
          perms: permsArray.perms
        }
        setTempPermissions(permsObj)
        setPermissions(permsObj)
      }
    } catch (error) {
      console.error('Error', error.message)
    }
  }, [formObject])

  const formatJSON = JSONString => {
    try {
      const parsed = JSON.parse(JSONString)
      const permsString = JSON.stringify(parsed, null, 2)
      return permsString
    } catch (error) {
      return JSONString
    }
  }

  const hasEdit = () => {
    return permissions.text !== tempPermissions.text
  }

  const tabChange = (event, value) => {
    setControlTab(value)
  }

  const handleAdd = () => {
    setTempPermissions([...tempPermissions, { action: 'update', subject: '' }])
  }

  const handleSave = () => {
    setPermissions(tempPermissions)
  }

  const handleCancel = () => {
    setTempPermissions(permissions)
  }

  const onBlur = () => {
    // try {
    //   const newTempPermissions = { ...tempPermissions }
    //   const parsed = JSON.parse(tempPermissions.text);
    //   newTempPermissions.text = JSON.stringify(parsed, null, 2)
    //   setTempPermissions(newTempPermissions)
    // } catch (err) {
    //   // Invalid JSON, handle error
    // }
  }

  const onSetTextCode = value => {
    const newTempPermissions = { ...tempPermissions }
    newTempPermissions.text = value
    try {
      const parsed = JSON.parse(value)
      newTempPermissions.perms = parsed.perms
    } catch (error) {}
    setTempPermissions(newTempPermissions)
    console.log('onSetTextCode', value)
  }

  const handleInputChange = (index, key, value) => {
    const newTempPermissions = { ...tempPermissions }
    console.log('newTempPermissions[index]', newTempPermissions.perms[index])
    newTempPermissions.perms[index][key] = value
    newTempPermissions.text = JSON.stringify(newTempPermissions.perms, null, 2)
    console.log('newTempPermissions', newTempPermissions)
    setTempPermissions(newTempPermissions)
  }

  const handleRemove = index => {
    const newTempPermissions = [...tempPermissions]
    newTempPermissions.splice(index, 1)
    setTempPermissions(newTempPermissions)
  }

  return (
    <>
      <Grid container alignItems='center'>
        <Grid item xs={9}>
          {prop?.label}
        </Grid>
        <Grid item xs={3}>
          <TabContext value={controlTab}>
            <TabList
              onChange={tabChange}
              aria-label='simple tabs example'
              sx={{ justifyContent: 'flex-end' }} // Align tabs to the right
            >
              <Tab value='CONTROL' label='Visual' />
              <Tab value='JSON' label='JSON' />
            </TabList>
          </TabContext>
        </Grid>
      </Grid>
      <div>
        <Paper elevation={3} sx={{ padding: 2, marginTop: 2 }}>
          {controlTab === 'CONTROL' ? (
            <>
              {tempPermissions.perms.map((perm, index) => (
                <Grid container key={index} spacing={2} sx={{ marginTop: 1 }}>
                  <Grid item xs={3}>
                    <FormControl variant='standard' fullWidth>
                      <InputLabel>Action</InputLabel>
                      <Select
                        value={perm.action}
                        selected
                        onChange={e => handleInputChange(index, 'action', e.target.value)}
                      >
                        <MenuItem value={'create'}>create</MenuItem>
                        <MenuItem value={'read'}>read</MenuItem>
                        <MenuItem value={'update'}>update</MenuItem>
                        <MenuItem value={'delete'}>delete</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={7}>
                    <TextField
                      label='Subject'
                      variant='standard'
                      fullWidth
                      value={perm.subject}
                      onChange={e => handleInputChange(index, 'subject', e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={2}>
                    <Button
                      style={{ marginTop: '15px' }}
                      variant='outlined'
                      color='secondary'
                      size='small'
                      onClick={() => handleRemove(index)}
                    >
                      Remove
                    </Button>
                  </Grid>
                </Grid>
              ))}
            </>
          ) : (
            <div>
              <Editor
                height='300px'
                defaultLanguage='json'
                value={tempPermissions?.text ?? '{}'}
                onChange={val => onSetTextCode(val ?? '{}')}
                theme='vs-dark'
                options={{
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  wordWrap: 'on',
                  fontSize: 14,
                  automaticLayout: true
                }}
              />
            </div>
            // <TextField
            //   fullWidth
            //   label={`${prop?.label ?? prop.key}`}
            //   name={`input-${prop.key}`}
            //   variant="standard"
            //   multiline
            //   rows={5}
            //   key={`input-${prop.key}`}
            //   defaultValue={tempPermissions.text}
            // />
          )}
          <Grid container style={{ marginTop: '10px' }}>
            <Button variant='outlined' size='small' color='primary' style={{ marginRight: '10px' }} onClick={handleAdd}>
              Add
            </Button>
            <Button
              variant='outlined'
              disabled={hasEdit() === false}
              size='small'
              color='primary'
              style={{ marginRight: '10px' }}
              onClick={handleSave}
            >
              Save
            </Button>
            <Button
              variant='outlined'
              size='small'
              color='secondary'
              style={{ marginRight: '10px' }}
              onClick={handleCancel}
            >
              Cancel
            </Button>
          </Grid>
        </Paper>
      </div>
    </>
  )
}

export default AbilitiesEditor
