import { useCallback, useEffect } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { setActiveChain, closeAllThumbs } from 'src/s48/Store/slices/thumbs'

// Singleton-global listener guard and last-known chain snapshot
let thumbsGlobalListenerAttached = false
let thumbsLatestChain = []
let thumbsHoverTimer = null
let thumbsHoverTarget = null
let thumbsPointerInPortal = false

// Minimal, chain-only thumbs hook: no global listeners, no debug overlay, no auto-close logic
export const useThumbs = () => {
  const dispatch = useDispatch()

  const activeChain = useSelector(state => state?.thumbs?.activeChain || [], shallowEqual)
  const lastActivityTs = useSelector(state => state?.thumbs?.lastActivityTs || 0)

  const setChain = useCallback(chain => dispatch(setActiveChain({ chain })), [dispatch])
  const clearChain = useCallback(() => dispatch(closeAllThumbs()), [dispatch])

  // Globally coordinated hover-open to survive grid remounts: last hover wins
  const cancelHoverOpen = useCallback(() => {
    if (thumbsHoverTimer) {
      clearTimeout(thumbsHoverTimer)
      thumbsHoverTimer = null
      thumbsHoverTarget = null
    }
  }, [])

  const scheduleHoverOpen = useCallback(
    (chain, delayMs = 100) => {
      try {
        if (!Array.isArray(chain) || chain.length === 0) return
        if (thumbsHoverTimer) clearTimeout(thumbsHoverTimer)
        const next = chain.map(String)
        const prev = Array.isArray(thumbsLatestChain) ? thumbsLatestChain.map(String) : []
        const isRootChange = next[0] && (!prev.length || prev[0] !== next[0])
        // While pointer is inside any thumb portal, do not allow shortening the chain via hover
        if (thumbsPointerInPortal && Array.isArray(prev) && prev.length && next.length < prev.length) {
          // Ignore downgrades; only allow same length or deeper while interacting inside portal
          return
        }
        // If changing root, wipe all state immediately before scheduling open
        if (isRootChange) dispatch(closeAllThumbs())
        thumbsHoverTarget = [...next]
        thumbsHoverTimer = setTimeout(() => {
          thumbsHoverTimer = null
          // Only dispatch if the latest target is still this chain and it's different from store
          const target = Array.isArray(thumbsHoverTarget) ? thumbsHoverTarget : []
          const same =
            Array.isArray(thumbsLatestChain) &&
            thumbsLatestChain.length === target.length &&
            thumbsLatestChain.every((v, i) => String(v) === String(target[i]))
          if (!same) dispatch(setActiveChain({ chain: target }))
        }, Math.max(0, Number(delayMs) || 0))
      } catch (_) {}
    },
    [dispatch]
  )

  // Keep a module-level snapshot so the singleton listener can avoid redundant clears
  useEffect(() => {
    thumbsLatestChain = Array.isArray(activeChain) ? [...activeChain] : []
    try {
      if (typeof window !== 'undefined') {
        window.__s48ActiveThumbChain = thumbsLatestChain
        window.__s48ActiveThumbLevel = thumbsLatestChain.length
        window.__s48LastThumbActivityTs = Date.now()
      }
    } catch (_) {}
  }, [activeChain])

  // Global outside-click: hard reset when clicking outside any thumb portal or button
  useEffect(() => {
    if (thumbsGlobalListenerAttached) return

    const isInsideAnyPortal = target => {
      try {
        return !!(target && typeof target.closest === 'function' && target.closest('.preview-thumbnail-portal'))
      } catch (_) {
        return false
      }
    }

    const isOnAnyThumbButton = target => {
      try {
        return !!(target && typeof target.closest === 'function' && target.closest('[data-thumb-button="true"]'))
      } catch (_) {
        return false
      }
    }

    const onDocPointer = e => {
      const tgt = e?.target
      if (isInsideAnyPortal(tgt)) return
      if (isOnAnyThumbButton(tgt)) return
      if (Array.isArray(thumbsLatestChain) && thumbsLatestChain.length > 0) {
        // Cancel any scheduled opens first, then hard reset so no stale state survives
        try {
          cancelHoverOpen()
        } catch (_) {}
        dispatch(closeAllThumbs())
        try {
          if (typeof window !== 'undefined') {
            window.__s48ActiveThumbChain = []
            window.__s48ActiveThumbLevel = 0
            window.__s48LastThumbActivityTs = Date.now()
          }
        } catch (_) {}
      }
    }

    document.addEventListener('mousedown', onDocPointer, true)
    document.addEventListener('touchstart', onDocPointer, true)
    // Track pointer inside/outside thumb portals to guard hover downgrades
    const onPortalEnter = () => {
      thumbsPointerInPortal = true
      // Cancel any pending hover open to avoid stale timers firing mid-click
      if (thumbsHoverTimer) {
        clearTimeout(thumbsHoverTimer)
        thumbsHoverTimer = null
        thumbsHoverTarget = null
      }
    }
    const onPortalLeave = () => {
      thumbsPointerInPortal = false
    }
    window.addEventListener('s48-thumb-portal-enter', onPortalEnter)
    window.addEventListener('s48-thumb-portal-leave', onPortalLeave)
    thumbsGlobalListenerAttached = true
    return () => {
      // Keep singleton semantics for app lifetime; do not detach to avoid duplicate attaches
    }
  }, [dispatch])

  return {
    activeChain,
    lastActivityTs,
    setChain,
    clearChain,
    resetAll: clearChain,
    scheduleHoverOpen,
    cancelHoverOpen
  }
}

export default useThumbs
