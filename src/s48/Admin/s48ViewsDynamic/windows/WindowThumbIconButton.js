import React, { useState, useRef, useEffect, memo } from 'react'
import { useSelector } from 'react-redux'
import { createPortal } from 'react-dom'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'
import WindowThumbnail from './WindowThumbNail'
import WindowInfoBar from './WindowInfoBar'
import WindowContent from './WindowContent'
import { useWindowManager, useThumbs } from 'src/s48/Admin/s48Hooks/appHooks'

const WindowThumbIconButton = props => {
  const { obj } = props
  const { openWindow, devMode } = useWindowManager()
  const { setChain: setStoreChain, scheduleHoverOpen, cancelHoverOpen, clearChain } = useThumbs()

  // Defensive: normalize object id once and use everywhere
  const objectId = obj?.obId
  const objectIdStr = objectId != null ? String(objectId) : null

  const [isHovering, setIsHovering] = useState(false)
  const [isHoveringThumb, setIsHoveringThumb] = useState(false)
  const [isThumbFocused, setIsThumbFocused] = useState(false)
  const hoverTimerRef = useRef(null)
  const closeTimerRef = useRef(null)
  const buttonRef = useRef(null)
  const closedByRef = useRef(null)
  const activityDebounceRef = useRef(null)
  const lastActivityChainRef = useRef([])
  // Track last activity chain locally for debounce comparisons

  // Derive open state from Redux store (boolean only) to avoid rerenders on unrelated chain changes
  const isOpen = useSelector(
    state => Array.isArray(state?.thumbs?.activeChain) && state.thumbs.activeChain.includes(objectIdStr)
  )

  // Dev logging helper (visible everywhere in this component)
  // const dlog = (...args) => {
  //   try {
  //     if (typeof devMode !== 'undefined' && devMode) console.debug('[Thumb]', objectIdStr, ...args)
  //   } catch (_) {}
  // }

  // Lifecycle logs to trace unexpected unmounts/opens/closes
  useEffect(() => {
    // try {
    //   console.debug('[Thumb]', objectIdStr, 'mounted')
    // } catch (_) {}
    return () => {
      try {
        const globalChain = (typeof window !== 'undefined' && window.__s48ActiveThumbChain) || []
        // console.debug('[Thumb]', objectIdStr, 'unmounted', {
        //   wasOpen: isOpen,
        //   globalChain
        // })
      } catch (_) {}
    }
  }, [])

  // Log and dispatch on open/close transitions from Redux state
  const prevOpenRef = useRef(isOpen)
  useEffect(() => {
    if (prevOpenRef.current === isOpen) return
    const chain = getPortalChain()
    try {
      if (isOpen) {
        //console.debug('[Thumb]', objectIdStr, 'open: isOpen -> true', { chain })
        const level = chain.length
        const detail = { obId: objectId, chain, level }
        window.dispatchEvent(new CustomEvent('s48-thumb-opened', { detail }))
        window.dispatchEvent(new CustomEvent('s48-thumb-opened-level', { detail }))
        if (typeof window !== 'undefined') {
          window.__s48ActiveThumbChain = chain
          window.__s48ActiveThumbLevel = level
        }
        setStoreChain(chain)
      } else {
        // console.debug('[Thumb]', objectIdStr, 'close: isOpen -> false', {
        //   chain,
        //   reason: closedByRef.current || 'unknown'
        // })
      }
    } catch (_) {}
    closedByRef.current = null
    prevOpenRef.current = isOpen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  // With Redux as source of truth, remounts reflect store state

  // Detect unexpected DOM removal of portal while state still true
  useEffect(() => {
    if (!isOpen || objectId == null) return
    const portalSelector = `.preview-thumbnail-${objectId}`
    const portalEl = document.querySelector(portalSelector)
    if (!portalEl) return
    const observer = new MutationObserver(() => {
      const stillThere = document.body.contains(portalEl)
      if (!stillThere && isOpen) {
        try {
          console.debug('[Thumb]', objectIdStr, 'portal DOM removed while state true')
        } catch (_) {}
      }
    })
    try {
      observer.observe(document.body, { childList: true, subtree: true })
    } catch (_) {}
    return () => {
      try {
        observer.disconnect()
      } catch (_) {}
    }
  }, [isOpen, objectId])
  // Read a data-thumb-chain attribute safely (JSON or comma-separated)
  const parseChainAttr = attr => {
    if (!attr) return []
    try {
      const parsed = JSON.parse(attr)
      return Array.isArray(parsed) ? parsed.map(String) : []
    } catch (e) {
      // Fallback: comma separated
      return String(attr)
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    }
  }

  // Find the nearest preview portal ancestor and derive its full chain
  const getAncestorChainFromButton = () => {
    const btn = buttonRef.current
    if (!btn) return []
    let el = btn.parentElement
    while (el) {
      if (el.classList && el.classList.contains('preview-thumbnail-portal')) {
        const chainAttr = el.getAttribute('data-thumb-chain')
        if (chainAttr) {
          return parseChainAttr(chainAttr)
        }
        const id = el.getAttribute('data-thumb-obid')
        return id ? [String(id)] : []
      }
      el = el.parentElement
    }
    // No ancestor portal found: root-level button
    return []
  }

  // Utility: find closest portal element for a node
  const getClosestPortal = el => {
    if (!el) return null
    if (typeof el.closest === 'function') {
      return el.closest('.preview-thumbnail-portal')
    }
    let n = el.parentElement
    while (n) {
      if (n.classList && n.classList.contains('preview-thumbnail-portal')) return n
      n = n.parentElement
    }
    return null
  }

  // Utility: get chain array from a portal element
  const getChainFromPortal = portalEl => {
    if (!portalEl) return []
    const chainAttr = portalEl.getAttribute('data-thumb-chain')
    if (chainAttr) return parseChainAttr(chainAttr)
    const id = portalEl.getAttribute('data-thumb-obid')
    return id ? [String(id)] : []
  }

  // Outside-click handling is implemented globally in the thumbs hook

  // Helper to compare chains
  const chainsEqual = (a, b) => {
    if (!Array.isArray(a) || !Array.isArray(b)) return false
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) if (String(a[i]) !== String(b[i])) return false
    return true
  }

  // Dispatch a global activity event to keep ancestor portals alive
  const dispatchThumbActivity = chain => {
    try {
      const detail = { chain: (chain || []).map(String) }
      window.dispatchEvent(new CustomEvent('s48-thumb-activity', { detail }))
      if (typeof window !== 'undefined') {
        window.__s48ActiveThumbChain = detail.chain
        window.__s48ActiveThumbLevel = detail.chain.length
        window.__s48LastThumbActivityTs = Date.now()
      }
      // Mirror to Redux store
      setStoreChain(detail.chain)
    } catch (e) {
      // noop
    }
  }

  // Debounce activity to avoid excessive churn during rapid hover transitions
  const debouncedDispatchThumbActivity = (chain, delay = 40) => {
    try {
      if (activityDebounceRef.current) clearTimeout(activityDebounceRef.current)
      lastActivityChainRef.current = (chain || []).map(String)
      activityDebounceRef.current = setTimeout(() => {
        activityDebounceRef.current = null
        dispatchThumbActivity(lastActivityChainRef.current)
      }, Math.max(0, Number(delay) || 0))
    } catch (_) {}
  }

  // Listen for activity within our descendant chain to cancel closures
  useEffect(() => {
    if (objectId == null) return
    const handler = e => {
      const chain = (e?.detail?.chain || []).map(String)
      if (chain.includes(String(objectId))) {
        // We are in the active chain: keep open and cancel any pending close
        setIsThumbFocused(true)
        if (closeTimerRef.current) {
          clearTimeout(closeTimerRef.current)
          closeTimerRef.current = null
        }
      }
    }
    window.addEventListener('s48-thumb-activity', handler)
    return () => window.removeEventListener('s48-thumb-activity', handler)
  }, [objectId])

  // Handle mouse enter/leave with delay
  const handleMouseEnter = () => {
    setIsHovering(true)
    // Cancel any pending close while we re-enter
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    // Schedule globally so rapid alternation across list items stays smooth
    const parentChain = getAncestorChainFromButton()
    const chain = [...parentChain, String(objectId)].filter(Boolean)
    scheduleHoverOpen(chain, 550)
  }

  const handleMouseLeave = () => {
    setIsHovering(false)

    // Clear pending open
    cancelHoverOpen()
    // Disabled: no auto-close on button mouse leave
  }

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current)
      }
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current)
      }
      if (activityDebounceRef.current) {
        clearTimeout(activityDebounceRef.current)
      }
    }
  }, [])

  // When a thumbnail opens, notify others with its ancestor chain so parents stay open
  useEffect(() => {
    // If we don't have an objectId, nothing to track
    if (objectId == null) return

    const onOtherThumbOpened = e => {
      const openedId = e?.detail?.obId
      const chain = e?.detail?.chain || []
      // If this thumb is the one opened, or this thumb is an ancestor of the opened one, do nothing
      if (openedId === objectId || chain.includes(String(objectId)) || chain.includes(objectId)) {
        return
      }
      // Otherwise, close to avoid parallel, unrelated thumbs
      // Disabled: do not close unrelated/sibling thumbs automatically
      return
    }

    window.addEventListener('s48-thumb-opened', onOtherThumbOpened)
    return () => window.removeEventListener('s48-thumb-opened', onOtherThumbOpened)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objectId])

  // Event announcement handled in isOpen transition effect

  // Disabled: do not auto-close same-level siblings
  useEffect(() => {
    if (objectId == null) return
    const onSameLevelOpened = e => {
      // no-op
    }
    window.addEventListener('s48-thumb-opened-level', onSameLevelOpened)
    return () => window.removeEventListener('s48-thumb-opened-level', onSameLevelOpened)
  }, [objectId])

  // Disabled: prune-below for now
  useEffect(() => {
    const onPruneBelow = e => {
      // no-op
    }
    window.addEventListener('s48-thumb-prune-below', onPruneBelow)
    return () => window.removeEventListener('s48-thumb-prune-below', onPruneBelow)
  }, [objectId])

  // No per-instance outside-click handling; global hook handles it

  const getLeft = rect => {
    return `calc(${rect.right + 100}px)`
  }

  const getRight = rect => {
    return `calc(${rect.top + 0}px)`
  }

  // Smart positioning that keeps thumbnail within viewport
  const getSmartPosition = (buttonRect, thumbnailWidth = 900, thumbnailHeight = 500) => {
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight
    }

    let left = buttonRect.right + 100
    // Raise the thumbnail by 50px for better visual separation from the taskbar
    const TOP_OFFSET = 50
    const BOTTOM_GAP = 50 // Keep a small gap from the bottom edge to avoid overlapping taskbar
    let top = buttonRect.top - TOP_OFFSET

    // Check if thumbnail would go beyond right edge of viewport
    if (left + thumbnailWidth > viewport.width) {
      // Position to the left of the button instead
      left = buttonRect.left - thumbnailWidth - 20

      // If still off screen to the left, clamp to edge
      if (left < 10) {
        left = 10
      }
    }

    // Check if thumbnail would go beyond bottom edge of viewport (reserve BOTTOM_GAP)
    const bottomLimit = viewport.height - BOTTOM_GAP
    if (top + thumbnailHeight > bottomLimit) {
      // Position above the bottom gap
      top = bottomLimit - thumbnailHeight

      // If still off screen at the top, clamp to top edge
      if (top < 10) {
        top = 10
      }
    }

    // Ensure we don't go off the top of the viewport
    if (top < 10) {
      top = 10
    }

    // Ensure we don't go off the left of the viewport
    if (left < 10) {
      left = 10
    }

    return {
      left: `${left}px`,
      top: `${top}px`
    }
  }

  // Position the thumbnail when it becomes visible
  useEffect(() => {
    if (isOpen && objectId != null && buttonRef.current) {
      const timer = setTimeout(() => {
        const thumbnailEl = document.querySelector(`.preview-thumbnail-${objectId}`)
        if (thumbnailEl && buttonRef.current) {
          const buttonRect = buttonRef.current.getBoundingClientRect()
          const thumbnailWidth = getWidth()
          const thumbnailHeight = 500

          const smartPosition = getSmartPosition(buttonRect, thumbnailWidth, thumbnailHeight)

          thumbnailEl.style.left = smartPosition.left
          thumbnailEl.style.top = smartPosition.top

          // Optional: Add a subtle animation class for smooth positioning
          thumbnailEl.style.transition = 'left 0.1s ease-out, top 0.1s ease-out'
        }
      }, 5)

      return () => clearTimeout(timer)
    }
  }, [isOpen, objectId])

  // Calculate position immediately for portal rendering
  const getThumbnailStyle = () => {
    if (!isOpen || !buttonRef.current) {
      return {}
    }

    const buttonRect = buttonRef.current.getBoundingClientRect()
    const thumbnailWidth = getWidth()
    const thumbnailHeight = 500
    const smartPosition = getSmartPosition(buttonRect, thumbnailWidth, thumbnailHeight)

    return {
      position: 'fixed',
      left: smartPosition.left,
      top: smartPosition.top,
      zIndex: 9999999999999,
      padding: '4px',
      boxShadow: '20px 30px 40px rgba(0,0,0,0.5)',
      backgroundColor: 'rgba(255,255,255,0.8)',
      borderRadius: '0px'
    }
  }

  const handleRowEditClick = item => {
    // Chain-only: if this portal is an ancestor, trim the chain to this id; if it's already the leaf, no-op
    const gc = (typeof window !== 'undefined' && window.__s48ActiveThumbChain) || []
    if (objectIdStr && Array.isArray(gc) && gc.length) {
      const idx = gc.indexOf(objectIdStr)
      if (idx !== -1) {
        const isLeaf = idx === gc.length - 1
        if (!isLeaf) setStoreChain(gc.slice(0, idx + 1))
      }
    }

    // Clear any pending timer
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }

    // Opening a window clears ALL thumb state
    if (item && item.obId != null) {
      clearChain()
      openWindow(item.obId)
    }
  }

  const getWidth = () => {
    return 900
  }

  // Build this portal's chain (parent chain + this id)
  const getPortalChain = () => {
    return [...getAncestorChainFromButton(), objectIdStr].filter(Boolean).map(String)
  }

  return (
    <>
      <IconButton
        size='small'
        ref={buttonRef}
        onClick={() => handleRowEditClick(obj)}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        data-thumb-button='true'
        color={isOpen ? 'primary' : undefined}
        sx={
          isOpen
            ? {
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                '&:hover': { bgcolor: 'primary.dark' }
              }
            : undefined
        }
      >
        <Icon icon={isOpen ? 'ic:round-visibility' : 'ic:round-preview'} />
      </IconButton>

      {isOpen &&
        objectId != null &&
        createPortal(
          <div
            className={`preview-thumbnail-portal preview-thumbnail-${objectId}`}
            data-thumb-obid={objectIdStr}
            data-thumb-name={obj?.objName || obj?.displayName || obj?.name || String(objectIdStr)}
            data-thumb-chain={JSON.stringify(getPortalChain())}
            onMouseEnter={() => {
              try {
                window.dispatchEvent(new Event('s48-thumb-portal-enter'))
              } catch (_) {}
            }}
            onMouseLeave={() => {
              try {
                window.dispatchEvent(new Event('s48-thumb-portal-leave'))
              } catch (_) {}
            }}
            onPointerDown={() => {
              try {
                window.dispatchEvent(new Event('s48-thumb-portal-enter'))
              } catch (_) {}
            }}
            style={{
              ...getThumbnailStyle(),
              ...(devMode
                ? (() => {
                    const gc = (typeof window !== 'undefined' && window.__s48ActiveThumbChain) || []
                    const isLeaf = Array.isArray(gc) && gc[gc.length - 1] === objectIdStr
                    return {
                      outline: isLeaf ? '2px solid #2e7d32' : '2px dashed #d32f2f',
                      outlineOffset: 0,
                      position: 'fixed'
                    }
                  })()
                : null)
            }}
          >
            <div
              className='preview-thumbnail-content'
              tabIndex={-1}
              style={{ pointerEvents: 'auto' }}
              onMouseEnter={() => {
                setIsHoveringThumb(true)
                // Activity inside this portal
                const portalEl = document.querySelector(`.preview-thumbnail-${objectId}`)
                const chain = getChainFromPortal(portalEl)
                if (!chainsEqual(lastActivityChainRef.current, chain)) debouncedDispatchThumbActivity(chain)
                setIsThumbFocused(true)
              }}
              onFocusCapture={() => {
                // Any focus within (including children portals using React portals/menus)
                setIsThumbFocused(true)
                const portalEl = document.querySelector(`.preview-thumbnail-${objectId}`)
                const chain = getChainFromPortal(portalEl)
                if (!chainsEqual(lastActivityChainRef.current, chain)) debouncedDispatchThumbActivity(chain)
              }}
              onKeyDownCapture={() => {
                // Keyboard interaction should keep it alive as well
                setIsThumbFocused(true)
                const portalEl = document.querySelector(`.preview-thumbnail-${objectId}`)
                const chain = getChainFromPortal(portalEl)
                if (!chainsEqual(lastActivityChainRef.current, chain)) debouncedDispatchThumbActivity(chain)
              }}
              onMouseLeave={e => {
                // If moving directly to another portal, keep open if it's a descendant
                const next = e?.relatedTarget
                const movingToAnotherPortal =
                  next && typeof next.closest === 'function' && next.closest('.preview-thumbnail-portal')
                if (movingToAnotherPortal) {
                  const destPortal = movingToAnotherPortal
                  const destChain = getChainFromPortal(destPortal)
                  const isMovingIntoDescendant = Array.isArray(destChain) && destChain.includes(objectIdStr)
                  if (isMovingIntoDescendant) return
                }
                setIsHoveringThumb(false)
                // Do not auto-close on portal mouse leave
              }}
              onClickCapture={e => {
                // Early keep-alive on clicks to cover focus/mount gaps
                const portalEl = document.querySelector(`.preview-thumbnail-${objectId}`)
                const chain = getChainFromPortal(portalEl)

                // If this portal is an ancestor of the active chain, trim its descendants
                {
                  // If the global active chain (if present) is deeper than this portal's chain, trim to here
                  const gc = (typeof window !== 'undefined' && window.__s48ActiveThumbChain) || []
                  if (Array.isArray(gc) && gc.length > chain.length && chainsEqual(gc.slice(0, chain.length), chain)) {
                    try {
                      console.debug('[Thumb]', objectIdStr, 'prune: ancestor clicked in-portal, closing descendants', {
                        chain: gc
                      })
                    } catch (_) {}
                    setStoreChain(chain)
                  }
                }

                dispatchThumbActivity(chain)
                setIsThumbFocused(true)
              }}
              onMouseDown={() => {
                // Interacting inside this portal should keep it open
                setIsThumbFocused(true)
                if (closeTimerRef.current) {
                  clearTimeout(closeTimerRef.current)
                  closeTimerRef.current = null
                }
                const portalEl = document.querySelector(`.preview-thumbnail-${objectId}`)
                const chain = getChainFromPortal(portalEl)
                if (!chainsEqual(lastActivityChainRef.current, chain)) debouncedDispatchThumbActivity(chain)
              }}
              onFocus={() => {
                setIsThumbFocused(true)
                if (closeTimerRef.current) {
                  clearTimeout(closeTimerRef.current)
                  closeTimerRef.current = null
                }
                const portalEl = document.querySelector(`.preview-thumbnail-${objectId}`)
                const chain = getChainFromPortal(portalEl)
                if (!chainsEqual(lastActivityChainRef.current, chain)) debouncedDispatchThumbActivity(chain)
              }}
              onBlur={() => {
                // Defer mark-unfocused slightly to allow focus transitions inside
                setTimeout(() => {
                  // Check if the portal still contains the active element
                  const portalEl = document.querySelector(`.preview-thumbnail-${objectId}`)
                  const active = document.activeElement
                  const stillInside = portalEl && active && portalEl.contains(active)
                  // If not inside, check if focus moved into a descendant portal in our chain
                  let movedIntoDescendant = false
                  let movedWithinSamePortal = false
                  if (!stillInside && active) {
                    const destPortal = getClosestPortal(active)
                    if (destPortal) {
                      const destChain = getChainFromPortal(destPortal)
                      const lastId = destChain[destChain.length - 1]
                      movedWithinSamePortal = lastId === objectIdStr
                      movedIntoDescendant = !movedWithinSamePortal && destChain.includes(objectIdStr)
                    }
                  }

                  setIsThumbFocused(!!(stillInside || movedIntoDescendant || movedWithinSamePortal))
                  // Do not auto-close on blur
                }, 0)
              }}
            >
              <WindowThumbnail scale={0.85} maxWidth={getWidth()} maxHeight={500} allowInteraction={true}>
                <div style={{ backgroundColor: 'white', position: 'relative' }}>
                  {devMode ? (
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0,0,0,0.75)',
                        color: '#fff',
                        fontSize: 14,
                        padding: '8px 12px',
                        zIndex: 1,
                        pointerEvents: 'none',
                        lineHeight: 1.3
                      }}
                    >
                      {`chain: ${getPortalChain().join(' > ')}`}
                    </div>
                  ) : null}
                  <WindowInfoBar id={objectId} />
                  <WindowContent
                    id={objectId}
                    openModal={() => {}}
                    closeModal={() => {}}
                    isThumbnail={true}
                    disableToolTip={true}
                  />
                </div>
              </WindowThumbnail>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}

// Memoize to avoid unnecessary unmount/remounts on parent re-renders
function areEqual(prevProps, nextProps) {
  const a = prevProps?.obj?.obId
  const b = nextProps?.obj?.obId
  return String(a) === String(b)
}

export default memo(WindowThumbIconButton, areEqual)
