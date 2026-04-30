import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { createPortal } from 'react-dom'
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd'
import {
  Box,
  Button,
  DialogContent,
  Grid,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Radio,
  Tabs,
  Tab,
  TextField,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControlLabel,
  Checkbox
} from '@mui/material'
import Autocomplete from '@mui/material/Autocomplete'
import Icon from 'src/@core/components/icon'
import { activeSubnav as activeSubnavSelector } from 'src/s48/Store/slices/modules'
import useMetaData from 'src/s48/Hooks/useMetaData'

// Contract:
// props:
// - initialKey?: string (existing definition key when editing)
// - initialColumns?: Array<{ col?: string, field?: string, headerName?: string, minWidth?: number, maxWidth?: number, flex?: number, align?: string, headerAlign?: string }>
// - libraryKeys: string[] (keys available from columnLibrary)
// - onCancel: () => void
// - onSave: ({ key, columns, makeActive }: { key: string, columns: any[], makeActive: boolean }) => void
//
// This component is designed to be rendered inside WindowModal via useModal.

const ColumnDefinitionEditorDialog = ({ initialKey = '', initialColumns = [], libraryKeys = [], onCancel, onSave }) => {
  const [defKey, setDefKey] = useState(initialKey || '')
  // Provide stable ids for each row to ensure React moves DOM nodes on reorder
  const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  const withIds = arr => (Array.isArray(arr) ? arr.map(c => (c && c.__rid ? c : { ...c, __rid: makeId() })) : [])
  const [columns, setColumns] = useState(() => withIds(initialColumns))
  const [newColType, setNewColType] = useState('library')
  const [activeTab, setActiveTab] = useState(0) // 0=library,1=field,2=advanced
  const [libraryColKey, setLibraryColKey] = useState('')
  // Options for configurable library items (currently: path)
  const [pathOpts, setPathOpts] = useState({
    stopNameSpace: '',
    showLeaf: false,
    maxDepth: '',
    size: 'small',
    separator: '›',
    labelKey: 'objName',
    maxLabelChars: '',
    showTooltip: false,
    fadeTail: false
  })
  const [fieldName, setFieldName] = useState('')
  const [headerName, setHeaderName] = useState('')
  const [inlineEditable, setInlineEditable] = useState(false)
  const [editIdx, setEditIdx] = useState(null)
  const [adv, setAdv] = useState({
    flex: '',
    minWidth: '',
    maxWidth: '',
    editable: false,
    align: '',
    headerAlign: '',
    variant: '',
    color: '',
    displayField: '',
    displayValue: '',
    displayField2: '',
    displayValue2: '',
    variant2: '',
    color2: '',
    linkField: '',
    dateFormat: ''
  })
  const [advPanel, setAdvPanel] = useState('sizing')

  // Active subnav + metadata (for Field key suggestions)
  const activeSubnav = useSelector(activeSubnavSelector)
  const activeNameSpace = activeSubnav?.nameSpace || null
  const metaData = useMetaData(activeNameSpace)

  // Extract metadata property keys (flattened) for autocomplete suggestions (data/input controls only)
  const metaFieldKeys = useMemo(() => {
    if (!metaData) return []
    let propsVal = metaData?.properties
    try {
      if (typeof propsVal === 'string') propsVal = JSON.parse(propsVal)
    } catch {
      return []
    }
    const containerTypes = new Set(['CARD', 'ROW', 'COL', 'SECTION', 'TABS', 'TAB', 'LAYOUT', 'GROUP', 'PANEL'])
    const keys = new Set()
    const isAllUpper = key => {
      if (!key || typeof key !== 'string') return false
      const letters = key.replace(/[^A-Za-z]/g, '')
      if (!letters) return false
      return letters === letters.toUpperCase()
    }
    const isDataControl = node => {
      if (!node) return false
      const t = (node.type || '').toUpperCase()
      // Treat as container if has nested controls
      if (Array.isArray(node.controls) && node.controls.length > 0) return false
      if (!t) return false
      if (containerTypes.has(t)) return false
      return true
    }
    const walk = node => {
      if (!node) return
      if (Array.isArray(node)) return node.forEach(walk)
      if (node && typeof node === 'object') {
        if (node.key && typeof node.key === 'string' && isDataControl(node) && !isAllUpper(node.key)) keys.add(node.key)
        if (Array.isArray(node.controls)) node.controls.forEach(walk)
      }
    }
    if (Array.isArray(propsVal)) walk(propsVal)
    else if (propsVal && Array.isArray(propsVal.controls)) walk(propsVal.controls)
    return Array.from(keys).sort()
  }, [metaData])

  const metaHelperText = useMemo(() => {
    if (!activeNameSpace) return 'No active namespace context detected'
    if (!metaData) return `Loading metadata for ${activeNameSpace}...`
    if (!metaFieldKeys.length) return `No metadata keys defined for ${activeNameSpace}`
    return `${metaFieldKeys.length} metadata keys loaded from ${activeNameSpace}`
  }, [activeNameSpace, metaData, metaFieldKeys])
  // Link field options: base identity + silo fields first, then metadata keys (deduped)
  const linkFieldOptions = useMemo(() => {
    const base = ['obId', 'parentId', 'siloA', 'siloB', 'siloC', 'siloD', 'siloE', 'siloF', 'siloG']
    const set = new Set(base)
    metaFieldKeys.forEach(k => set.add(k))
    // preserve base ordering then rest alphabetical (metaFieldKeys already sorted)
    return [...base, ...metaFieldKeys.filter(k => !base.includes(k))]
  }, [metaFieldKeys])
  // react-beautiful-dnd handles dragging state and scrolling for us

  const canSave = useMemo(() => defKey && columns.length > 0, [defKey, columns.length])

  const dateFormatOptions = useMemo(
    () => [
      'short',
      'MM/DD/YYYY',
      'DD/MM/YYYY',
      'YYYY-MM-DD',
      'mm DD, YYYY',
      'DD MMM YYYY',
      'YYYY/MM/DD HH:MI',
      'YYYY-MM-DD hh:mi',
      'HH:MI',
      'hh:mi'
    ],
    []
  )

  // Dirty detection: enable Save only when key/columns changed
  const normalizeCol = useCallback(col => {
    if (!col || typeof col !== 'object') return col
    const { __rid, ...rest } = col
    const cleaned = {}
    Object.keys(rest).forEach(k => {
      if (rest[k] !== undefined) cleaned[k] = rest[k]
    })
    return cleaned
  }, [])

  const parseNum = v => {
    const n = typeof v === 'string' ? Number(v) : v
    return Number.isFinite(n) && n > 0 ? n : undefined
  }

  const buildFieldColFromState = useCallback(
    __rid => {
      const f = fieldName?.trim()
      const h = headerName?.trim()
      if (!f) return null
      const out = { __rid, field: f, headerName: h || f }
      const maybe = {}
      const flexN = parseNum(adv.flex)
      const minN = parseNum(adv.minWidth)
      const maxN = parseNum(adv.maxWidth)
      if (flexN !== undefined) maybe.flex = flexN
      if (minN !== undefined) maybe.minWidth = minN
      if (maxN !== undefined) maybe.maxWidth = maxN
      if (adv.align) maybe.align = adv.align
      if (adv.headerAlign) maybe.headerAlign = adv.headerAlign
      if (adv.editable) maybe.editable = true
      if (adv.variant) maybe.variant = adv.variant
      if (adv.color) maybe.color = adv.color
      if (adv.displayField) maybe.displayField = adv.displayField
      if (adv.displayValue) maybe.displayValue = adv.displayValue
      if (adv.displayField2) maybe.displayField2 = adv.displayField2
      if (adv.displayValue2) maybe.displayValue2 = adv.displayValue2
      if (adv.variant2) maybe.variant2 = adv.variant2
      if (adv.color2) maybe.color2 = adv.color2
      if (adv.linkField) maybe.linkField = adv.linkField
      if (adv.dateFormat) maybe.dateFormat = adv.dateFormat
      return { ...out, ...maybe }
    },
    [fieldName, headerName, adv]
  )

  const deepEqual = useCallback((a, b) => {
    if (a === b) return true
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false
      for (let i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i])) return false
      return true
    }
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const aKeys = Object.keys(a)
      const bKeys = Object.keys(b)
      if (aKeys.length !== bKeys.length) return false
      for (const k of aKeys) if (!deepEqual(a[k], b[k])) return false
      return true
    }
    return false
  }, [])

  const columnsEqual = useCallback(
    (a, b) => {
      if (!Array.isArray(a) || !Array.isArray(b)) return false
      if (a.length !== b.length) return false
      for (let i = 0; i < a.length; i++) {
        if (!deepEqual(normalizeCol(a[i]), normalizeCol(b[i]))) return false
      }
      return true
    },
    [deepEqual, normalizeCol]
  )

  const isDirty = useMemo(() => {
    const defChanged = (defKey || '') !== (initialKey || '')
    const colsChanged = !columnsEqual(columns, initialColumns)
    return defChanged || colsChanged
  }, [defKey, initialKey, columns, initialColumns, columnsEqual])

  // Ensure Advanced tab can't stay active in library mode
  useEffect(() => {
    if (newColType === 'library' && activeTab === 2) setActiveTab(0)
  }, [newColType, activeTab])

  const addLibraryCol = useCallback(() => {
    if (!libraryColKey) return
    const __rid = makeId()
    let extra = {}
    if (libraryColKey === 'path') {
      const maxD = parseNum(pathOpts.maxDepth)
      const maxChars = parseNum(pathOpts.maxLabelChars)
      extra = {
        stopNameSpace: pathOpts.stopNameSpace?.trim() || undefined,
        showLeaf: !!pathOpts.showLeaf,
        size: pathOpts.size || 'small',
        separator: pathOpts.separator?.trim() || '›',
        labelKey: pathOpts.labelKey?.trim() || 'objName',
        ...(maxD !== undefined ? { maxDepth: maxD } : {}),
        ...(maxChars !== undefined ? { maxLabelChars: maxChars } : {}),
        showTooltip: !!pathOpts.showTooltip,
        fadeTail: !!pathOpts.fadeTail
      }
    }
    setColumns(prev => [...prev, { __rid, col: libraryColKey, ...extra }])
    setLibraryColKey('')
    setPathOpts({
      stopNameSpace: '',
      showLeaf: false,
      maxDepth: '',
      size: 'small',
      separator: '›',
      labelKey: 'objName',
      maxLabelChars: '',
      showTooltip: false,
      fadeTail: false
    })
  }, [libraryColKey])

  const addFieldCol = useCallback(() => {
    const id = makeId()
    if (inlineEditable) {
      const f = fieldName?.trim()
      if (!f) return
      const base = buildFieldColFromState(id)
      if (!base) return
      const { field, headerName: hn, flex, minWidth, maxWidth, align, headerAlign } = base
      const inlineDef = {
        __rid: id,
        col: 'inlineText',
        field,
        headerName: hn,
        ...(flex !== undefined ? { flex } : {}),
        ...(minWidth !== undefined ? { minWidth } : {}),
        ...(maxWidth !== undefined ? { maxWidth } : {}),
        ...(align ? { align } : {}),
        ...(headerAlign ? { headerAlign } : {})
      }
      setColumns(prev => [...prev, inlineDef])
    } else {
      const built = buildFieldColFromState(id)
      if (!built) return
      setColumns(prev => [...prev, built])
    }
    setFieldName('')
    setHeaderName('')
    setInlineEditable(false)
    setAdv({
      flex: '',
      minWidth: '',
      maxWidth: '',
      editable: false,
      align: '',
      headerAlign: '',
      variant: '',
      color: '',
      displayField: '',
      displayValue: '',
      displayField2: '',
      displayValue2: '',
      variant2: '',
      color2: '',
      linkField: '',
      dateFormat: ''
    })
  }, [buildFieldColFromState, inlineEditable, fieldName])

  const startEditAt = useCallback(
    idx => {
      setEditIdx(idx)
      const c = columns[idx]
      if (c?.col) {
        setNewColType('library')
        setActiveTab(0)
        setLibraryColKey(c.col)
        if (c.col === 'path') {
          setPathOpts({
            stopNameSpace: c.stopNameSpace || '',
            showLeaf: !!c.showLeaf,
            maxDepth: c.maxDepth ?? '',
            size: c.size || 'small',
            separator: c.separator || '›',
            labelKey: c.labelKey || 'objName',
            maxLabelChars: c.maxLabelChars ?? '',
            showTooltip: !!c.showTooltip,
            fadeTail: !!c.fadeTail
          })
        } else if (c.col === 'inlineText') {
          // treat as field edit with inline capability
          setNewColType('field')
          setActiveTab(1)
          setInlineEditable(true)
          setFieldName(c.field || '')
          setHeaderName(c.headerName || c.field || '')
          setAdv(a => ({
            ...a,
            flex: c.flex ?? '',
            minWidth: c.minWidth ?? '',
            maxWidth: c.maxWidth ?? ''
          }))
          return
        } else {
          setPathOpts({
            stopNameSpace: '',
            showLeaf: false,
            maxDepth: '',
            size: 'small',
            separator: '›',
            labelKey: 'objName',
            maxLabelChars: '',
            showTooltip: false,
            fadeTail: false
          })
        }
      } else {
        setNewColType('field')
        setActiveTab(1)
        setFieldName(c.field || '')
        setHeaderName(c.headerName || '')
        setInlineEditable(c.col === 'inlineText')
        setAdv({
          flex: c.flex ?? '',
          minWidth: c.minWidth ?? '',
          maxWidth: c.maxWidth ?? '',
          editable: !!c.editable,
          align: c.align ?? '',
          headerAlign: c.headerAlign ?? '',
          variant: c.variant ?? '',
          color: c.color ?? '',
          displayField: c.displayField ?? '',
          displayValue: c.displayValue ?? '',
          displayField2: c.displayField2 ?? '',
          displayValue2: c.displayValue2 ?? '',
          variant2: c.variant2 ?? '',
          color2: c.color2 ?? '',
          linkField: c.linkField ?? '',
          dateFormat: c.dateFormat ?? ''
        })
      }
    },
    [columns]
  )

  const cancelEdit = useCallback(() => {
    setEditIdx(null)
    setLibraryColKey('')
    setPathOpts({
      stopNameSpace: '',
      showLeaf: false,
      maxDepth: '',
      size: 'small',
      separator: '›',
      labelKey: 'objName',
      maxLabelChars: '',
      showTooltip: false,
      fadeTail: false
    })
    setFieldName('')
    setHeaderName('')
    setInlineEditable(false)
    setAdv({
      flex: '',
      minWidth: '',
      maxWidth: '',
      editable: false,
      align: '',
      headerAlign: '',
      variant: '',
      color: '',
      displayField: '',
      displayValue: '',
      displayField2: '',
      displayValue2: '',
      variant2: '',
      color2: '',
      linkField: '',
      dateFormat: ''
    })
  }, [])

  const updateEditedCol = useCallback(() => {
    if (editIdx == null) return
    setColumns(prev => {
      const next = [...prev]
      const current = next[editIdx]
      if (!current) return prev
      if (newColType === 'library') {
        if (!libraryColKey) return prev
        let extra = {}
        if (libraryColKey === 'path') {
          const maxD = parseNum(pathOpts.maxDepth)
          const maxChars = parseNum(pathOpts.maxLabelChars)
          extra = {
            stopNameSpace: pathOpts.stopNameSpace?.trim() || undefined,
            showLeaf: !!pathOpts.showLeaf,
            size: pathOpts.size || 'small',
            separator: pathOpts.separator?.trim() || '›',
            labelKey: pathOpts.labelKey?.trim() || 'objName',
            ...(maxD !== undefined ? { maxDepth: maxD } : {}),
            ...(maxChars !== undefined ? { maxLabelChars: maxChars } : {}),
            showTooltip: !!pathOpts.showTooltip,
            fadeTail: !!pathOpts.fadeTail
          }
        }
        next[editIdx] = { __rid: current.__rid, col: libraryColKey, ...extra }
      } else {
        if (inlineEditable) {
          const f = fieldName?.trim()
          if (!f) return prev
          next[editIdx] = {
            __rid: current.__rid,
            col: 'inlineText',
            field: f,
            headerName: (headerName || f).trim() || f,
            ...(adv.flex ? { flex: parseNum(adv.flex) } : {}),
            ...(adv.minWidth ? { minWidth: parseNum(adv.minWidth) } : {}),
            ...(adv.maxWidth ? { maxWidth: parseNum(adv.maxWidth) } : {})
          }
        } else {
          const built = buildFieldColFromState(current.__rid)
          if (!built) return prev
          next[editIdx] = built
        }
      }
      return next
    })
    cancelEdit()
  }, [
    editIdx,
    newColType,
    libraryColKey,
    buildFieldColFromState,
    cancelEdit,
    pathOpts,
    inlineEditable,
    fieldName,
    headerName,
    adv
  ])

  const removeAt = useCallback(idx => {
    setColumns(prev => prev.filter((_, i) => i !== idx))
    setEditIdx(current => {
      if (current == null) return current
      if (current === idx) return null
      if (current > idx) return current - 1
      return current
    })
  }, [])

  const reinsert = useCallback((prev, from, to) => {
    const next = [...prev]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    return next
  }, [])
  const onDragEnd = useCallback(
    result => {
      const { destination, source } = result || {}
      if (!destination) return
      const from = source.index
      const to = destination.index
      if (from === to) return
      setColumns(prev => reinsert(prev, from, to))
    },
    [reinsert]
  )

  const updateLibraryKeyAt = useCallback((idx, newKey) => {
    setColumns(prev => prev.map((c, i) => (i === idx ? { ...c, col: newKey } : c)))
  }, [])

  const updateFieldAt = useCallback((idx, key, value) => {
    setColumns(prev => prev.map((c, i) => (i === idx ? { ...c, [key]: value } : c)))
  }, [])

  const handleApply = useCallback(() => {
    if (!canSave) return
    const sanitizeSizing = obj => {
      const out = { ...obj }
      const zap = key => {
        if (out[key] === 0 || out[key] === '0' || (typeof out[key] === 'number' && out[key] <= 0)) delete out[key]
      }
      zap('flex')
      zap('minWidth')
      zap('maxWidth')
      return out
    }
    const clean = columns.map(({ __rid, ...rest }) => sanitizeSizing(rest))
    onSave?.({ key: defKey.trim(), columns: clean, makeActive: false })
  }, [canSave, defKey, columns, onSave])

  const handleApplyAndClose = useCallback(() => {
    if (!canSave) return
    handleApply()
    // After applying, close dialog
    onCancel?.()
  }, [canSave, handleApply, onCancel])

  // react-beautiful-dnd handles autoscroll

  const RbdPortal = ({ children }) => {
    if (typeof window === 'undefined') return children
    let portal = document.getElementById('rbd-portal')
    if (!portal) {
      portal = document.createElement('div')
      portal.id = 'rbd-portal'
      document.body.appendChild(portal)
    }
    try {
      portal.style.position = 'fixed'
      portal.style.inset = '0'
      portal.style.zIndex = '2147483647' // ensure above windows/dialogs
      portal.style.pointerEvents = 'none' // let underlying droppables receive events
    } catch {}
    return createPortal(children, portal)
  }

  const dialogRootRef = useRef(null)
  const menuContainer = (() => {
    const node = dialogRootRef.current
    if (!node) return undefined
    return (
      node.closest('[data-win-id]') ||
      node.closest('[data-window-root]') ||
      node.closest('[data-window]') ||
      node.closest('.s48-window-root') ||
      undefined
    )
  })()

  return (
    <DialogContent sx={{ p: 2 }} ref={dialogRootRef}>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Typography variant='h6'>Column Definition</Typography>
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            size='small'
            variant='standard'
            label='Definition key'
            value={defKey}
            onChange={e => setDefKey(e.target.value)}
            placeholder='e.g. standard, compact, adminView'
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Box display='flex' alignItems='flex-end' justifyContent='flex-end'>
            <Tabs
              value={activeTab}
              onChange={(e, v) => {
                setActiveTab(v)
                setNewColType(v === 0 ? 'library' : 'field')
              }}
              textColor='primary'
              indicatorColor='primary'
              variant='standard'
              sx={{ marginTop: '10px', minHeight: 36, '& .MuiTab-root': { minHeight: 36, py: 0.5 } }}
            >
              <Tab label='From library' />
              <Tab label='Field column' />
              <Tab label='Advanced' disabled={newColType === 'library'} />
            </Tabs>
          </Box>
        </Grid>

        {/* Removed divider per request */}

        <Grid item xs={12} md={7}>
          <Box sx={{ bgcolor: theme => theme.palette.action.hover, borderRadius: 1, p: 1 }}>
            <DragDropContext onDragEnd={onDragEnd}>
              <Droppable droppableId='columns-droppable'>
                {provided => (
                  <List
                    dense
                    sx={{
                      maxHeight: 340,
                      overflowY: 'auto'
                    }}
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                    {columns.length === 0 ? (
                      <ListItem>
                        <ListItemText primary='No columns yet. Add from library or define a field column.' />
                      </ListItem>
                    ) : (
                      columns.map((c, idx) => (
                        <Draggable key={c.__rid} draggableId={c.__rid} index={idx}>
                          {(dragProvided, snapshot) => {
                            const providedStyle = dragProvided.draggableProps.style || {}
                            const mergedStyle = snapshot.isDragging
                              ? { ...providedStyle, zIndex: 2147483647 }
                              : providedStyle
                            const node = (
                              <ListItem
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                style={mergedStyle}
                                sx={{
                                  transition: 'background-color 0.15s, box-shadow 0.12s',
                                  bgcolor: snapshot.isDragging
                                    ? theme => theme.palette.action.hover
                                    : editIdx === idx
                                    ? theme => theme.palette.action.selected
                                    : undefined,
                                  borderLeft:
                                    editIdx === idx ? theme => `3px solid ${theme.palette.primary.main}` : undefined,
                                  boxShadow: snapshot.isDragging
                                    ? '0 6px 14px rgba(0,0,0,0.15), 0 2px 4px rgba(0,0,0,0.08)'
                                    : 'none'
                                }}
                                secondaryAction={
                                  <Box>
                                    <IconButton
                                      color='primary'
                                      size='small'
                                      onClick={() => startEditAt(idx)}
                                      title='Edit'
                                    >
                                      <Icon icon='mdi:pencil' />
                                    </IconButton>
                                    <IconButton color='error' size='small' onClick={() => removeAt(idx)}>
                                      <Icon icon='mdi:delete' />
                                    </IconButton>
                                  </Box>
                                }
                              >
                                {/* Drag handle */}
                                <Box
                                  sx={{ cursor: 'grab', mr: 2, display: 'flex', alignItems: 'center' }}
                                  aria-label='Drag to reorder'
                                  title='Drag to reorder'
                                  {...dragProvided.dragHandleProps}
                                >
                                  <Icon icon='mdi:drag' />
                                </Box>

                                {/* Summary-only content; editing is done on the right panel */}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', flex: 1 }}>
                                  <Typography variant='body2' sx={{ minWidth: 56, color: 'text.secondary' }}>
                                    {c.col ? 'Library' : 'Field'}
                                  </Typography>
                                  {c.col ? (
                                    <Typography variant='body2' sx={{ fontFamily: 'monospace' }}>
                                      {c.col}
                                    </Typography>
                                  ) : (
                                    <>
                                      <Typography variant='body2' sx={{ fontFamily: 'monospace' }}>
                                        {c.field}
                                      </Typography>
                                      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
                                        — {c.headerName}
                                      </Typography>
                                    </>
                                  )}
                                </Box>
                              </ListItem>
                            )
                            return snapshot.isDragging ? <RbdPortal>{node}</RbdPortal> : node
                          }}
                        </Draggable>
                      ))
                    )}
                    {provided.placeholder}
                  </List>
                )}
              </Droppable>
            </DragDropContext>
          </Box>
        </Grid>

        <Grid item xs={12} md={5}>
          <Box display='flex' flexDirection='column' gap={2}>
            {activeTab === 0 ? (
              <Box display='flex' flexDirection='column' gap={1}>
                <List
                  dense
                  disablePadding
                  sx={{
                    maxHeight: 240,
                    overflowY: 'auto',
                    '& .MuiListItemButton-root': { py: 0.25, minHeight: 28 },
                    '& .MuiListItemIcon-root': { minWidth: 28 },
                    '& .MuiRadio-root': { p: 0.25 },
                    '& .MuiTypography-root': { lineHeight: 1.2 }
                  }}
                >
                  {libraryKeys.map(k => (
                    <ListItemButton
                      key={k}
                      selected={libraryColKey === k}
                      onClick={() => setLibraryColKey(k)}
                      sx={{ py: 0.25, minHeight: 28 }}
                    >
                      <ListItemIcon sx={{ minWidth: 28 }}>
                        <Radio
                          edge='start'
                          size='small'
                          checked={libraryColKey === k}
                          tabIndex={-1}
                          disableRipple
                          sx={{ p: 0.25 }}
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={k}
                        primaryTypographyProps={{ variant: 'body2', sx: { fontFamily: 'monospace', lineHeight: 1.2 } }}
                      />
                    </ListItemButton>
                  ))}
                </List>
                {libraryColKey === 'path' && (
                  <Box display='grid' gridTemplateColumns='repeat(3, 1fr)' gap={1}>
                    <TextField
                      size='small'
                      label='ROOT namespace (stopNameSpace)'
                      variant='standard'
                      value={pathOpts.stopNameSpace}
                      onChange={e => setPathOpts(o => ({ ...o, stopNameSpace: e.target.value }))}
                      placeholder='e.g. AMIGOS.CUSTOMER*'
                    />
                    <TextField
                      size='small'
                      label='Max depth'
                      variant='standard'
                      value={pathOpts.maxDepth}
                      onChange={e => setPathOpts(o => ({ ...o, maxDepth: e.target.value }))}
                      placeholder='e.g. 10'
                    />
                    <TextField
                      size='small'
                      label='Size'
                      variant='standard'
                      value={pathOpts.size}
                      onChange={e => setPathOpts(o => ({ ...o, size: e.target.value }))}
                      placeholder='small|medium|large'
                    />
                    <TextField
                      size='small'
                      label='Separator'
                      variant='standard'
                      value={pathOpts.separator}
                      onChange={e => setPathOpts(o => ({ ...o, separator: e.target.value }))}
                      placeholder='›'
                    />
                    <TextField
                      size='small'
                      label='Label key'
                      variant='standard'
                      value={pathOpts.labelKey}
                      onChange={e => setPathOpts(o => ({ ...o, labelKey: e.target.value }))}
                      placeholder='objName'
                    />
                    <TextField
                      size='small'
                      label='Max label chars'
                      variant='standard'
                      value={pathOpts.maxLabelChars}
                      onChange={e => setPathOpts(o => ({ ...o, maxLabelChars: e.target.value }))}
                      placeholder='(optional)'
                    />
                    <FormControlLabel
                      sx={{ m: 0 }}
                      control={
                        <Checkbox
                          size='small'
                          checked={!!pathOpts.showTooltip}
                          onChange={e => setPathOpts(o => ({ ...o, showTooltip: e.target.checked }))}
                        />
                      }
                      label={<Typography variant='body2'>Tooltip</Typography>}
                    />
                    <FormControlLabel
                      sx={{ m: 0 }}
                      control={
                        <Checkbox
                          size='small'
                          checked={!!pathOpts.fadeTail}
                          onChange={e => setPathOpts(o => ({ ...o, fadeTail: e.target.checked }))}
                        />
                      }
                      label={<Typography variant='body2'>Fade tail</Typography>}
                    />
                    <FormControlLabel
                      sx={{ gridColumn: '1 / -1', m: 0 }}
                      control={
                        <Checkbox
                          size='small'
                          checked={!!pathOpts.showLeaf}
                          onChange={e => setPathOpts(o => ({ ...o, showLeaf: e.target.checked }))}
                        />
                      }
                      label={<Typography variant='body2'>Show leaf in breadcrumbs</Typography>}
                    />
                  </Box>
                )}
                <Box display='flex' justifyContent='flex-end'>
                  {editIdx == null ? (
                    <Button size='small' variant='contained' onClick={addLibraryCol} disabled={!libraryColKey}>
                      Add
                    </Button>
                  ) : (
                    <Button size='small' variant='contained' onClick={updateEditedCol} disabled={!libraryColKey}>
                      Update
                    </Button>
                  )}
                </Box>
              </Box>
            ) : activeTab === 1 ? (
              <Box display='flex' flexDirection='column' gap={1}>
                <Autocomplete
                  size='small'
                  freeSolo
                  options={metaFieldKeys}
                  value={fieldName}
                  onChange={(e, val) => setFieldName(val || '')}
                  onInputChange={(e, val) => setFieldName(val || '')}
                  slotProps={{ popper: { container: menuContainer, sx: { zIndex: 2147483646 } } }}
                  renderInput={params => (
                    <TextField
                      {...params}
                      variant='standard'
                      label='Field key'
                      placeholder='Type or pick a metadata key'
                      helperText={metaHelperText}
                    />
                  )}
                />
                <TextField
                  size='small'
                  label='Header name (optional)'
                  variant='standard'
                  value={headerName}
                  onChange={e => setHeaderName(e.target.value)}
                />
                <FormControlLabel
                  sx={{ m: 0 }}
                  control={
                    <Checkbox
                      size='small'
                      checked={!!inlineEditable}
                      onChange={e => setInlineEditable(e.target.checked)}
                    />
                  }
                  label={<Typography variant='body2'>Inline editable</Typography>}
                />
                {inlineEditable && (
                  <Typography variant='caption' color='text.secondary'>
                    Will render as an inline text editor. Save/Cancel icons appear in the window (selector) column when
                    the row is dirty.
                  </Typography>
                )}
                <Box>
                  {editIdx == null ? (
                    <Button size='small' variant='contained' onClick={addFieldCol} disabled={!fieldName?.trim()}>
                      Add
                    </Button>
                  ) : (
                    <Button size='small' variant='contained' onClick={updateEditedCol} disabled={!fieldName?.trim()}>
                      Update
                    </Button>
                  )}
                </Box>
              </Box>
            ) : (
              <Box display='flex' flexDirection='column' gap={1}>
                {newColType === 'library' && (
                  <Typography variant='caption' color='text.secondary'>
                    Advanced options apply to Field columns. Switch to Field tab to edit.
                  </Typography>
                )}

                <Accordion
                  disableGutters
                  elevation={0}
                  sx={{ bgcolor: 'transparent', border: 0 }}
                  expanded={advPanel === 'sizing'}
                  onChange={() => setAdvPanel(p => (p === 'sizing' ? null : 'sizing'))}
                >
                  <AccordionSummary sx={{ minHeight: 32, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
                    <Typography variant='body2'>Sizing & Alignment</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                    <TextField
                      size='small'
                      label='Flex'
                      variant='standard'
                      value={adv.flex}
                      onChange={e => setAdv(a => ({ ...a, flex: e.target.value }))}
                    />
                    <FormControlLabel
                      sx={{ m: 0 }}
                      control={
                        <Checkbox
                          size='small'
                          checked={!!adv.editable}
                          onChange={e => setAdv(a => ({ ...a, editable: e.target.checked }))}
                        />
                      }
                      label={<Typography variant='body2'>Editable</Typography>}
                    />
                    <TextField
                      size='small'
                      label='Min width'
                      variant='standard'
                      value={adv.minWidth}
                      onChange={e => setAdv(a => ({ ...a, minWidth: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Max width'
                      variant='standard'
                      value={adv.maxWidth}
                      onChange={e => setAdv(a => ({ ...a, maxWidth: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Align'
                      variant='standard'
                      value={adv.align}
                      onChange={e => setAdv(a => ({ ...a, align: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Header align'
                      variant='standard'
                      value={adv.headerAlign}
                      onChange={e => setAdv(a => ({ ...a, headerAlign: e.target.value }))}
                    />
                  </AccordionDetails>
                </Accordion>

                <Accordion
                  disableGutters
                  elevation={0}
                  sx={{ bgcolor: 'transparent', border: 0 }}
                  expanded={advPanel === 'primary'}
                  onChange={() => setAdvPanel(p => (p === 'primary' ? null : 'primary'))}
                >
                  <AccordionSummary sx={{ minHeight: 32, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
                    <Typography variant='body2'>Primary Text & Mapping</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                    <TextField
                      size='small'
                      label='Display field'
                      variant='standard'
                      value={adv.displayField}
                      onChange={e => setAdv(a => ({ ...a, displayField: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Display value'
                      variant='standard'
                      value={adv.displayValue}
                      onChange={e => setAdv(a => ({ ...a, displayValue: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Variant'
                      variant='standard'
                      value={adv.variant}
                      onChange={e => setAdv(a => ({ ...a, variant: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Color'
                      variant='standard'
                      value={adv.color}
                      onChange={e => setAdv(a => ({ ...a, color: e.target.value }))}
                    />
                  </AccordionDetails>
                </Accordion>

                <Accordion
                  disableGutters
                  elevation={0}
                  sx={{ bgcolor: 'transparent', border: 0 }}
                  expanded={advPanel === 'secondary'}
                  onChange={() => setAdvPanel(p => (p === 'secondary' ? null : 'secondary'))}
                >
                  <AccordionSummary sx={{ minHeight: 32, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
                    <Typography variant='body2'>Secondary Text</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                    <TextField
                      size='small'
                      label='Display field 2'
                      variant='standard'
                      value={adv.displayField2}
                      onChange={e => setAdv(a => ({ ...a, displayField2: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Display value 2'
                      variant='standard'
                      value={adv.displayValue2}
                      onChange={e => setAdv(a => ({ ...a, displayValue2: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Variant 2'
                      variant='standard'
                      value={adv.variant2}
                      onChange={e => setAdv(a => ({ ...a, variant2: e.target.value }))}
                    />
                    <TextField
                      size='small'
                      label='Color 2'
                      variant='standard'
                      value={adv.color2}
                      onChange={e => setAdv(a => ({ ...a, color2: e.target.value }))}
                    />
                  </AccordionDetails>
                </Accordion>

                <Accordion
                  disableGutters
                  elevation={0}
                  sx={{ bgcolor: 'transparent', border: 0 }}
                  expanded={advPanel === 'link'}
                  onChange={() => setAdvPanel(p => (p === 'link' ? null : 'link'))}
                >
                  <AccordionSummary sx={{ minHeight: 32, '& .MuiAccordionSummary-content': { my: 0.5 } }}>
                    <Typography variant='body2'>Link & Date</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                    <Autocomplete
                      size='small'
                      freeSolo
                      options={linkFieldOptions}
                      value={adv.linkField || ''}
                      onChange={(e, newVal) => setAdv(a => ({ ...a, linkField: newVal || '' }))}
                      onInputChange={(e, newInputVal) => setAdv(a => ({ ...a, linkField: newInputVal || '' }))}
                      slotProps={{ popper: { container: menuContainer, sx: { zIndex: 2147483646 } } }}
                      renderInput={params => (
                        <TextField
                          {...params}
                          size='small'
                          label='Link field'
                          variant='standard'
                          placeholder='Pick or type link field'
                          helperText='Field whose value becomes obId to open when clicked'
                        />
                      )}
                    />
                    <Autocomplete
                      size='small'
                      freeSolo
                      options={dateFormatOptions}
                      value={adv.dateFormat || ''}
                      onChange={(e, newVal) => setAdv(a => ({ ...a, dateFormat: newVal || '' }))}
                      onInputChange={(e, newInputVal) => setAdv(a => ({ ...a, dateFormat: newInputVal || '' }))}
                      slotProps={{ popper: { container: menuContainer, sx: { zIndex: 2147483646 } } }}
                      renderInput={params => (
                        <TextField
                          {...params}
                          variant='standard'
                          label='Date format'
                          placeholder='e.g. short or MM/DD/YYYY'
                        />
                      )}
                    />
                  </AccordionDetails>
                </Accordion>

                <Box>
                  {editIdx == null ? (
                    <Button
                      size='small'
                      variant='contained'
                      onClick={addFieldCol}
                      disabled={newColType !== 'field' || !fieldName?.trim()}
                    >
                      Add with advanced
                    </Button>
                  ) : (
                    <Button
                      size='small'
                      variant='contained'
                      onClick={updateEditedCol}
                      disabled={newColType !== 'field' || !fieldName?.trim()}
                    >
                      Update
                    </Button>
                  )}
                </Box>
              </Box>
            )}

            {editIdx != null && (
              <Box display='flex' justifyContent='flex-end' gap={1}>
                <Button size='small' variant='text' onClick={cancelEdit}>
                  Cancel edit
                </Button>
              </Box>
            )}

            <Box display='flex' justifyContent='flex-end' gap={1} mt='auto'>
              <Button size='small' variant='outlined' onClick={onCancel}>
                Cancel
              </Button>
              <Button size='small' variant='contained' disabled={!canSave || !isDirty} onClick={handleApply}>
                Apply
              </Button>
              <Button size='small' variant='contained' disabled={!canSave || !isDirty} onClick={handleApplyAndClose}>
                Apply & Close
              </Button>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </DialogContent>
  )
}

export default ColumnDefinitionEditorDialog
