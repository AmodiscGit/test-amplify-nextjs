//import { buildColumnFromDef } from './columnBuilder'
import React from 'react'

import { useDispatch } from 'react-redux'

import IconButton from '@mui/material/IconButton'
import { Box, Typography, Tooltip } from '@mui/material'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Link from '@mui/material/Link'
import Icon from 'src/@core/components/icon'
import { openWindow } from 'src/s48/Store/slices/windowmanager'
import { usePath } from 'src/s48/Admin/s48Hooks/hookImplementations/usePath'

import WindowThumbIconButton from '../windows/WindowThumbIconButton'
import TextField from '@mui/material/TextField'

// Local edit state cache (ephemeral; per session). In a fuller implementation this might live in Redux or row meta.
const _inlineEdits = new Map() // key: obId+field -> { value, original }

const makeEditKey = (obId, field) => `${obId}::${field}`

// Hook-like helpers (plain functions used inside renderCell components)
const getEditEntry = (obId, field, currentValue) => {
  const k = makeEditKey(obId, field)
  if (!_inlineEdits.has(k)) {
    _inlineEdits.set(k, { value: currentValue, original: currentValue })
  }
  return _inlineEdits.get(k)
}

const setEditValue = (obId, field, newVal) => {
  const k = makeEditKey(obId, field)
  const entry = _inlineEdits.get(k)
  if (entry) entry.value = newVal
  else _inlineEdits.set(k, { value: newVal, original: newVal })
}

const revertEdit = (obId, field) => {
  const k = makeEditKey(obId, field)
  const entry = _inlineEdits.get(k)
  if (entry) entry.value = entry.original
}

const commitEdit = (dispatch, row, field) => {
  const k = makeEditKey(row.obId, field)
  const entry = _inlineEdits.get(k)
  if (!entry) return
  // Only dispatch save if value changed
  if (entry.value !== entry.original) {
    // Clone row & update prop (assumes simple prop update path)
    const updated = { ...row, [field]: entry.value }
    dispatch({ type: 'objects/updateObject/pending', payload: { object: updated } }) // optimistic local update (depending on middleware)
    dispatch({ type: 'objects/saveObject/pending', payload: { object: updated } }) // rely on existing save flow
    entry.original = entry.value
  }
}

// Small React component to host hooks used by the Path column
const PathCell = ({
  obId,
  onClick,
  showLeaf = false,
  stopNameSpace = null,
  maxDepth = 10,
  size = 'small',
  separator = '›',
  labelKey = 'objName',
  maxLabelChars,
  showTooltip = false,
  fadeTail = false
}) => {
  const path = usePath(obId, stopNameSpace, maxDepth)
  const ids = Array.isArray(path?.ids) ? path.ids : []
  const objects = Array.isArray(path?.objects) ? path.objects : []
  const displayIds = showLeaf ? ids : ids.slice(0, Math.max(0, ids.length - 1))

  if (!displayIds.length) return null

  const sizeMap = {
    small: { fontSize: '0.65rem', separator: '›' },
    medium: { fontSize: '0.75rem', separator: '›' },
    large: { fontSize: '0.875rem', separator: '›' }
  }
  const sz = sizeMap[size] || sizeMap.small

  const chosenSeparator = separator || sz.separator || '›'

  const formatLabel = (obj, id) => {
    const full = (obj && (obj[labelKey] ?? obj.objName)) || id
    if (maxLabelChars && Number.isFinite(maxLabelChars) && maxLabelChars > 3 && full.length > maxLabelChars) {
      return { display: full.slice(0, maxLabelChars - 1) + '…', full }
    }
    return { display: full, full }
  }

  const fullPathString = displayIds
    .map(id => {
      const idx = ids.indexOf(id)
      const obj = idx >= 0 ? objects[idx] : null
      return formatLabel(obj, id).full
    })
    .join(` ${chosenSeparator} `)

  return (
    <Tooltip title={showTooltip ? fullPathString : ''} disableHoverListener={!showTooltip} arrow>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          minWidth: 0,
          overflow: 'hidden',
          height: '100%',
          py: 0,
          my: 0,
          position: 'relative',
          ...(fadeTail
            ? {
                '&:after': theme => ({
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: '28px',
                  height: '100%',
                  pointerEvents: 'none',
                  background: `linear-gradient(to right, rgba(255,255,255,0), ${theme.palette.background.paper})`
                })
              }
            : {})
        }}
      >
        <Breadcrumbs
          separator={chosenSeparator}
          sx={{
            m: 0,
            p: 0,
            lineHeight: 1.1,
            '& .MuiBreadcrumbs-ol': { flexWrap: 'nowrap', m: 0, p: 0, alignItems: 'center' },
            '& .MuiBreadcrumbs-li': { minWidth: 0, display: 'flex', alignItems: 'center', lineHeight: 1.1 },
            '& .MuiBreadcrumbs-separator': {
              mx: 0.5,
              fontSize: `calc(${sz.fontSize} * 1.1)`,
              fontWeight: 600,
              lineHeight: 1.1
            }
          }}
        >
          {displayIds.map(id => {
            const idx = ids.indexOf(id)
            const obj = idx >= 0 ? objects[idx] : null
            const { display, full } = formatLabel(obj, id)
            return (
              <Link
                key={id}
                href='#'
                underline='hover'
                color='inherit'
                onClick={e => onClick?.(e, id)}
                sx={{
                  fontSize: sz.fontSize,
                  maxWidth: '18ch',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  lineHeight: 1.1,
                  verticalAlign: 'middle'
                }}
                title={showTooltip ? full : undefined}
              >
                {display}
              </Link>
            )
          })}
        </Breadcrumbs>
      </Box>
    </Tooltip>
  )
}

