import React, { useMemo, useState, useCallback } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Autocomplete from '@mui/material/Autocomplete'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Icon from 'src/@core/components/icon'
import { ListType, useLists } from 'src/s48/Hooks/useLists'
import { buildItemFromForm } from 'src/s48/Admin/s48ViewsDynamic/subNavControls/buildItemFromForm'
import TabContext from '@mui/lab/TabContext'
import TabList from '@mui/lab/TabList'
import TabPanel from '@mui/lab/TabPanel'
import Tab from '@mui/material/Tab'
import Editor from '@monaco-editor/react'

// Lightweight contract
// Props:
// - initialItem: optional existing item fields { name, default, icon, listType, primaryKey, secondaryKey, nameSpace, siloNameSpace, siloValue, showCount, contentArea, tid, actions, __mode }
// - onCancel: () => void
// - onSave: (newItem) => void

const SubnavItemEditorModal = ({ initialItem, onCancel, onSave, moduleSubNavs = [], actionDefinitions = [] }) => {
  const generateTid = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    let tid = ''
    for (let i = 0; i < 8; i += 1) tid += chars.charAt(Math.floor(Math.random() * chars.length))
    return tid
  }

  const [form, setForm] = useState(() => {
    const actionsInput = Array.isArray(initialItem?.actions) ? initialItem.actions.join(', ') : ''
    return {
      name: initialItem?.name ?? '',
      default: initialItem?.default ?? false,
      icon: initialItem?.icon ?? '',
      listType: initialItem?.listType ?? ListType.NAME_SPACE,
      // generic
      primaryKey: initialItem?.primaryKey ?? '',
      // specific mappings for friendlier inputs
      nameSpace: initialItem?.nameSpace ?? '',
      secondaryKey: initialItem?.secondaryKey ?? '',
      parentId: initialItem?.primaryKey ?? '',
      siloNameSpace: initialItem?.siloNameSpace ?? initialItem?.nameSpace ?? '',
      siloValue: initialItem?.siloValue ?? initialItem?.primaryKey ?? '',
      workflowNodeId: initialItem?.primaryKey ?? '',
      showCount: initialItem?.showCount ?? true,
      contentArea: initialItem?.contentArea ?? 'table',
      actionsInput
    }
  })

  const [activeTab, setActiveTab] = useState('props')

  // Dedicated editable actions array (source of truth for actions tab)
  const [actionsEdit, setActionsEdit] = useState(() =>
    Array.isArray(initialItem?.actions) ? [...initialItem.actions] : []
  )

  const [rawJSON, setRawJSON] = useState(() => {
    try {
      return JSON.stringify(initialItem || {}, null, 2)
    } catch {
      return '{}'
    }
  })
  const [jsonError, setJsonError] = useState(null)

  // Load available namespaces from S48.SYS.METADATA for lookups
  const metaList = useLists({ listType: ListType.NAME_SPACE, primaryKey: 'S48.SYS.METADATA', forceLoad: true })
  const namespacesLoading = !metaList || (metaList && typeof metaList.count === 'number' && metaList.count === 0)

  const namespaceOptions = useMemo(() => {
    const items = metaList?.objects || []

    const values = items
      .map(o => o?.metaname || o?.objName || o?.nameSpaceTarget || o?.nameSpace)
      .filter(ns => typeof ns === 'string' && ns.trim().length > 0)
    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b))
  }, [metaList])

  const handleChange = (key, value) => setForm(prev => ({ ...prev, [key]: value }))

  const buildItemFromFormCb = useCallback(
    () => buildItemFromForm({ form, actionsEdit, initialItem, generateTid, ListType }),
    [form, actionsEdit, initialItem]
  )

  const rehydrateFormFromItem = useCallback(item => {
    if (!item || typeof item !== 'object') return
    setForm(prev => ({
      ...prev,
      name: item.name ?? prev.name,
      default: item.default ?? prev.default,
      icon: item.icon ?? prev.icon,
      listType: item.listType ?? prev.listType,
      primaryKey: item.primaryKey ?? prev.primaryKey,
      nameSpace: item.nameSpace ?? prev.nameSpace,
      secondaryKey: item.secondaryKey ?? prev.secondaryKey,
      parentId: item.primaryKey ?? prev.parentId,
      siloNameSpace: item.siloNameSpace ?? item.nameSpace ?? prev.siloNameSpace,
      siloValue: item.siloValue ?? item.primaryKey ?? prev.siloValue,
      workflowNodeId: item.primaryKey ?? prev.workflowNodeId,
      showCount: item.showCount ?? prev.showCount,
      contentArea: item.contentArea ?? prev.contentArea,
      actionsInput: Array.isArray(item.actions) ? item.actions.join(', ') : prev.actionsInput
    }))
    if (Array.isArray(item.actions)) setActionsEdit([...item.actions])
  }, [])

  const handleTabChange = (e, value) => {
    setActiveTab(value)
    if (value === 'json') {
      try {
        setRawJSON(JSON.stringify(buildItemFromFormCb(), null, 2))
      } catch {}
    } else if (value === 'props') {
      try {
        const parsed = JSON.parse(rawJSON)
        rehydrateFormFromItem(parsed)
        setJsonError(null)
      } catch (err) {
        setJsonError(err.message)
      }
    } else if (value === 'actions') {
      // Ensure actionsEdit reflects latest form/actionsInput before entering tab
      if (!actionsEdit || actionsEdit.length === 0) {
        const parsed = (form.actionsInput || '')
          .split(',')
          .map(s => s.trim())
          .filter(Boolean)
        setActionsEdit(parsed)
      }
    }
  }

  const handleJsonChange = value => {
    setRawJSON(value || '')
    if (!value) {
      setJsonError('Empty JSON')
      return
    }
    try {
      JSON.parse(value)
      setJsonError(null)
    } catch (err) {
      setJsonError(err.message)
    }
  }

  // Keep form.actionsInput in sync whenever actionsEdit changes
  React.useEffect(() => {
    setForm(prev => ({
      ...prev,
      actionsInput: actionsEdit.join(', ')
    }))
  }, [actionsEdit])

  const handleSubmit = () => {
    if (activeTab === 'json') {
      try {
        const parsed = JSON.parse(rawJSON)
        parsed.tid = initialItem?.tid || parsed.tid || generateTid()
        onSave?.(parsed)
      } catch (err) {
        setJsonError(err.message)
      }
      return
    }
    onSave?.(buildItemFromFormCb())
  }

  // ----- Actions Tab Helpers -----
  // Collect available actions by scanning all module subnav items plus current edits
  const availableActionPool = useMemo(() => {
    const set = new Set()
    // From module actionDefinitions (preferred definitive list)
    try {
      if (Array.isArray(actionDefinitions)) {
        actionDefinitions.forEach(def => {
          const id = def?.tid || def?.name || def?.text
          if (typeof id === 'string' && id.trim()) set.add(id.trim())
        })
      }
    } catch {}
    // From existing subnavs (legacy / supplemental)
    try {
      moduleSubNavs.forEach(sn => {
        if (Array.isArray(sn?.actions)) sn.actions.forEach(a => typeof a === 'string' && set.add(a.trim()))
      })
    } catch {}
    // From current edit state
    actionsEdit.forEach(a => typeof a === 'string' && set.add(a.trim()))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [moduleSubNavs, actionsEdit, actionDefinitions])

  const actionsAvailable = useMemo(
    () => availableActionPool.filter(a => !actionsEdit.includes(a)),
    [availableActionPool, actionsEdit]
  )

  const addAction = actionId => {
    if (!actionId) return
    setActionsEdit(prev => (prev.includes(actionId) ? prev : [...prev, actionId]))
  }

  const removeAction = idx => {
    setActionsEdit(prev => prev.filter((_, i) => i !== idx))
  }

  // Derive a display label for an action id
  const getActionLabel = useCallback(
    id => {
      if (!id) return ''

      const def = actionDefinitions.find(d => d?.tid === id || d?.name === id || d?.text === id)
      if (!def) return id
      return def.text || def.name || def.tid || id
    },
    [actionDefinitions]
  )

  const moveAction = (from, to) => {
    if (from === to || from < 0 || to < 0) return
    setActionsEdit(prev => {
      if (to >= prev.length) return prev
      const next = [...prev]
      const [m] = next.splice(from, 1)
      next.splice(to, 0, m)
      return next
    })
  }

  // Keep JSON live if user viewing JSON tab and actions order changes
  React.useEffect(() => {
    if (activeTab === 'json') {
      try {
        setRawJSON(JSON.stringify(buildItemFromFormCb(), null, 2))
      } catch {}
    }
  }, [actionsEdit, activeTab, buildItemFromFormCb])

  return (
    <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '100%' }}>
      <TabContext value={activeTab}>
        <Box sx={{ px: 2 }}>
          <Typography variant='h6' sx={{ mb: 1 }}>
            {initialItem?.__mode === 'edit' ? 'Edit Subnav Item' : 'Add Subnav Item'}
          </Typography>
          <TabList onChange={handleTabChange} aria-label='subnav editor tabs' variant='scrollable'>
            <Tab label='Properties' value='props' />
            <Tab label='Actions' value='actions' />
            <Tab label='JSON' value='json' />
          </TabList>
        </Box>
        <TabPanel value='props' sx={{ p: 0 }}>
          <Box
            sx={{
              mt: '15px',
              flex: 1,
              overflowY: 'auto',
              display: 'grid',
              gridTemplateColumns: '2fr 2fr',
              gap: 3,
              rowGap: 3,
              px: 2,
              pb: 2
            }}
          >
            {/* Properties form fields (moved earlier) */}
            <TextField
              label='Name'
              variant='standard'
              value={form.name}
              onChange={e => handleChange('name', e.target.value)}
              fullWidth
            />
            <TextField
              label='List Type'
              variant='standard'
              value={form.listType}
              onChange={e => handleChange('listType', e.target.value)}
              fullWidth
              select
              SelectProps={{ MenuProps: { disablePortal: true } }}
            >
              {[
                { value: ListType.NAME_SPACE, label: 'Namespace Lists' },
                { value: ListType.NAME_SPACE2, label: 'Namespace (Single)' },
                { value: ListType.CHILDREN, label: 'Children by Parent' },
                { value: ListType.CHILDREN_NAMESPACE, label: 'Children by Parent + Namespace' },
                { value: ListType.WORKFLOW_NODE, label: 'Workflow Node' },
                { value: ListType.ASSIGNED_TO, label: 'Assigned To' },
                { value: ListType.ASSIGNED_FROM, label: 'Assigned From' },
                { value: ListType.SILOA, label: 'Silo A' },
                { value: ListType.SILOB, label: 'Silo B' },
                { value: ListType.SILOC, label: 'Silo C' },
                { value: ListType.SILOD, label: 'Silo D' },
                { value: ListType.SILOE, label: 'Silo E' },
                { value: ListType.SILOF, label: 'Silo F' },
                { value: ListType.SILOG, label: 'Silo G' }
              ].map(opt => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label='Icon'
              variant='standard'
              value={form.icon}
              onChange={e => handleChange('icon', e.target.value)}
              fullWidth
              placeholder='ri:currency-fill'
            />
            {/* Type-specific inputs (unchanged) */}
            {[ListType.NAME_SPACE, ListType.NAME_SPACE2].includes(form.listType) && (
              <>
                <Autocomplete
                  freeSolo
                  disablePortal
                  openOnFocus
                  loading={namespacesLoading}
                  loadingText='Loading namespaces…'
                  noOptionsText='No namespaces found'
                  options={namespaceOptions}
                  value={form.nameSpace}
                  onChange={(e, val) => handleChange('nameSpace', val || '')}
                  onInputChange={(e, val) => handleChange('nameSpace', val || '')}
                  renderInput={params => (
                    <TextField {...params} label='Namespace' variant='standard' fullWidth placeholder='DATA.CURRENCY' />
                  )}
                />{' '}
                <TextField
                  label='name (optional filter)'
                  variant='standard'
                  value={form.secondaryKey}
                  onChange={e => handleChange('secondaryKey', e.target.value)}
                  fullWidth
                  placeholder='CURRENCY'
                />
              </>
            )}
            {form.listType === ListType.WORKFLOW_NODE && (
              <TextField
                label='Workflow Node ID'
                variant='standard'
                value={form.workflowNodeId}
                onChange={e => handleChange('workflowNodeId', e.target.value)}
                fullWidth
                placeholder='WF.NODE.ID'
              />
            )}
            {form.listType === ListType.CHILDREN && (
              <>
                <TextField
                  label='Parent ID'
                  variant='standard'
                  value={form.parentId}
                  onChange={e => handleChange('parentId', e.target.value)}
                  fullWidth
                  placeholder='PARENT.OBID'
                />
                <TextField
                  label='Name (optional)'
                  variant='standard'
                  value={form.secondaryKey}
                  onChange={e => handleChange('secondaryKey', e.target.value)}
                  fullWidth
                  placeholder='CHILD.NAME'
                />
              </>
            )}
            {form.listType === ListType.CHILDREN_NAMESPACE && (
              <>
                <TextField
                  label='Parent ID'
                  variant='standard'
                  value={form.parentId}
                  onChange={e => handleChange('parentId', e.target.value)}
                  fullWidth
                  placeholder='PARENT.OBID'
                />
                <Autocomplete
                  freeSolo
                  disablePortal
                  openOnFocus
                  loading={namespacesLoading}
                  loadingText='Loading namespaces…'
                  noOptionsText='No namespaces found'
                  options={namespaceOptions}
                  value={form.nameSpace}
                  onChange={(e, val) => handleChange('nameSpace', val || '')}
                  onInputChange={(e, val) => handleChange('nameSpace', val || '')}
                  renderInput={params => (
                    <TextField {...params} label='Namespace' variant='standard' fullWidth placeholder='DATA.CHILDREN' />
                  )}
                />
              </>
            )}
            {[
              ListType.SILOA,
              ListType.SILOB,
              ListType.SILOC,
              ListType.SILOD,
              ListType.SILOE,
              ListType.SILOF,
              ListType.SILOG
            ].includes(form.listType) && (
              <>
                <Autocomplete
                  freeSolo
                  disablePortal
                  openOnFocus
                  loading={namespacesLoading}
                  loadingText='Loading namespaces…'
                  noOptionsText='No namespaces found'
                  options={namespaceOptions}
                  value={form.siloNameSpace}
                  onChange={(e, val) => handleChange('siloNameSpace', val || '')}
                  onInputChange={(e, val) => handleChange('siloNameSpace', val || '')}
                  renderInput={params => (
                    <TextField
                      {...params}
                      label='Silo Namespace'
                      variant='standard'
                      fullWidth
                      placeholder='CENTRUS.LANE.SCHEDULEITEM'
                    />
                  )}
                />
                <TextField
                  label='Silo Value'
                  variant='standard'
                  value={form.siloValue}
                  onChange={e => handleChange('siloValue', e.target.value)}
                  fullWidth
                  placeholder='e.g. week number or key'
                />
              </>
            )}
            {![
              ListType.NAME_SPACE,
              ListType.NAME_SPACE2,
              ListType.WORKFLOW_NODE,
              ListType.CHILDREN,
              ListType.CHILDREN_NAMESPACE,
              ListType.SILOA,
              ListType.SILOB,
              ListType.SILOC,
              ListType.SILOD,
              ListType.SILOE,
              ListType.SILOF,
              ListType.SILOG
            ].includes(form.listType) && (
              <TextField
                label='Primary Key'
                variant='standard'
                value={form.primaryKey}
                onChange={e => handleChange('primaryKey', e.target.value)}
                fullWidth
                placeholder='Primary Key'
              />
            )}
            <TextField
              label='Content Area'
              variant='standard'
              value={form.contentArea}
              onChange={e => handleChange('contentArea', e.target.value)}
              fullWidth
              placeholder='table'
            />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={Boolean(form.showCount)}
                    onChange={e => handleChange('showCount', e.target.checked)}
                  />
                }
                label='Show Count'
              />
              <FormControlLabel
                control={
                  <Switch checked={Boolean(form.default)} onChange={e => handleChange('default', e.target.checked)} />
                }
                label='Default'
              />
            </Box>
          </Box>
        </TabPanel>
        <TabPanel value='actions' sx={{ p: 0 }}>
          <Box sx={{ mt: '15px', px: 2, pb: 2 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 3
              }}
            >
              {/* Available Actions */}
              <Box>
                <Typography variant='overline' sx={{ display: 'block', mb: 1 }}>
                  Available
                </Typography>
                <Box
                  sx={{
                    border: theme => `0px solid ${theme.palette.divider}`,
                    borderRadius: 0,
                    p: 1,
                    maxHeight: 260,
                    overflowY: 'auto'
                  }}
                >
                  {actionsAvailable.length === 0 && (
                    <Typography variant='caption' color='text.disabled'>
                      None
                    </Typography>
                  )}
                  {actionsAvailable.map(a => (
                    <Box
                      key={a}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        p: 0.5,
                        borderRadius: 1,
                        cursor: 'pointer',
                        '&:hover': { backgroundColor: 'action.hover' }
                      }}
                      onClick={() => addAction(a)}
                    >
                      <Box sx={{ display: 'flex', flexDirection: 'column', mr: 1, flex: 1, minWidth: 0 }}>
                        <Typography variant='body2' noWrap>
                          {getActionLabel(a)}
                        </Typography>
                        {getActionLabel(a) !== a && (
                          <Typography variant='caption' color='text.disabled' noWrap>
                            {a}
                          </Typography>
                        )}
                      </Box>
                      <Icon icon='mdi:plus' fontSize={16} />
                    </Box>
                  ))}
                </Box>
              </Box>
              {/* In Use Actions */}
              <Box>
                <Typography variant='overline' sx={{ display: 'block', mb: 1 }}>
                  In Use
                </Typography>
                <Box
                  sx={{
                    border: theme => `0px solid ${theme.palette.divider}`,
                    borderRadius: 1,
                    p: 1,
                    maxHeight: 260,
                    overflowY: 'auto'
                  }}
                >
                  {actionsEdit.length === 0 && (
                    <Typography variant='caption' color='text.disabled'>
                      None selected
                    </Typography>
                  )}
                  {actionsEdit.map((a, idx) => (
                    <Box
                      key={`${a}-${idx}`}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        p: 0.5,
                        mb: 0.5,
                        borderRadius: 1,
                        backgroundColor: 'background.paper',
                        border: theme => `0px solid ${theme.palette.divider}`
                      }}
                    >
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant='body2' noWrap>
                          {getActionLabel(a)}
                        </Typography>
                        {getActionLabel(a) !== a && (
                          <Typography variant='caption' color='text.disabled' noWrap>
                            {a}
                          </Typography>
                        )}
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Button
                          size='small'
                          onClick={() => moveAction(idx, idx - 1)}
                          disabled={idx === 0}
                          sx={{ minWidth: 0, p: 0.5 }}
                        >
                          <Icon icon='mdi:chevron-up' fontSize={18} />
                        </Button>
                        <Button
                          size='small'
                          onClick={() => moveAction(idx, idx + 1)}
                          disabled={idx === actionsEdit.length - 1}
                          sx={{ minWidth: 0, p: 0.5 }}
                        >
                          <Icon icon='mdi:chevron-down' fontSize={18} />
                        </Button>
                        <Button
                          size='small'
                          color='error'
                          onClick={() => removeAction(idx)}
                          sx={{ minWidth: 0, p: 0.5 }}
                        >
                          <Icon icon='mdi:delete-outline' fontSize={18} />
                        </Button>
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          </Box>
        </TabPanel>
        <TabPanel value='json' sx={{ p: 0 }}>
          <Box sx={{ px: 2, pt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant='caption'>Raw JSON (edit directly)</Typography>
            <Box sx={{ border: theme => `1px solid ${theme.palette.divider}`, borderRadius: 1, overflow: 'hidden' }}>
              <Editor
                height='320px'
                defaultLanguage='json'
                value={rawJSON}
                onChange={handleJsonChange}
                theme='vs-dark'
                options={{
                  minimap: { enabled: false },
                  wordWrap: 'on',
                  automaticLayout: true,
                  fontSize: 13,
                  scrollBeyondLastLine: false
                }}
              />
            </Box>
            {jsonError && (
              <Typography variant='caption' color='error'>
                JSON Error: {jsonError}
              </Typography>
            )}
          </Box>
        </TabPanel>
      </TabContext>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 2,
          bgcolor: 'background.paper',
          borderTop: theme => `1px solid ${theme.palette.divider}`,
          py: 2,
          px: 2
        }}
      >
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          variant='contained'
          onClick={handleSubmit}
          startIcon={<Icon icon='mdi:check' />}
          disabled={activeTab === 'json' && !!jsonError}
        >
          Save
        </Button>
      </Box>
    </Box>
  )
}

export default SubnavItemEditorModal
