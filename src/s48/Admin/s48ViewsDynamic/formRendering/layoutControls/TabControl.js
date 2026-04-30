import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { useDispatch } from 'react-redux'
// ** MUI Imports
import Grid from '@mui/material/Grid'
import ControlRenderer from '../ControlRenderer'
import Tab, { tabClasses } from '@mui/material/Tab'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'
import { Card, CardContent, Box, IconButton, TextField, Stack, Badge } from '@mui/material'
import Portal from '@mui/material/Portal'
import { styled } from '@mui/material/styles'
import MuiTabList, { TabListProps } from '@mui/lab/TabList'

// ** Icon Imports
import Icon from 'src/@core/components/icon'
import * as windowFuncs from 'src/s48/Store/slices/global'
import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

import PropertyGenericEditorModal from '../../windows/devComponents/PropertyGenericEditorModal'
import { registerTabControl } from '../focusManager'
import ControlsEmptyDropZone from './components/ControlsEmptyDropZone'
import { modifyMetaData } from 'src/s48/Store/slices/metaData'
import MetaUpdateWaiter, { openMetaUpdateWaiter } from '../../windows/devComponents/MetaUpdateWaiter'
import { TabBadgeProvider } from 'src/s48/Admin/s48Hooks/TabBadgeContext'

// Global feature toggle for tab badges
const TAB_BADGES_ENABLED = false