export const buildColumnFromDef = params => {
  try {
    const {
      field,
      headerName,
      flex = 0.25,
      editable = params?.editable ?? false,
      minWidth = 170,
      maxWidth,
      variant = 'standard',
      color = 'text.secondary',
      dateConfig1 = {
        dateFormat: 'MM/DD/YYYY',
        showEndsIn: false, //optional to take date and show ends in... weeks, days, hours, minutes
        endsInThreshold: 7 //optional to set the threshold for showing ends in warning}, //optional to take date config for date formatting
      },
      displayField,
      displayValue,
      displayValue2,
      variant2 = 'standard',
      color2 = 'text.secondary',
      displayField2,
      dateConfig2 = {
        dateFormat: 'MM/DD/YYYY',
        showEndsIn: false, //optional to take date and show ends in... weeks, days, hours, minutes
        endsInThreshold: 7 //optional to set the threshold for showing ends in warning}, //optional to take date config for date formatting
      },
      align = 'left', // Add default align
      headerAlign = 'left' // Add default headerAlign
    } = params
    return {
      field: field,
      headerName: headerName ?? field,
      editable: editable,
      flex: flex ?? 0.25,
      minWidth: minWidth ?? 170,
      maxWidth: maxWidth,
      align: align, // Include align property
      headerAlign: headerAlign, // Include headerAlign property
      renderCell: ({ row }) => {
        const value1 = row[displayField ?? field]
        return (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography variant={`${variant ?? 'standard'}`} noWrap sx={{ color: color ?? 'text.secondary' }}>
              {value1}
            </Typography>
            {displayField2 ? (
              <Typography variant={`${variant2 ?? 'standard'}`} noWrap sx={{ color: color2 ?? 'text.secondary' }}>
                {displayValue2 ?? row[displayField2 ?? 'NA']}
              </Typography>
            ) : null}
          </Box>
        )
      }
    }
  } catch (error) {
    console.error(`buildColumnFromDef error`, error.message)
    return {
      field: params?.field || 'error',
      headerName: 'Error',
      align: 'left',
      headerAlign: 'left'
    }
  }
}

