import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react'
import { useSelector, shallowEqual } from 'react-redux'
// ** MUI Imports
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Box from '@mui/material/Box'
import Portal from '@mui/material/Portal'
// Shared Icon component
import Icon from 'src/@core/components/icon'
// ** Icon Imports
import ControlRenderer from '../ControlRenderer'
import PropertyGenericEditorModal from '../../windows/devComponents/PropertyGenericEditorModal'
import ControlsEmptyDropZone from './components/ControlsEmptyDropZone'
import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'

const CardControl = React.memo(props => {
  //console.log('CardControl props', props)
  const { prop, formObject } = props

  // Edit button moved to withLayoutDropZones dev hover UI

  // Local state for maximize/restore and placeholder sizing to avoid layout shift
  // Initialize maximize state with one-time application of workflow override prop.maximised
  const winId = formObject?.obId // window id equals object id in existing window manager pattern
  const { layoutMaxState, initLayoutMaxState, reInitLayoutMaxState, toggleLayoutMaxState } = useWindowManager(winId)
  useEffect(() => {
    if (!prop?.key) return
    // If nodeId changes we want to reapply override fresh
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
  const isMaximized = layoutMaxState?.[winId]?.[prop?.key]?.isMaximized === true
  const containerRef = useRef(null)
  const [placeholderHeight, setPlaceholderHeight] = useState(null)
  const [overlayRect, setOverlayRect] = useState(null)
  const hostRef = useRef(null)
  const showMaximize = prop?.showMaximize !== false

  // Try to locate the visible content/form container to anchor the overlay.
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
      // Choose the outermost ancestor smaller than the viewport or offset from 0,0.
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
    // Clamp within viewport just in case
    const top = Math.max(rect.top, 0)
    const left = Math.max(rect.left, 0)
    const width = Math.min(Math.max(rect.width, 0), vw - left)
    const height = Math.min(Math.max(rect.height, 0), vh - top)
    setOverlayRect({ top, left, width, height })
  }, [])

  const toggleMaximize = e => {
    e?.stopPropagation?.()
    if (!isMaximized) {
      // Measure current container height to preserve layout space while fixed
      const rect = containerRef.current?.getBoundingClientRect?.()
      if (rect?.height) setPlaceholderHeight(rect.height)
      // Initialize overlay rect anchored to nearest scrollable container
      computeOverlayRect()
    }
    toggleLayoutMaxState(prop?.key)
  }

  // If configuration hides the button while maximized, auto-restore
  useEffect(() => {
    // Auto-restore if button hidden while maximized (one-time)
    if (!showMaximize && isMaximized) {
      toggleLayoutMaxState(prop?.key)
    }
    // toggleLayoutMaxState stable via useWindowManager hook
  }, [showMaximize, isMaximized, toggleLayoutMaxState, prop?.key])

  useEffect(() => {
    if (!isMaximized) return
    // If we started maximized via override and haven't measured yet, do initial measurement
    if (placeholderHeight == null) {
      const rect = containerRef.current?.getBoundingClientRect?.()
      if (rect?.height) setPlaceholderHeight(rect.height)
    }
    // Keep overlay aligned to form area on resize/scroll
    const handle = () => computeOverlayRect()
    window.addEventListener('resize', handle)
    window.addEventListener('scroll', handle, true)
    const scrollHost = hostRef.current || findContentHost(containerRef.current)
    if (scrollHost) scrollHost.addEventListener('scroll', handle, { passive: true })
    // Initial align in case of async layout
    computeOverlayRect()
    const raf = requestAnimationFrame(computeOverlayRect)
    return () => {
      window.removeEventListener('resize', handle)
      window.removeEventListener('scroll', handle, true)
      if (scrollHost) scrollHost.removeEventListener('scroll', handle)
      cancelAnimationFrame(raf)
    }
  }, [isMaximized, computeOverlayRect, placeholderHeight])

  const cardContent = useMemo(() => {
    const isEmpty = !(formObject && Array.isArray(prop.controls) && prop.controls.length > 0)

    const innerCard = (
      <Card
        sx={{
          flexGrow: 1,
          width: isMaximized ? (overlayRect ? overlayRect.width : '100%') : '100%',
          height: isMaximized ? (overlayRect ? overlayRect.height : 'auto') : prop?.style?.height,
          padding: prop?.style?.padding ?? '0px',
          marginTop: '0px',
          marginBottom: isMaximized ? 0 : prop?.style?.marginBottom ?? '10px',
          backgroundColor: prop?.style?.backgroundColor ?? null,
          boxShadow: prop?.style?.boxShadow ?? 'none', // boxShadow controls the shadow around the card
          // Example: '0px 4px 20px rgba(0,0,0,0.12)' for a subtle shadow
          // You can use any valid CSS box-shadow value
          // e.g. 'none', '0px 1px 3px rgba(0,0,0,0.2)', etc.
          opacity: prop?.style?.opacity ?? 1,
          position: isMaximized && overlayRect ? 'absolute' : 'relative',
          top: isMaximized && overlayRect ? 0 : 'auto',
          left: isMaximized && overlayRect ? 0 : 'auto',
          right: 'auto',
          bottom: 'auto',
          zIndex: isMaximized ? 1500 : 'auto'
        }}
      >
        {/* Corner action button anchored to the card, not affected by CardContent padding */}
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

        <CardContent
          sx={{
            position: 'relative',
            p: isEmpty ? 1 : 2,
            height: isMaximized ? '100%' : 'auto',
            overflow: isMaximized ? 'auto' : 'visible'
          }}
        >
          {/* Dev edit button removed; handled by withLayoutDropZones */}
          {formObject && Array.isArray(prop.controls) && prop.controls.length > 0 ? (
            <Grid spacing={prop?.spacing ?? 5} container style={{ marginTop: '-10px' }}>
              {/* we need this negative margin to overcome the grid spacing */}
              {prop.controls.map((propDef, index) =>
                propDef.key !== 'CARD' ? (
                  <ControlRenderer key={`grd-${propDef.key}|${index}`} {...props} prop={propDef} />
                ) : null
              )}
            </Grid>
          ) : (
            <ControlsEmptyDropZone
              devMode={props?.devMode}
              parentKey={prop.key}
              formObject={formObject}
              openModal={props.openModal}
              closeModal={props.closeModal}
              minHeight={40}
              bandMin={28}
            />
          )}
        </CardContent>
      </Card>
    )

    // When maximized, render inside the WindowEditor host so absolute positioning is relative to it
    if (isMaximized && hostRef.current && overlayRect) {
      return (
        <Portal container={hostRef.current}>
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: overlayRect.width, height: overlayRect.height }}>
            {innerCard}
          </Box>
        </Portal>
      )
    }

    return innerCard
    // We intentionally ignore overlayRect, toggleMaximize, showMaximize as they don't affect structural content list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prop, formObject, props?.devMode, isMaximized])

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        width: '100%',
        minHeight: isMaximized && placeholderHeight ? `${placeholderHeight}px` : undefined
      }}
    >
      {cardContent}
    </div>
  )
})

export default CardControl
