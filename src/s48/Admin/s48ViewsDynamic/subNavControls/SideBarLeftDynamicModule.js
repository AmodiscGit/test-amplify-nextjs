import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Box from '@mui/material/Box'
import List from '@mui/material/List'
import Drawer from '@mui/material/Drawer'
import Alert from '@mui/material/Alert'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import PerfectScrollbar from 'react-perfect-scrollbar'

import Icon from 'src/@core/components/icon'
import * as moduleFuncs from 'src/s48/Store/slices/modules'
import * as objectFuncs from 'src/s48/Store/slices/objects'
import { useWindowManager, useSecurity, useToasts } from '../../s48Hooks/appHooks'
import { activeModuleConfig } from 'src/s48/Store/slices/modules'
import SideBarNavItem from './SideBarNavItem'
import SideBarDivider from './SideBarDivider'
import WindowModal from 'src/s48/Admin/s48ViewsDynamic/windows/WindowModal'
import useModal from 'src/s48/Admin/s48ViewsDynamic/windows/useModal'
import SubnavItemEditorModal from './SubnavItemEditorModal'
import WindowConfirmDialog from 'src/s48/Admin/s48ViewsDynamic/windows/WindowConfirmDialog'
import QuickRenameModal from './QuickRenameModal'
import QuickIconModal from './QuickIconModal'