export const columnLibrary = {
  preview: {
    minWidth: 80,
    maxWidth: 80,
    sortable: false,
    field: 'preview',
    headerName: '',
    align: 'left',
    headerAlign: 'left',
    renderCell: ({ row }) => {
      const dispatch = useDispatch()

      const handleRowEditClick = item => {
        dispatch(openWindow({ obId: item.obId }))
      }
      return (
        <>
          <WindowThumbIconButton key={`thumb-${row?.obId ?? 'na'}`} obj={row} />
          {row?.s48openticketcount > 0 ? (
            <IconButton size='small' sx={{ color: 'red' }} onClick={() => handleRowEditClick(row)}>
              <Icon icon='mdi:ticket-confirmation' />
            </IconButton>
          ) : null}
        </>
      )
    }
  },
  editor: buildColumnFromDef({
    field: 'editor',
    headerName: 'Edited by',
    variant: 'caption',
    color: 'text.secondary',
    displayField: 'editor',
    align: 'left', // Add this
    headerAlign: 'left' // Add this
  }),
  updatedAt: buildColumnFromDef({
    field: 'updatedAt',
    headerName: 'Updated',
    variant: 'caption',
    color: 'text.secondary',
    displayField: 'updatedAtShort',
    align: 'left', // Add this
    headerAlign: 'left' // Add this
  }),
  creator: buildColumnFromDef({
    field: 'creator',
    headerName: 'Created by',
    variant: 'caption',
    color: 'text.secondary',
    displayField: 'creator',
    align: 'left', // Add this
    headerAlign: 'left' // Add this
  }),
  createdAt: buildColumnFromDef({
    field: 'createdAt',
    headerName: 'Created At',
    variant: 'caption',
    color: 'text.secondary',
    displayField: 'createDateLong',
    align: 'left', // Add this
    headerAlign: 'left' // Add this
  }),
  objName: buildColumnFromDef({
    flex: 0.3,
    minWidth: 80,
    field: 'objName',
    headerName: 'Name',
    variant: 'body1',
    color: 'text.secondary',
    displayField: 'objName',
    align: 'left', // Add this
    headerAlign: 'left' // Add this
  }),
  obId: buildColumnFromDef({
    flex: 0.2,
    field: 'obId',
    minWidth: 170,
    headerName: 'OBID',
    variant: 'caption',
    color: 'text.secondary',
    displayField: 'obId',
    align: 'left', // Add this
    headerAlign: 'left' // Add this
  }),
  nameSpace: buildColumnFromDef({
    field: 'nameSpace',
    headerName: 'Namespace',
    variant: 'caption',
    displayField: 'nameSpace',
    align: 'left', // Add this
    headerAlign: 'left' // Add this
  }),

  // Displays a clickable breadcrumb path for each row's ancestry
  // Accepts optional config via column definition: { col: 'path', stopNameSpace, showLeaf, maxDepth }
  path: (def = {}) => {
    const {
      stopNameSpace = null,
      showLeaf = false,
      maxDepth = 10,
      size = 'small',
      separator = '›',
      labelKey = 'objName',
      maxLabelChars,
      showTooltip = false,
      fadeTail = false
    } = def || {}
    return {
      field: 'path',
      headerName: 'Path',
      flex: 0.4,
      minWidth: 200,
      sortable: false,
      align: 'left',
      headerAlign: 'left',
      renderCell: ({ row }) => {
        const dispatch = useDispatch()
        const handleClick = (e, id) => {
          e.preventDefault()
          if (id) dispatch(openWindow({ obId: id }))
        }
        // Use a child component to safely use hooks
        return (
          <PathCell
            obId={row?.obId}
            onClick={handleClick}
            showLeaf={!!showLeaf}
            stopNameSpace={stopNameSpace || null}
            maxDepth={Number.isFinite(maxDepth) ? maxDepth : 10}
            size={size}
            separator={separator}
            labelKey={labelKey}
            maxLabelChars={Number.isFinite(maxLabelChars) ? maxLabelChars : undefined}
            showTooltip={!!showTooltip}
            fadeTail={!!fadeTail}
          />
        )
      }
    }
  },

  // Inline editable text field for a specified key (col definition supplies { col:'inlineText', field:'someKey' })
  inlineText: (def = {}) => {
    const { field = 'objName', minWidth = 160, flex = 0.25, headerName } = def || {}
    return {
      field: `inline_${field}`,
      headerName: headerName || field,
      sortable: false,
      flex,
      minWidth,
      align: 'left',
      headerAlign: 'left',
      renderCell: ({ row }) => {
        const baseVal = row?.[field] ?? ''
        const entry = getEditEntry(row.obId, field, baseVal)
        // Local state to avoid controlled resets from rapid re-renders
        const [val, setVal] = React.useState(entry.value ?? '')
        const [focused, setFocused] = React.useState(false)
        // Keep local state aligned if external entry.original changes (e.g., after save) and not actively editing
        React.useEffect(() => {
          if (!focused && entry.value !== val) {
            setVal(entry.value ?? '')
          }
        }, [entry.value, focused])
        const dirty = val !== entry.original
        const handleChange = e => {
          const newVal = e.target.value
          setVal(newVal), setEditValue(row.obId, field, newVal)
        }
        const handleBlur = () => {
          setFocused(false)
          // ensure map has latest value
          setEditValue(row.obId, field, val)
        }
        const handleFocus = () => setFocused(true)
        const handleKeyDown = e => {
          if (e.key === 'Escape') {
            // revert local changes
            setVal(entry.original ?? '')
            setEditValue(row.obId, field, entry.original ?? '')
            e.stopPropagation()
            return
          }
          // Allow typing spaces (DataGrid captures space for row selection unless we stop propagation)
          if (e.key === ' ' || e.code === 'Space' || e.key === 'Spacebar') {
            e.stopPropagation()
            return
          }
        }
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', pr: 0.5 }}>
            <TextField
              value={val}
              onChange={handleChange}
              onBlur={handleBlur}
              onFocus={handleFocus}
              onKeyDown={handleKeyDown}
              variant='standard'
              size='small'
              fullWidth
              InputProps={{
                sx: theme => ({
                  fontSize: theme.typography.body2.fontSize, // normalize to regular cell typography
                  lineHeight: 1.1,
                  py: 0,
                  '& .MuiInputBase-input': {
                    p: '2px 4px',
                    fontSize: theme.typography.body2.fontSize,
                    lineHeight: 1.25,
                    transition: 'background-color 0.15s, box-shadow 0.15s',
                    bgcolor: dirty ? theme.palette.action.hover : 'transparent',
                    borderRadius: 1,
                    '&:focus': {
                      backgroundColor: dirty ? theme.palette.action.hover : theme.palette.action.selected
                    }
                  }
                })
              }}
            />
          </Box>
        )
      }
    }
  },

  // Removed inlineActions (buttons relocated into windowButton when dirty)

  // rowOptionMenu: {
  //   minWidth: 50,
  //   maxWidth: 50,
  //   sortable: false,
  //   field: 'actions',
  //   headerName: '',
  //   align: 'left', // Add this
  //   headerAlign: 'left', // Add this
  //   renderCell: ({ row }) => <RowOptions row={row} />
  // },
  // editButton: {
  //   minWidth: 60,
  //   maxWidth: 60,
  //   sortable: false,
  //   field: 'edit',
  //   headerName: '',
  //   align: 'left', // Add this
  //   headerAlign: 'left', // Add this
  //   renderCell: ({ row }) => {
  //     const dispatch = useDispatch()

  //     const handleRowEditClick = item => {
  //       //router.push(`${store?.activeSubNav.path}${item.obId}`)
  //       //console.log('Dynamic Standard Table Item click', item)
  //       //dispatch(getAndSelectObject({ obId: item.obId }))
  //     }
  //     return (
  //       <IconButton size='small' onClick={() => handleRowEditClick(row)}>
  //         <Icon icon='material-symbols:edit-document-sharp' />
  //       </IconButton>
  //     )
  //   }
  // },
  windowButton: {
    minWidth: 72,
    maxWidth: 80,
    sortable: false,
    field: 'window',
    headerName: '',
    align: 'left',
    headerAlign: 'left',
    renderCell: ({ row }) => {
      const dispatch = useDispatch()
      const handleRowEditClick = item => dispatch(openWindow({ obId: item.obId }))
      const dirtyFields = Array.from(_inlineEdits.entries()).filter(
        ([k, v]) => k.startsWith(`${row.obId}::`) && v.value !== v.original
      )
      const dirty = dirtyFields.length > 0
      const saveAll = () => {
        if (!dirty) return
        let updated = { ...row }
        dirtyFields.forEach(([k, v]) => {
          const field = k.split('::')[1]
          updated[field] = v.value
        })
        dispatch({ type: 'objects/updateObject/pending', payload: { object: updated } })
        dispatch({ type: 'objects/saveObject/pending', payload: { object: updated } })
        dirtyFields.forEach(([k, v]) => (v.original = v.value))
      }
      const cancelAll = () => {
        dirtyFields.forEach(([k]) => {
          const f = k.split('::')[1]
          revertEdit(row.obId, f)
        })
      }
      return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
          <IconButton size='small' onClick={() => handleRowEditClick(row)} sx={{ p: 0.25 }} title='Open window'>
            <Icon icon='flowbite:window-outline' />
          </IconButton>
          {dirty && (
            <>
              <IconButton
                size='small'
                onClick={saveAll}
                sx={{ p: 0.25, color: theme => theme.palette.grey[700] }}
                title='Save row edits'
              >
                <Icon icon='mdi:content-save-outline' fontSize={16} />
              </IconButton>
              <IconButton
                size='small'
                onClick={cancelAll}
                sx={{ p: 0.25, color: theme => theme.palette.grey[700] }}
                title='Cancel row edits'
              >
                <Icon icon='mdi:close-circle-outline' fontSize={16} />
              </IconButton>
            </>
          )}
        </Box>
      )
    }
  },

  ticket: {
    minWidth: 60,
    maxWidth: 60,
    sortable: false,
    field: 's48openticketcount',
    headerName: '',
    align: 'left', // Add this
    headerAlign: 'left', // Add this
    renderCell: ({ row }) => {
      // const dispatch = useDispatch()

      // const handleRowEditClick = item => {
      //   dispatch(openWindow({ obId: item.obId }))
      // }
      return (
        <>
          <IconButton size='small'>
            <Icon icon='flowbite:window-outline' />
          </IconButton>
        </>
      )
    }
  }
}
