import { useCallback, useEffect } from 'react'
import { useWindowManager } from './hookImplementations/useWindowManager'
import { useTabBadgeContext } from './TabBadgeContext'

// Global feature toggle for tab badges
const TAB_BADGES_ENABLED = false

/**
 * Helper hook for controls inside a TabControl to contribute a badge count.
 *
 * Contract:
 * - Provide a stable `sourceId` per control instance (e.g., control key).
 * - The parent TabControl should provide tab context via props or external context.
 * - You must pass in `{ tabControlKey, tabKey, winId }` explicitly if context isn't present.
 */
export const useTabBadge = ({ sourceId, tabControlKey, tabKey, winId } = {}) => {
  const ctx = useTabBadgeContext() || {}
  const resolvedWinId = winId ?? ctx.winId
  const resolvedTabControlKey = tabControlKey ?? ctx.tabControlKey
  const resolvedTabKey = tabKey ?? ctx.tabKey
  const wm = useWindowManager(resolvedWinId)

  const setBadge = useCallback(
    (count, severity) => {
      if (!TAB_BADGES_ENABLED) return
      if (!sourceId || !resolvedTabControlKey || !resolvedTabKey) return
      wm.setTabBadgeContribution({
        tabControlKey: resolvedTabControlKey,
        tabKey: resolvedTabKey,
        sourceId,
        count,
        severity
      })
    },
    [wm, sourceId, resolvedTabControlKey, resolvedTabKey]
  )

  const clearBadge = useCallback(() => {
    if (!TAB_BADGES_ENABLED) return
    if (!sourceId || !resolvedTabControlKey || !resolvedTabKey) return
    wm.removeTabBadgeContribution({ tabControlKey: resolvedTabControlKey, tabKey: resolvedTabKey, sourceId })
  }, [wm, sourceId, resolvedTabControlKey, resolvedTabKey])

  useEffect(() => {
    return () => {
      clearBadge()
    }
  }, [clearBadge])

  return { setBadge, clearBadge }
}

export default useTabBadge