const SidebarLeft = React.memo(props => {
  const { hidden, lgAbove, leftSidebarOpen, leftSidebarWidth, handleLeftSidebarToggle, Components } = props
  const modulesStore = useSelector(state => state.modules)
  const moduleConfig = useSelector(activeModuleConfig)
  const { can } = useSecurity()
  const dispatch = useDispatch()
  const { minimizeAllWindows, openWindow, devMode } = useWindowManager()
  const { showToast } = useToasts()

  const [localSubNavs, setLocalSubNavs] = useState([])
  const [collapsed, setCollapsed] = useState({})
  const [showUpdateToast, setShowUpdateToast] = useState(false)
  const prevSubNavSigRef = useRef(null)
  const hideTimerRef = useRef(null)
  const dragIndexRef = useRef(null)
  const droppingRef = useRef(false)
  const [isDragging, setIsDragging] = useState(false)
  const [draggingIndex, setDraggingIndex] = useState(null)
  const dragTidRef = useRef(null)
  // Track if any dev action pill is visible; if so, disable PerfectScrollbar to prevent hover interruptions
  // CSS-only approach: always hide visible scrollbars/rails in this pane to avoid hover conflicts

  // Modal hook for consistent modals
  const {
    isOpen,
    openModal,
    closeModal,
    ModalContent,
    width,
    height,
    zIndex,
    maxWidthPx,
    maxHeightPx,
    closeOnBackdrop,
    showCloseIcon
  } = useModal()

  // when module changes, copy in its subNav without firing a toast (toasts only on explicit edits)
  useEffect(() => {
    if (!moduleConfig?.subNav) return
    setLocalSubNavs(moduleConfig.subNav)
    // Track signature but don't notify here
    try {
      prevSubNavSigRef.current = JSON.stringify(
        (moduleConfig.subNav || []).map(it => ({ tid: it?.tid ?? '', name: it?.name ?? '' }))
      )
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleConfig?.moduleId, moduleConfig?.subNav])

  // Cleanup timer on unmount
  useEffect(() => {
    const timer = hideTimerRef.current
    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [])

  // build "sections" from localSubNavs
  const sections = useMemo(() => {
    const result = []
    let section = { header: null, items: [] }
    localSubNavs.forEach(item => {
      if (item.type === 'divider') {
        // push prior section
        if (section.header || section.items.length) result.push(section)
        section = { header: item, items: [] }
      } else {
        section.items.push(item)
      }
    })
    if (section.header || section.items.length) result.push(section)
    return result
  }, [localSubNavs])

  // reset collapsed state whenever sections change
  useEffect(() => {
    const init = {}
    sections.forEach((sec, i) => {
      if (sec.header) init[i] = false // start expanded
    })
    setCollapsed(init)
  }, [sections])

  const toggleSection = idx => setCollapsed(prev => ({ ...prev, [idx]: !prev[idx] }))

  const oneEditModuleClick = () => {
    openWindow(moduleConfig.moduleId)
  }

  const handleSubNavClick = item => {
    dispatch(
      moduleFuncs.selectSubNav({
        data: item,
        moduleId: modulesStore.selectedModule
      })
    )
  }

  const handleListItemDoubleClick = item => {
    minimizeAllWindows()

    dispatch(
      moduleFuncs.selectSubNav({
        data: item,
        moduleId: modulesStore.selectedModule
      })
    )
  }

  const ScrollWrapper = ({ children }) => (
    <Box
      sx={{
        height: '100%',
        position: 'relative',
        // Always hide PerfectScrollbar rails/thumbs to prevent hover flicker from rail opacity changes
        '& .ps__rail-x, & .ps__rail-y': {
          display: 'none !important',
          pointerEvents: 'none'
        },
        '& .ps__thumb-x, & .ps__thumb-y': {
          display: 'none !important',
          pointerEvents: 'none'
        },
        // Also hide native scrollbars across browsers
        scrollbarWidth: 'none', // Firefox
        msOverflowStyle: 'none', // IE/Edge legacy
        '&::-webkit-scrollbar': { display: 'none' }
      }}
    >
      <PerfectScrollbar options={{ suppressScrollX: true }}>{children}</PerfectScrollbar>
    </Box>
  )

  // No JS toggling needed; rails are hidden by CSS only.

  // ---- Drag & Drop: live reorder in devMode, persist on drop only ----
  const moveItem = useCallback((arr, from, to) => {
    if (from === to || from == null || to == null) return arr
    const next = arr.slice()
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    return next
  }, [])

  const reorderToIndex = useCallback(
    overIndex => {
      const from = dragIndexRef.current
      if (from == null || from === overIndex) return
      setLocalSubNavs(prev => {
        const next = moveItem(prev, from, overIndex)
        dragIndexRef.current = overIndex
        setDraggingIndex(overIndex)
        return next
      })
    },
    [moveItem]
  )

  const onDragStart = (e, index) => {
    if (!devMode) return
    e.stopPropagation()
    setIsDragging(true)
    droppingRef.current = false
    dragIndexRef.current = index
    setDraggingIndex(index)
    try {
      dragTidRef.current = localSubNavs?.[index]?.tid || null
    } catch {
      dragTidRef.current = null
    }
    try {
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', String(index))
      // Set an empty drag image to avoid odd first-drag behavior in some UAs
      const img = new Image()
      img.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
      e.dataTransfer.setDragImage(img, 0, 0)
    } catch {}
  }

  const onDragOver = (e, overIndex) => {
    if (!devMode) return
    e.preventDefault()
    reorderToIndex(overIndex)
  }

  const persistOrder = useCallback(
    async nextOrder => {
      try {
        const obId = moduleConfig?.moduleId
        if (!obId || !Array.isArray(nextOrder)) return
        const json = JSON.stringify(nextOrder)
        // Ensure object is loaded, set property, then save
        await dispatch(objectFuncs.loadObject({ obId }))
        await dispatch(objectFuncs.setProperty({ obId, key: 'modulesubnav', value: json }))
        await dispatch(objectFuncs.saveObject({ obId }))
        // Inform user via top bar toast only after a successful save
        try {
          showToast('Subnav changing...', { color: 'success', severity: 'info' })
        } catch {}
      } catch (e) {
        // non-fatal in dev
      }
    },
    [dispatch, showToast, moduleConfig?.moduleId]
  )

  // --- Add item helpers ---
  const generateTid = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    const existing = new Set((localSubNavs || []).map(n => n?.tid).filter(Boolean))
    let tid = ''
    let attempts = 0
    do {
      attempts += 1
      let s = ''
      for (let i = 0; i < 8; i += 1) s += chars.charAt(Math.floor(Math.random() * chars.length))
      tid = s
    } while (existing.has(tid) && attempts < 50)
    return tid
  }

  // SubnavItemEditorModal moved to its own file

  const openAddDialog = () => {
    const initial = {
      name: '',
      default: false,
      icon: '',
      listType: 'nameSpaceLists',
      primaryKey: '',
      showCount: true,
      contentArea: 'table',
      tid: generateTid(),
      actions: [],
      __mode: 'add'
    }
    openModal({
      component: (
        <SubnavItemEditorModal
          initialItem={initial}
          moduleSubNavs={moduleConfig?.subNav || localSubNavs || []}
          actionDefinitions={moduleConfig?.actionDefinitions || []}
          onCancel={closeModal}
          onSave={async newItem => {
            const nextOrder = [...(moduleConfig?.subNav || localSubNavs || []), newItem]
            await persistOrder(nextOrder)
            try {
              showToast('Subnav item added', { color: 'success', severity: 'success' })
            } catch {}
            closeModal()
          }}
        />
      ),
      width: 60,
      height: 60,
      zIndex: 'top',
      maxWidthPx: 1000,
      maxHeightPx: 500
    })
  }

  const openEditDialog = item => {
    const initial = { ...(item || {}), __mode: 'edit' }
    openModal({
      component: (
        <SubnavItemEditorModal
          initialItem={initial}
          moduleSubNavs={moduleConfig?.subNav || localSubNavs || []}
          actionDefinitions={moduleConfig?.actionDefinitions || []}
          onCancel={closeModal}
          onSave={async newItem => {
            let nextOrder = [...(moduleConfig?.subNav || localSubNavs || [])]
            const idx = nextOrder.findIndex(n => n?.tid === item?.tid)
            if (idx >= 0) nextOrder.splice(idx, 1, newItem)
            else nextOrder.push(newItem)
            await persistOrder(nextOrder)
            try {
              showToast('Subnav item updating...', { color: 'info', severity: 'info' })
            } catch {}
            closeModal()
          }}
        />
      ),
      width: 60,
      height: 60,
      zIndex: 'top',
      maxWidthPx: 1000,
      maxHeightPx: 500
    })
  }

  const openDeleteDialog = item => {
    if (!item) return
    openModal({
      component: (
        <WindowConfirmDialog
          confirmText={`Delete subnav "${item?.name ?? ''}"?`}
          handleConfirm={async ok => {
            if (!ok) return
            try {
              const nextOrder = (moduleConfig?.subNav || localSubNavs || []).filter(n => n?.tid !== item?.tid)
              await persistOrder(nextOrder)
              try {
                showToast('Subnav item deleted', { color: 'error', severity: 'error' })
              } catch {}
            } finally {
              closeModal()
            }
          }}
          closeModal={closeModal}
        />
      ),
      width: 45,
      height: 35,
      zIndex: 'top'
    })
  }

  // Helper to replace a single item by tid and persist
  const persistReplaceItem = async (item, mutate) => {
    const src = moduleConfig?.subNav || localSubNavs || []
    const idx = src.findIndex(n => n?.tid === item?.tid)
    if (idx < 0) return
    const next = [...src]
    const updated = { ...next[idx] }
    mutate(updated)
    next.splice(idx, 1, updated)
    await persistOrder(next)
  }

  const openQuickRename = item => {
    openModal({
      component: (
        <QuickRenameModal
          initialName={item?.name ?? ''}
          onCancel={closeModal}
          onSave={async newName => {
            await persistReplaceItem(item, upd => {
              upd.name = newName
            })
            try {
              showToast('Subnav renamed', { color: 'success', severity: 'success' })
            } catch {}
            closeModal()
          }}
        />
      ),
      width: 30,
      maxHeightPx: 200,
      height: 35,
      zIndex: 'top'
    })
  }

  const openQuickIcon = item => {
    openModal({
      component: (
        <QuickIconModal
          initialIcon={item?.icon ?? ''}
          onCancel={closeModal}
          onSave={async newIcon => {
            await persistReplaceItem(item, upd => {
              upd.icon = newIcon
            })
            try {
              showToast('Subnav icon updated', { color: 'success', severity: 'success' })
            } catch {}
            closeModal()
          }}
        />
      ),
      width: 30,
      maxHeightPx: 200,
      height: 35,
      zIndex: 'top'
    })
  }

  const ensureFlashStyle = useCallback(() => {
    try {
      const existing = document.getElementById('s48-dev-flash-style')

      const css =
        '@keyframes s48-dev-flash-anim {0%{background-color: rgba(0,200,83,0.16);} 100%{background-color: transparent;}} .s48-dev-flash{animation:s48-dev-flash-anim 12s ease-in-out 1;}'
      if (!existing) {
        const style = document.createElement('style')
        style.id = 's48-dev-flash-style'
        style.textContent = css
        document.head.appendChild(style)
      } else if (existing.textContent !== css) {
        existing.textContent = css
      }
    } catch {}
  }, [])

  const flashGreenByTid = useCallback(
    tid => {
      if (!tid) return
      try {
        ensureFlashStyle()
        const el = document.querySelector(`[data-subnav-id="${tid}"]`)
        if (el) {
          el.classList.add('s48-dev-flash')
          setTimeout(() => el.classList.remove('s48-dev-flash'), 12000)
        }
      } catch {}
    },
    [ensureFlashStyle]
  )

  const onDrop = async (e, dropIndex) => {
    if (!devMode) return
    e.preventDefault()
    e.stopPropagation()
    droppingRef.current = true
    // current localSubNavs already reflect live reorder
    const next = localSubNavs
    await persistOrder(next)
    flashGreenByTid(dragTidRef.current)
    setIsDragging(false)
    dragIndexRef.current = null
    setDraggingIndex(null)
    dragTidRef.current = null
  }

  const onDragEnd = e => {
    if (!devMode) return
    // If drag ended without a recognized drop target, revert to persisted order
    if (!droppingRef.current) {
      setLocalSubNavs(moduleConfig?.subNav || [])
    }
    setIsDragging(false)
    dragIndexRef.current = null
    setDraggingIndex(null)
    droppingRef.current = false
  }

  // --- Custom mouse-driven drag (avoids HTML5 DnD first-drag quirks) ---
  const startCustomDrag = index => {
    if (!devMode) return
    droppingRef.current = false
    dragIndexRef.current = index
    setDraggingIndex(index)
    setIsDragging(true)
    try {
      dragTidRef.current = localSubNavs?.[index]?.tid || null
    } catch {
      dragTidRef.current = null
    }
  }

  useEffect(() => {
    if (!devMode || !isDragging) return

    const onMove = e => {
      try {
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-subnav-index]')
        if (!el) return
        const idx = Number(el.getAttribute('data-subnav-index'))
        if (Number.isFinite(idx)) reorderToIndex(idx)
      } catch {}
    }

    const onUp = async e => {
      try {
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-subnav-index]')
        if (el) {
          const idx = Number(el.getAttribute('data-subnav-index'))
          if (Number.isFinite(idx)) reorderToIndex(idx)
        }
      } catch {}
      // persist
      const next = localSubNavs
      await persistOrder(next)
      flashGreenByTid(dragTidRef.current)
      setIsDragging(false)
      dragIndexRef.current = null
      setDraggingIndex(null)
      dragTidRef.current = null
      droppingRef.current = false
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp, { once: true })
    // prevent text selection while dragging
    document.body.style.userSelect = 'none'
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      document.body.style.userSelect = ''
    }
  }, [devMode, isDragging, localSubNavs, flashGreenByTid, persistOrder, reorderToIndex])

  return (
    <Drawer
      open={leftSidebarOpen}
      onClose={handleLeftSidebarToggle}
      variant={lgAbove ? 'permanent' : 'temporary'}
      ModalProps={{ disablePortal: true, keepMounted: true }}
      sx={{
        zIndex: 9,
        display: 'block',
        position: lgAbove ? 'static' : 'absolute',
        '& .MuiDrawer-paper': {
          boxShadow: 'none',
          width: leftSidebarWidth,
          zIndex: lgAbove ? 2 : 'drawer',
          position: lgAbove ? 'static' : 'absolute',
          overflow: 'visible'
        },
        '& .MuiBackdrop-root': { position: 'absolute' }
      }}
    >
      <Box sx={{ position: 'relative', height: '100%' }}>
        <ScrollWrapper>
          <List
            dense
            // HTML5 DnD handlers retained for fallback but custom mouse drag is primary
          >
            {sections.length === 0 && <Alert severity='info'>Loading subnav</Alert>}

            {sections.map((sec, idx) => {
              // items before first divider
              if (!sec.header) {
                return sec.items.map((item, i) => {
                  const flatIndex = localSubNavs.indexOf(item)
                  return (
                    <SideBarNavItem
                      key={`early-${i}`}
                      item={item}
                      index={i}
                      handleListItemClick={handleSubNavClick}
                      handleListItemDoubleClick={handleListItemDoubleClick}
                      // Custom drag
                      onHandleMouseDown={() => startCustomDrag(flatIndex)}
                      isDragging={isDragging}
                      draggingIndex={draggingIndex}
                      flatIndex={flatIndex}
                      showDragHandle={devMode}
                      onEdit={openEditDialog}
                      onDelete={openDeleteDialog}
                      onRenameQuick={openQuickRename}
                      onIconQuick={openQuickIcon}
                    />
                  )
                })
              }

              // a real divider + collapsible items
              const isClosed = collapsed[idx]
              return (
                <React.Fragment key={`section-${idx}`}>
                  <Box
                    onClick={() => toggleSection(idx)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer'
                    }}
                  >
                    <SideBarDivider
                      item={sec.header}
                      index={idx}
                      onHandleMouseDown={() => startCustomDrag(localSubNavs.indexOf(sec.header))}
                      isDragging={isDragging}
                      draggingIndex={draggingIndex}
                      flatIndex={localSubNavs.indexOf(sec.header)}
                      showDragHandle={devMode}
                    />
                    <Icon
                      icon={isClosed ? 'mdi:chevron-right' : 'mdi:chevron-down'}
                      fontSize={20}
                      sx={{
                        mr: 1,
                        backgroundColor: 'rgba(0, 0, 0, 0.04)',
                        transition: 'background-color 0.2s',
                        '&:hover': {
                          backgroundColor: 'rgba(0, 0, 0, 0.10)'
                        }
                      }}
                    />
                  </Box>

                  {!isClosed &&
                    sec.items.map((item, i) => {
                      const flatIndex = localSubNavs.indexOf(item)
                      return (
                        <SideBarNavItem
                          key={`sec-${idx}-item-${i}`}
                          item={item}
                          index={i}
                          handleListItemClick={handleSubNavClick}
                          onHandleMouseDown={() => startCustomDrag(flatIndex)}
                          isDragging={isDragging}
                          draggingIndex={draggingIndex}
                          flatIndex={flatIndex}
                          showDragHandle={devMode}
                          onEdit={openEditDialog}
                          onDelete={openDeleteDialog}
                          onRenameQuick={openQuickRename}
                          onIconQuick={openQuickIcon}
                        />
                      )
                    })}
                </React.Fragment>
              )
            })}
          </List>
          {devMode || can('manage', 'All') ? (
            <Button
              fullWidth
              size='small'
              color='success'
              startIcon={<Icon icon='mdi:plus' />}
              onClick={openAddDialog}
              sx={{ marginTop: '-10px', justifyContent: 'flex-start', textAlign: 'left' }}
            >
              Add item
            </Button>
          ) : null}
          {devMode || can('manage', 'All') ? (
            <Button
              fullWidth
              size='small'
              color='info'
              startIcon={<Icon icon='mdi:pencil' />}
              onClick={oneEditModuleClick}
              sx={{ justifyContent: 'flex-start', textAlign: 'left' }}
            >
              Edit module
            </Button>
          ) : null}
          {Components.CustomSideBar && <Components.CustomSideBar {...props} />}
          <Typography
            variant='body2'
            sx={{ mx: 4, mt: 5.5, mb: 0, color: 'text.disabled', textTransform: 'uppercase' }}
          >
            History
          </Typography>
        </ScrollWrapper>
      </Box>

      {/* Shared modal host */}
      <WindowModal
        isOpen={isOpen}
        onClose={closeModal}
        width={width}
        height={height}
        zIndex={zIndex ?? 'top'}
        maxWidthPx={maxWidthPx}
        maxHeightPx={maxHeightPx}
        closeOnBackdrop={closeOnBackdrop}
        showCloseIcon={showCloseIcon}
      >
        {ModalContent}
      </WindowModal>
    </Drawer>
  )
})

export default SidebarLeft