const TabControl = props => {
  const {
    winId: passedWinId,
    prop,
    designMode,
    registerLayoutDevActions,
    metaDataVid,
    formObject,
    openModal,
    closeModal
  } = props
  //console.log('TabControl prop:', { prop })
  const dispatch = useDispatch()
  const { devMode } = useWindowManager()
  const [selectedTab, _setTab] = useState(null)
  // Tab DnD reorder disabled for now; use the Reorder button instead
  const hoverRef = useRef({ timer: null, key: null })

  // Maximize/restore state and overlay positioning (mirrors CardControl)
  // One-time initial maximize from override prop.maximised / prop.maximized
  const resolvedWinId = passedWinId || formObject?.obId

  const { layoutMaxState, initLayoutMaxState, reInitLayoutMaxState, toggleLayoutMaxState, getAllTabBadges } =
    useWindowManager(resolvedWinId)
  useEffect(() => {
    if (!prop?.key) return
    if (formObject?.nodeId) {
      reInitLayoutMaxState({
        layoutKey: prop.key,
        obId: formObject?.obId,
        overrideMaximised: prop?.maximised || prop?.maximized
      })
    } else {
      initLayoutMaxState({
        layoutKey: prop.key,
        obId: formObject?.obId,
        overrideMaximised: prop?.maximised || prop?.maximized
      })
    }
  }, [
    prop?.key,
    formObject?.obId,
    formObject?.nodeId,
    prop?.maximised,
    prop?.maximized,
    initLayoutMaxState,
    reInitLayoutMaxState
  ])
  const isMaximized = layoutMaxState?.[resolvedWinId]?.[prop?.key]?.isMaximized === true
  const containerRef = useRef(null)
  const [placeholderHeight, setPlaceholderHeight] = useState(null)
  const [overlayRect, setOverlayRect] = useState(null)
  const hostRef = useRef(null)
  const showMaximize = prop?.showMaximize !== false

  const findContentHost = node => {
    if (!node) return document.body

    const sel =
      '[data-content-area], [data-form-area], main, [role="main"], .content-area, #content-area, .layout-content, .MuiContainer-root'
    const explicit = node.closest ? node.closest(sel) : null
    if (explicit) return explicit
    let el = node.parentElement
    let candidate = null
    const vw = window.innerWidth
    const vh = window.innerHeight
    while (el && el !== document.body) {
      const rect = el.getBoundingClientRect()
      const smaller = rect.width <= vw - 1 || rect.height <= vh - 1
      const offset = rect.left > 0 || rect.top > 0
      if (smaller || offset) candidate = el
      el = el.parentElement
    }
    return candidate || document.body
  }

  const computeOverlayRect = useCallback(() => {
    const host = findContentHost(containerRef.current)
    if (!host) return
    hostRef.current = host
    const rect = host.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const top = Math.max(rect.top, 0)
    const left = Math.max(rect.left, 0)
    const width = Math.min(Math.max(rect.width, 0), vw - left)
    const height = Math.min(Math.max(rect.height, 0), vh - top)
    setOverlayRect({ top, left, width, height })
  }, [])

  const toggleMaximize = e => {
    e?.stopPropagation?.()
    if (!isMaximized) {
      const rect = containerRef.current?.getBoundingClientRect?.()
      if (rect?.height) setPlaceholderHeight(rect.height)
      computeOverlayRect()
    }
    toggleLayoutMaxState(prop?.key)
  }

  useEffect(() => {
    if (!showMaximize && isMaximized) {
      toggleLayoutMaxState(prop?.key)
    }
  }, [showMaximize, isMaximized, toggleLayoutMaxState, prop?.key])

  useEffect(() => {
    if (!isMaximized) return
    // If we started maximized via override and haven't measured yet, do initial measurement
    if (placeholderHeight == null) {
      const rect = containerRef.current?.getBoundingClientRect?.()
      if (rect?.height) setPlaceholderHeight(rect.height)
    }
    const handle = () => computeOverlayRect()
    window.addEventListener('resize', handle)
    window.addEventListener('scroll', handle, true)
    const scrollHost = hostRef.current || findContentHost(containerRef.current)
    if (scrollHost) scrollHost.addEventListener('scroll', handle, { passive: true })
    computeOverlayRect()
    const raf = requestAnimationFrame(computeOverlayRect)
    return () => {
      window.removeEventListener('resize', handle)
      window.removeEventListener('scroll', handle, true)
      if (scrollHost) scrollHost.removeEventListener('scroll', handle)
      cancelAnimationFrame(raf)
    }
  }, [isMaximized, computeOverlayRect, placeholderHeight])

  const userTouchedRef = useRef(false)

  const internalSetTab = val => {
    userTouchedRef.current = true
    _setTab(val)
  }
  useEffect(() => {
    if (!prop?.controls) return
    const visibleTabControls = prop.controls.filter(tab => tab?.visible !== false)
    if (!visibleTabControls.length) return
    // Priority: explicit prop.selectedTab (from override), then per-tab selected flag, else first
    let desired = null
    if (prop?.selectedTab && visibleTabControls.some(t => t.key === prop.selectedTab)) {
      desired = `tab-${prop.selectedTab}`
    } else {
      const selectedOverride = visibleTabControls.find(t => t.selected === true)
      desired = selectedOverride ? `tab-${selectedOverride.key}` : `tab-${visibleTabControls[0].key}`
    }
    // Only auto-select if user hasn't chosen yet
    if (!userTouchedRef.current && selectedTab !== desired) {
      _setTab(desired)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prop?.controls])

  // Register this TabControl for programmatic tab selection
  useEffect(() => {
    if (!prop?.key) return
    const visibleTabs = (prop?.controls || []).filter(t => t?.visible !== false).map(t => t.key)

    const unregister = registerTabControl(
      prop.key,
      {
        selectTab: tabKey => _setTab(`tab-${tabKey}`),
        tabKeys: visibleTabs
      },
      { winId: resolvedWinId, obId: formObject?.obId }
    )
    return unregister
  }, [prop?.key, prop?.controls, formObject?.obId, resolvedWinId])

  const setTab = value => {
    //console.log(`Setting tab for tab  control ${prop.key}`, value)
    internalSetTab(value)
    dispatch(windowFuncs.setWindowTab({ winId: resolvedWinId, tabId: prop.key, value: `tab-${value}` }))
  }

  // Cleanup any pending hover timer on unmount
  useEffect(() => {
    return () => {
      if (hoverRef.current?.timer) clearTimeout(hoverRef.current.timer)
      hoverRef.current = { timer: null, key: null }
    }
  }, [])

  const clearHoverTimer = () => {
    if (hoverRef.current?.timer) clearTimeout(hoverRef.current.timer)
    hoverRef.current = { timer: null, key: null }
  }

  const isControlDrag = e => {
    try {
      if (!devMode) return false
      // Prefer global flags set by DevInspector/layout handle to avoid reading dataTransfer during dragover
      if (typeof window !== 'undefined') {
        if (window.devInspectorDrag?.active) return true
        if (window.layoutControlDragActive) return true
      }
      const dt = e?.dataTransfer
      const types = dt?.types
      if (!types) return false
      // If this is our tab-reorder drag, do not treat as a control drag
      if (types.includes?.('application/json') || types.contains?.('application/json')) {
        try {
          const json = dt.getData('application/json')
          if (json) {
            const data = JSON.parse(json)
            if (data?.type === 'TAB_REORDER') return false
          }
        } catch {}
      }
      // Existing controls dragged from the canvas use text/plain
      if (types.includes?.('text/plain') || types.contains?.('text/plain')) return true
      // New controls dragged from the DevBar use application/json with { type: 'DRAGGABLE_CONTROL', controlType, ... }
      if (types.includes?.('application/json') || types.contains?.('application/json')) {
        try {
          const json = dt.getData('application/json')
          if (!json) return false
          const data = JSON.parse(json)
          return data?.type === 'DRAGGABLE_CONTROL'
        } catch {
          return false
        }
      }
      return false
    } catch {
      return false
    }
  }

  const handleTabDragOver = tabKey => e => {
    if (!isControlDrag(e)) return
    e.preventDefault()
    const value = `tab-${tabKey}`
    if (selectedTab === value) return
    if (hoverRef.current.key !== tabKey) {
      clearHoverTimer()
      hoverRef.current.key = tabKey
      hoverRef.current.timer = setTimeout(() => {
        setTab(value)
        clearHoverTimer()
      }, 150)
    }
  }

  const handleTabDragLeave = tabKey => () => {
    if (hoverRef.current.key === tabKey) {
      clearHoverTimer()
    }
  }

  // Edit button moved to withLayoutDropZones dev hover UI

  // Choose TabList style based on prop.tabStyle ('button' or default)
  const TabList =
    prop.tabStyle !== 'standard'
      ? styled(MuiTabList)(({ theme }) => ({
          width: '100%',
          borderBottom: '0 !important',
          '&, & .MuiTabs-scroller': {
            boxSizing: 'content-box',
            padding: theme.spacing(1.25, 1.25, 1),
            margin: theme.spacing(-1.25, -1.25, -6) + ' !important'
          },
          '& .MuiTabs-indicator': {
            display: 'none'
          },
          ...(prop.light
            ? {
                // Light mode: selected tab is white, unselected is dark
                '& .Mui-selected': {
                  boxShadow: theme.shadows[2],
                  backgroundColor: theme.palette.common.white,
                  color: theme.palette.text.primary + ' !important'
                },
                '& .MuiTab-root': {
                  lineHeight: 1,
                  borderRadius: 3,
                  minHeight: 32,
                  backgroundColor: theme.palette.primary.main,
                  color: theme.palette.common.white + ' !important'
                }
              }
            : {
                // Default: selected tab is dark, unselected is light
                '& .Mui-selected': {
                  boxShadow: theme.shadows[2],
                  backgroundColor: theme.palette.primary.main,
                  color: theme.palette.common.white + ' !important'
                },
                '& .MuiTab-root': {
                  lineHeight: 1,
                  borderRadius: 3,
                  minHeight: 32
                }
              }),
          height: 32,
          paddingTop: 4,
          paddingBottom: 4,
          '& .MuiTab-root:hover': {
            color: theme.palette.primary.main
          }
        }))
      : MuiTabList

  const tabChange = (event, value) => {
    setTab(value)
  }

  // Keep selectedTab valid if tabs change (e.g., after delete)
  useEffect(() => {
    const visible = (prop?.controls || []).filter(t => t?.visible !== false)
    if (!visible.length) {
      _setTab(null)
      return
    }
    if (!selectedTab) return
    const curKey = String(selectedTab).replace(/^tab-/, '')
    if (!visible.some(t => t.key === curKey)) {
      _setTab(`tab-${visible[0].key}`)
    }
  }, [prop?.controls, selectedTab])

  const handleOpenRenameTab = tab => e => {
    if (e) {
      e.stopPropagation?.()
      e.preventDefault?.()
    }
    const ns = formObject?.nameSpace
    const initialVid = metaDataVid
    const initialLabel = tab?.label || ''

    const TabRenameDialog = () => {
      const [value, setValue] = useState(initialLabel)
      return (
        <Box sx={{ p: 2 }}>
          <Typography variant='h6' sx={{ mb: 2 }}>
            Rename tab
          </Typography>
          <TextField
            autoFocus
            fullWidth
            variant='standard'
            label='Tab name'
            value={value}
            onChange={ev => setValue(ev.target.value)}
          />
          <Stack direction='row' spacing={1} justifyContent='flex-end' sx={{ mt: 2 }}>
            <Button variant='outlined' size='small' onClick={() => closeModal?.()}>
              Cancel
            </Button>
            <Button
              variant='contained'
              size='small'
              disabled={!value?.trim()}
              onClick={() => {
                const newLabel = value?.trim()
                closeModal?.()
                if (!newLabel) return
                dispatch(
                  modifyMetaData({
                    nameSpace: ns,
                    controlModification: {
                      type: 'UPDATE_CONTROL',
                      subject: tab.key,
                      data: { label: newLabel }
                    }
                  })
                )
                openMetaUpdateWaiter({
                  openModal,
                  closeModal,
                  nameSpace: ns,
                  initialVid,
                  message: 'Updating tab…',
                  highlightKey: tab.key,
                  width: 34,
                  height: 18
                })
              }}
            >
              Save
            </Button>
          </Stack>
        </Box>
      )
    }
    openModal?.({ component: <TabRenameDialog />, width: 46, height: 36 })
  }

  const handleAddTab = useCallback(() => {
    const ns = formObject?.nameSpace
    const initialVid = metaDataVid
    const parentKey = prop?.key
    if (!parentKey || !ns) return
    const existingKeys = (prop?.controls || []).map(t => t.key)
    const firstExistingVisible = (prop?.controls || []).find(t => t?.visible !== false)
    const autoKey = `TAB_${Date.now()}`

    const AddTabDialog = () => {
      const [label, setLabel] = useState('New tab')
      const [keyVal, setKeyVal] = useState(autoKey)
      const [labelErr, setLabelErr] = useState('')
      const [keyErr, setKeyErr] = useState('')

      const onLabelChange = ev => {
        const v = String(ev.target.value || '')
        setLabel(v)
        setLabelErr(v.trim() ? '' : 'Required')
      }

      const onKeyChange = ev => {
        const v = String(ev.target.value || '').toUpperCase()
        setKeyVal(v)
        setKeyErr(v.trim() ? '' : 'Required')
      }

      const doSave = async () => {
        let newKey = (keyVal || '').trim().toUpperCase() || autoKey
        let newLabel = (label || '').trim()
        if (!newLabel) newLabel = newKey
        if (existingKeys.includes(newKey)) newKey = `${newKey}_${Date.now()}`
        _setTab(`tab-${newKey}`)
        closeModal?.()
        await dispatch(
          modifyMetaData({
            nameSpace: ns,
            controlModification: {
              type: 'INSERT_LAYOUT_CONTROL_INTO',
              target: parentKey,
              controlType: 'TAB',
              label: newLabel,
              key: newKey
            }
          })
        )
        if (firstExistingVisible && firstExistingVisible.key && firstExistingVisible.key !== newKey) {
          await dispatch(
            modifyMetaData({
              nameSpace: ns,
              controlModification: {
                type: 'MOVE_CONTROL',
                target: firstExistingVisible.key,
                subject: newKey,
                position: 'before'
              }
            })
          )
        }
        openMetaUpdateWaiter({
          openModal,
          closeModal,
          nameSpace: ns,
          initialVid,
          message: 'Adding tab…',
          highlightKey: newKey,
          width: 30,
          height: 16
        })
      }

      return (
        <Box sx={{ p: 2 }}>
          <Typography variant='h6' sx={{ mb: 2 }}>
            Add tab
          </Typography>
          <TextField
            autoFocus
            fullWidth
            variant='standard'
            label='Label'
            value={label}
            onChange={onLabelChange}
            helperText={labelErr || 'Display name for the tab'}
            error={Boolean(labelErr)}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            variant='standard'
            label='Tab key'
            value={keyVal}
            onChange={onKeyChange}
            helperText={keyErr || 'Uppercase key'}
            error={Boolean(keyErr)}
          />
          <Stack direction='row' spacing={1} justifyContent='flex-end' sx={{ mt: 2 }}>
            <Button variant='outlined' size='small' onClick={() => closeModal?.()}>
              Cancel
            </Button>
            <Button variant='contained' size='small' disabled={!label?.trim() || !keyVal?.trim()} onClick={doSave}>
              Add
            </Button>
          </Stack>
        </Box>
      )
    }
    openModal?.({ component: <AddTabDialog />, width: 46, height: 36 })
  }, [dispatch, prop?.key, formObject?.nameSpace, metaDataVid, prop?.controls, openModal, closeModal])

  const handleOpenReorderTabs = useCallback(() => {
    const ns = formObject?.nameSpace
    const initialVid = metaDataVid
    const parentKey = prop?.key
    const visibleTabs = (prop?.controls || []).filter(t => t?.visible !== false)
    if (!parentKey || !ns || !visibleTabs.length) return

    const ReorderTabsDialog = () => {
      const [items, setItems] = useState(visibleTabs.map(t => ({ key: t.key, label: t.label || t.key })))
      const [dragState, setDragState] = useState({ dragIndex: null, overIndex: null, position: null })

      const clearDrag = () => setDragState({ dragIndex: null, overIndex: null, position: null })

      const handleDragStart = index => e => {
        setDragState({ dragIndex: index, overIndex: index, position: 'before' })
        try {
          e.dataTransfer.effectAllowed = 'move'
          // For Firefox we must set some data
          e.dataTransfer.setData('text/plain', items[index].key)
        } catch {}
      }

      const handleDragOver = index => e => {
        e.preventDefault()
        if (dragState.dragIndex == null) return
        const rect = e.currentTarget.getBoundingClientRect()
        const midY = rect.top + rect.height / 2
        const position = e.clientY < midY ? 'before' : 'after'
        if (dragState.overIndex !== index || dragState.position !== position) {
          setDragState(s => ({ ...s, overIndex: index, position }))
        }
      }

      const performReorder = (from, to, position) => {
        if (from == null || to == null || from === to) return
        const list = [...items]
        const [it] = list.splice(from, 1)
        let insertIndex
        if (position === 'before') {
          insertIndex = to > from ? to - 1 : to
        } else {
          // after
          insertIndex = to > from ? to : to + 1
        }
        if (insertIndex < 0) insertIndex = 0
        if (insertIndex > list.length) insertIndex = list.length
        list.splice(insertIndex, 0, it)
        setItems(list)
      }

      const handleDrop = index => e => {
        e.preventDefault()
        if (dragState.dragIndex == null) return
        performReorder(dragState.dragIndex, index, dragState.position || 'after')
        clearDrag()
      }

      const handleDragEnd = () => {
        clearDrag()
      }

      const save = async () => {
        const newOrder = items.map(i => i.key)
        closeModal?.()
        await dispatch(
          modifyMetaData({
            nameSpace: ns,
            controlModification: { type: 'REORDER_TAB_CONTROLS', target: parentKey, newOrder }
          })
        )
        openMetaUpdateWaiter({
          openModal,
          closeModal,
          nameSpace: ns,
          initialVid,
          message: 'Reordering tabs…',
          highlightKey: parentKey,
          width: 30,
          height: 16
        })
      }
      return (
        <Box sx={{ p: 2, width: 360 }}>
          <Typography variant='h6' sx={{ mb: 2 }}>
            Reorder tabs
          </Typography>
          <Stack spacing={1} sx={{ maxHeight: 300, overflowY: 'auto' }}>
            {items.map((it, idx) => {
              const isDragging = dragState.dragIndex === idx
              const showBefore = dragState.overIndex === idx && dragState.position === 'before' && !isDragging
              const showAfter = dragState.overIndex === idx && dragState.position === 'after' && !isDragging
              return (
                <Box
                  key={it.key}
                  draggable
                  onDragStart={handleDragStart(idx)}
                  onDragOver={handleDragOver(idx)}
                  onDrop={handleDrop(idx)}
                  onDragEnd={handleDragEnd}
                  sx={theme => ({
                    userSelect: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    px: 1,
                    py: 0.75,
                    border: '1px solid',
                    borderColor: showBefore || showAfter ? theme.palette.primary.main : 'divider',
                    borderRadius: 1,
                    backgroundColor: isDragging ? theme.palette.action.hover : theme.palette.background.paper,
                    cursor: 'move',
                    position: 'relative',
                    opacity: isDragging ? 0.4 : 1,
                    '&:hover': { backgroundColor: theme.palette.action.hover }
                  })}
                >
                  <Box
                    sx={{
                      flexGrow: 1,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontSize: 14,
                      fontWeight: 500
                    }}
                  >
                    {it.label}
                  </Box>
                  {/* Visual insertion indicators */}
                  {showBefore ? (
                    <Box
                      sx={theme => ({
                        position: 'absolute',
                        top: -4,
                        left: 4,
                        right: 4,
                        height: 2,
                        background: theme.palette.primary.main,
                        borderRadius: 1
                      })}
                    />
                  ) : null}
                  {showAfter ? (
                    <Box
                      sx={theme => ({
                        position: 'absolute',
                        bottom: -4,
                        left: 4,
                        right: 4,
                        height: 2,
                        background: theme.palette.primary.main,
                        borderRadius: 1
                      })}
                    />
                  ) : null}
                </Box>
              )
            })}
          </Stack>
          <Stack direction='row' spacing={1} justifyContent='flex-end' sx={{ mt: 2 }}>
            <Button variant='outlined' size='small' onClick={() => closeModal?.()}>
              Cancel
            </Button>
            <Button variant='contained' size='small' onClick={save}>
              Save
            </Button>
          </Stack>
        </Box>
      )
    }
    openModal?.({ component: <ReorderTabsDialog />, width: 60, height: 70 })
  }, [dispatch, prop?.key, prop?.controls, formObject?.nameSpace, metaDataVid, openModal, closeModal])

  const badgeMap = useMemo(
    () => (TAB_BADGES_ENABLED ? getAllTabBadges?.(prop?.key) || {} : {}),
    [getAllTabBadges, prop?.key]
  )

  const renderTabLabel = tab => {
    const labelBox = (
      <Box
        component='span'
        sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}
      >
        {tab.label || tab.key}
      </Box>
    )
    // If disabled, render plain label (no badge)
    if (!TAB_BADGES_ENABLED) {
      return (
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            position: 'relative',
            pl: 0,
            pr: devMode ? '52px' : 0,
            maxWidth: '100%'
          }}
        >
          {labelBox}
          {devMode ? (
            <Box
              sx={{
                position: 'absolute',
                right: 0,
                top: '50%',
                transform: 'translateY(-50%)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5
              }}
            >
              <IconButton
                size='small'
                aria-label='Edit tab name'
                onClick={handleOpenRenameTab(tab)}
                sx={{ width: 24, height: 24, color: 'text.secondary' }}
                tabIndex={-1}
              >
                <Icon icon='ix:label' fontSize='18px' />
              </IconButton>
              <IconButton
                size='small'
                aria-label='Delete tab'
                onClick={e => {
                  e.stopPropagation?.()
                  e.preventDefault?.()
                  const ns = formObject?.nameSpace
                  const initialVid = metaDataVid
                  const label = tab?.label || tab?.key
                  openModal?.({
                    component: (
                      <Box sx={{ p: 2 }}>
                        <Typography variant='h6' sx={{ mb: 1 }}>
                          Delete tab
                        </Typography>
                        <Typography sx={{ mb: 2 }}>Are you sure you want to delete “{label}”?</Typography>
                        <Stack direction='row' spacing={1} justifyContent='flex-end'>
                          <Button variant='outlined' size='small' onClick={() => closeModal?.()}>
                            Cancel
                          </Button>
                          <Button
                            variant='contained'
                            color='error'
                            size='small'
                            onClick={async () => {
                              const wasSelected = selectedTab === `tab-${tab.key}`
                              closeModal?.()
                              await dispatch(
                                modifyMetaData({
                                  nameSpace: ns,
                                  controlModification: { type: 'DELETE_CONTROL', subject: tab.key }
                                })
                              )
                              if (wasSelected) {
                                const remaining = (prop?.controls || []).filter(
                                  t => t?.visible !== false && t.key !== tab.key
                                )
                                const next = remaining[0]
                                _setTab(next ? `tab-${next.key}` : null)
                              }
                              openMetaUpdateWaiter({
                                openModal,
                                closeModal,
                                nameSpace: ns,
                                initialVid,
                                message: 'Deleting tab…',
                                highlightKey: prop?.key,
                                width: 30,
                                height: 16
                              })
                            }}
                          >
                            Delete
                          </Button>
                        </Stack>
                      </Box>
                    ),
                    width: 42,
                    height: 28
                  })
                }}
                sx={{ width: 24, height: 24, color: 'text.secondary' }}
                tabIndex={-1}
              >
                <Icon icon='akar-icons:trash-can' fontSize='18px' />
              </IconButton>
            </Box>
          ) : null}
        </Box>
      )
    }
    // Enabled: render with badge
    const badge = badgeMap[tab.key] || { count: 0, severity: undefined }
    const colorMap = { error: 'error', warning: 'warning', success: 'success', info: 'info', default: 'primary' }
    const badgeColor = colorMap[badge.severity] || 'primary'
    return (
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          position: 'relative',
          pl: 0,
          pr: devMode ? '52px' : 0,
          maxWidth: '100%'
        }}
      >
        <Badge
          color={badgeColor}
          badgeContent={badge.count}
          showZero
          max={999}
          sx={{ '& .MuiBadge-badge': { right: -12, top: -8 } }}
        >
          {labelBox}
        </Badge>
        {devMode ? (
          <Box
            sx={{
              position: 'absolute',
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5
            }}
          >
            <IconButton
              size='small'
              aria-label='Edit tab name'
              onClick={handleOpenRenameTab(tab)}
              sx={{ width: 24, height: 24, color: 'text.secondary' }}
              tabIndex={-1}
            >
              <Icon icon='ix:label' fontSize='18px' />
            </IconButton>
            <IconButton
              size='small'
              aria-label='Delete tab'
              onClick={e => {
                e.stopPropagation?.()
                e.preventDefault?.()
                const ns = formObject?.nameSpace
                const initialVid = metaDataVid
                const label = tab?.label || tab?.key
                openModal?.({
                  component: (
                    <Box sx={{ p: 2 }}>
                      <Typography variant='h6' sx={{ mb: 1 }}>
                        Delete tab
                      </Typography>
                      <Typography sx={{ mb: 2 }}>Are you sure you want to delete “{label}”?</Typography>
                      <Stack direction='row' spacing={1} justifyContent='flex-end'>
                        <Button variant='outlined' size='small' onClick={() => closeModal?.()}>
                          Cancel
                        </Button>
                        <Button
                          variant='contained'
                          color='error'
                          size='small'
                          onClick={async () => {
                            const wasSelected = selectedTab === `tab-${tab.key}`
                            closeModal?.()
                            await dispatch(
                              modifyMetaData({
                                nameSpace: ns,
                                controlModification: { type: 'DELETE_CONTROL', subject: tab.key }
                              })
                            )
                            if (wasSelected) {
                              const remaining = (prop?.controls || []).filter(
                                t => t?.visible !== false && t.key !== tab.key
                              )
                              const next = remaining[0]
                              _setTab(next ? `tab-${next.key}` : null)
                            }
                            openMetaUpdateWaiter({
                              openModal,
                              closeModal,
                              nameSpace: ns,
                              initialVid,
                              message: 'Deleting tab…',
                              highlightKey: prop?.key,
                              width: 30,
                              height: 16
                            })
                          }}
                        >
                          Delete
                        </Button>
                      </Stack>
                    </Box>
                  ),
                  width: 42,
                  height: 28
                })
              }}
              sx={{ width: 24, height: 24, color: 'text.secondary' }}
              tabIndex={-1}
            >
              <Icon icon='akar-icons:trash-can' fontSize='18px' />
            </IconButton>
          </Box>
        ) : null}
      </Box>
    )
  }

  //the tab prop contains an array of tabs in controls which themselves contain controls
  // Determine TabList style for sticky/absolute positioning
  const tabListPositionStyle = {}
  if (prop.tabListPosition === 'sticky') {
    tabListPositionStyle.position = 'sticky'
    tabListPositionStyle.top = prop.tabListTop || 0
    tabListPositionStyle.zIndex = 10
    tabListPositionStyle.background = '#fff'
  } else if (prop.tabListPosition === 'absolute') {
    tabListPositionStyle.position = 'absolute'
    tabListPositionStyle.top = prop.tabListTop || 0
    tabListPositionStyle.left = 0
    tabListPositionStyle.right = 0
    tabListPositionStyle.zIndex = 10
    tabListPositionStyle.background = '#fff'
  }

  // Register custom dev actions (Add Tab / Reorder Tabs) when in devMode
  useEffect(() => {
    if (!devMode || typeof registerLayoutDevActions !== 'function') return
    registerLayoutDevActions([
      {
        key: 'add-tab',
        icon: 'akar-icons:plus',
        label: 'Add tab',
        onClick: handleAddTab
      },
      {
        key: 'reorder-tabs',
        icon: 'material-symbols:reorder',
        label: 'Reorder tabs',
        onClick: handleOpenReorderTabs
      }
    ])
    // If devMode toggles off, clear actions
    return () => {
      try {
        registerLayoutDevActions?.([])
      } catch {}
    }
  }, [devMode, registerLayoutDevActions, prop?.controls, handleAddTab, handleOpenReorderTabs])

  const innerContent = (
    <>
      {selectedTab ? (
        <TabContext value={selectedTab} key={`tabContext-${prop.key}`}>
          <Grid container alignItems='center' sx={tabListPositionStyle}>
            <Grid item xs>
              <TabList onChange={tabChange}>
                {prop.controls
                  .filter(tab => tab?.visible !== false)
                  .map((tab, index) => (
                    <Tab
                      key={tab.key}
                      value={`tab-${tab.key}`}
                      label={renderTabLabel(tab)}
                      disableRipple
                      disableFocusRipple
                      disableTouchRipple
                      onDragOver={handleTabDragOver(tab.key)}
                      onDragEnter={handleTabDragOver(tab.key)}
                      onDragLeave={handleTabDragLeave(tab.key)}
                      sx={{ position: 'relative' }}
                    />
                  ))}
              </TabList>
            </Grid>
          </Grid>
          {designMode === true ? (
            <Grid container spacing={10}>
              <Grid item xs={4}>
                {timeRemaining ? <Typography variant='h6'>Design mode:</Typography> : null}
              </Grid>
              <Grid
                item
                xs={8}
                sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end !important', flexGrow: 1 }}
              >
                <Button variant='outlined' size='small' sx={{ ml: 2 }}>
                  Cancel
                </Button>
              </Grid>
            </Grid>
          ) : null}
          {prop.controls.map((tab, index) => (
            <TabPanel
              key={`tbPnl-${tab.key}`}
              value={`tab-${tab.key}`}
              sx={{ padding: '0px', marginTop: '10px' }}
              data-tab-control-key={prop.key}
              data-tab-key={tab.key}
              data-ob-id={formObject?.obId}
              data-win-id={resolvedWinId}
            >
              <TabBadgeProvider value={{ tabControlKey: prop.key, tabKey: tab.key, winId: resolvedWinId }}>
                {Array.isArray(tab.controls) && tab.controls.length > 0 && tab?.autoCard === false ? (
                  <Grid container spacing={5}>
                    {tab.controls.map((propDef, index) => {
                      return <ControlRenderer key={`tab-${propDef.key}|${index}`} {...props} prop={propDef} />
                    })}
                  </Grid>
                ) : null}

                {Array.isArray(tab.controls) && tab.controls.length > 0 && tab?.autoCard !== false ? (
                  <Card style={{ flexGrow: 1, width: '100%', padding: '0px' }}>
                    <CardContent>
                      <Grid container spacing={5}>
                        {tab.controls.map((propDef, index) => {
                          return <ControlRenderer key={`tab-${propDef.key}|${index}`} {...props} prop={propDef} />
                        })}
                      </Grid>
                    </CardContent>
                  </Card>
                ) : null}

                {(!Array.isArray(tab.controls) || tab.controls.length === 0) && (
                  <ControlsEmptyDropZone
                    devMode={devMode}
                    parentKey={tab.key}
                    formObject={formObject}
                    openModal={props.openModal}
                    closeModal={props.closeModal}
                    minHeight={40}
                    bandMin={28}
                    align='top'
                    topOffset={8}
                  />
                )}
              </TabBadgeProvider>
            </TabPanel>
          ))}
        </TabContext>
      ) : null}
    </>
  )

  const withMaximizeChrome = (
    <Box
      sx={{
        position: isMaximized && overlayRect ? 'absolute' : 'relative',
        top: isMaximized && overlayRect ? 0 : 'auto',
        left: isMaximized && overlayRect ? 0 : 'auto',
        width: isMaximized ? (overlayRect ? overlayRect.width : '100%') : '100%',
        height: isMaximized ? (overlayRect ? overlayRect.height : 'auto') : 'auto',
        zIndex: isMaximized ? 1500 : 'auto',
        backgroundColor: '#fff'
      }}
    >
      {showMaximize ? (
        <IconButton
          aria-label={isMaximized ? 'Restore' : 'Maximize'}
          size='small'
          onClick={toggleMaximize}
          sx={{
            position: 'absolute',
            top: 0,
            right: 0,
            zIndex: 2,
            borderRadius: 0,
            p: 0,
            backgroundColor: 'rgba(255,255,255,0.6)',
            '&:hover': { backgroundColor: 'rgba(255,255,255,0.9)' }
          }}
        >
          <Icon icon={isMaximized ? 'mdi:fullscreen-exit' : 'mdi:fullscreen'} fontSize={18} />
        </IconButton>
      ) : null}
      {innerContent}
    </Box>
  )

  // When maximized, render inside the WindowEditor/content host via Portal, similar to CardControl
  if (isMaximized && hostRef.current && overlayRect) {
    return (
      <div
        ref={containerRef}
        style={{
          display: 'flex',
          width: '100%',
          minHeight: isMaximized && placeholderHeight ? `${placeholderHeight}px` : undefined
        }}
      >
        <Portal container={hostRef.current}>
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: overlayRect.width, height: overlayRect.height }}>
            {withMaximizeChrome}
          </Box>
        </Portal>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        width: '100%',
        minHeight: isMaximized && placeholderHeight ? `${placeholderHeight}px` : undefined
      }}
    >
      {withMaximizeChrome}
    </div>
  )
}

export default TabControl
