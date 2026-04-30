// Minimal isolated test + reintroduced grid (preview column excluded)
import Box from '@mui/material/Box'
// import { Typography } from '@mui/material'
// import WindowThumbIconButton from '../../windows/WindowThumbIconButton'
import { DataGrid } from '@mui/x-data-grid'
import { memo, useEffect, useRef, useMemo, useCallback } from 'react'
import { useLists, useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import { useTabBadge } from 'src/s48/Admin/s48Hooks/useTabBadge'
import * as cols from '../../tableControls/columnLibrary'
import { buildColumnArray } from '../../tableControls/columnBuilder'
import { parseTemplate } from 'src/s48/Admin/s48Templating/templateStringParser'

const ListGridControl = memo(function ListGridControl(props) {
  const { prop, formObject } = props

  // Render logging per render to detect mouse-move rerenders
  const renderCountRef = useRef(0)
  renderCountRef.current += 1
  // useEffect(() => {
  //   try {
  //     // eslint-disable-next-line no-console
  //     console.log(`[ListGridControl] render. key: ${prop?.key}`, {
  //       count: renderCountRef.current,
  //       time: new Date().toISOString(),
  //       ns: formObject?.nameSpace,
  //       obId: formObject?.obId
  //     })
  //   } catch {}
  // })

  // List config and data (supports ${...} templates referencing formObject)
  const useListConfig = prop?.list ?? prop?.useListConfig ?? {}

  // Resolve any template strings in the config against formObject, but preserve legacy behavior
  const resolvedListConfig = useMemo(() => {
    try {
      return parseTemplate(useListConfig, formObject) || {}
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('ListGridControl: template parse failed', e?.message)
      return useListConfig || {}
    }
  }, [useListConfig, formObject])

  // Helper: if original had a template, use the resolved value; otherwise allow "field name" indirection via formObject[field]
  const pickValue = useCallback(
    (original, resolved) => {
      const hadTemplate = typeof original === 'string' && original.includes('${')
      if (hadTemplate) return resolved
      if (typeof resolved === 'string' && formObject && formObject[resolved] !== undefined) return formObject[resolved]
      return resolved
    },
    [formObject]
  )

  const listType = resolvedListConfig?.type ?? resolvedListConfig?.listType
  const primaryKey = pickValue(useListConfig?.primaryKey, resolvedListConfig?.primaryKey)
  const nameSpace = pickValue(useListConfig?.nameSpace, resolvedListConfig?.nameSpace)
  const siloNameSpace = pickValue(
    useListConfig?.siloNameSpace,
    resolvedListConfig?.siloNameSpace ?? resolvedListConfig?.nameSpace
  )
  const siloValueComputed = pickValue(useListConfig?.siloValue, resolvedListConfig?.siloValue)

  const listData = useLists({
    listType,
    primaryKey,
    nameSpace,
    siloNameSpace,
    siloValue: siloValueComputed,
    debugLogs: false,
    forceLoad: false,
    // normalized mirrors
    parentId: listType === 'parentLists' || listType === 'parentListsNameSpace' ? primaryKey : undefined,
    namespace: listType === 'nameSpaceLists' ? nameSpace : listType === 'parentListsNameSpace' ? nameSpace : undefined,
    layer: listType?.startsWith?.('silo') ? listType?.charAt?.(4)?.toUpperCase?.() : undefined,
    value: listType?.startsWith?.('silo') ? siloValueComputed : undefined
  })

  // Stable openWindow for column builders
  const { openWindow } = useWindowManager()
  const openWindowRef = useRef(openWindow)
  useEffect(() => {
    openWindowRef.current = openWindow
  }, [openWindow])
  const openWindowStable = useCallback((...args) => openWindowRef.current?.(...args), [])

  // Columns (preview already excluded in config per user)
  const columnsConfig = useMemo(
    () => (Array.isArray(prop?.list?.colums) ? prop?.list?.colums : prop?.list?.columns) ?? [],
    [prop?.list]
  )

  const columnDefs = useMemo(() => {
    try {
      if (Array.isArray(columnsConfig) && columnsConfig.length > 0) {
        return (buildColumnArray(columnsConfig, openWindowStable) || []).filter(Boolean)
      }
      // Fallback without preview
      return [
        cols.columnLibrary.objName,
        cols.columnLibrary.updatedAt,
        cols.columnLibrary.editor,
        cols.columnLibrary.creator
      ]
    } catch (e) {
      console.error('ListGridControl: error building columns', e?.message)
      return [
        cols.columnLibrary.objName,
        cols.columnLibrary.updatedAt,
        cols.columnLibrary.editor,
        cols.columnLibrary.creator
      ]
    }
  }, [columnsConfig, openWindowStable])

  const getRowId = row => row?.obId

  // Optionally reflect list length into the parent tab's badge
  const { setBadge, clearBadge } = useTabBadge({ sourceId: prop?.key })
  // Feature temporarily disabled globally
  const showTabCount = false
  const listLength = Array.isArray(listData?.objects) ? listData.objects.length : 0
  const prevLenRef = useRef(listLength)
  const initializedRef = useRef(false)
  useEffect(() => {
    // Always ensure cleared while disabled
    clearBadge()
    initializedRef.current = false
  }, [showTabCount, clearBadge])

  return (
    <Box sx={{ p: 1 }}>
      {/* <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Typography variant='caption' sx={{ color: 'text.secondary' }}>
          Test preview (isolated):
        </Typography>
        <WindowThumbIconButton obj={{ obId: 'XJPWPSTGS5' }} />
      </Box> */}

      <DataGrid
        columnHeaderHeight={30}
        autoHeight
        rowHeight={35}
        rows={listData?.objects ?? []}
        columns={columnDefs}
        getRowId={getRowId}
        hideFooterPagination
      />
    </Box>
  )
})

export default ListGridControl
