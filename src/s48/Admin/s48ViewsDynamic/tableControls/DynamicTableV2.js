import { useState, useEffect, useMemo, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Grid from '@mui/material/Grid'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Tooltip from '@mui/material/Tooltip'

import { Alert, IconButton, Select, MenuItem, FormControl } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { DataGrid } from '@mui/x-data-grid'
import { useLists, useListByWorkflowNode, useWindowManager, useGlobal } from '../../s48Hooks/appHooks'
import { activeModuleConfig, activeSubnav, setModuleConfigState } from 'src/s48/Store/slices/modules'

import ErrorBoundary from '../ErrorBoundary'
import { buildColumnArray } from './columnBuilder'
import * as cols from './columnLibrary'
import { list } from 'aws-amplify/storage'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import useModal from '../windows/useModal'
import WindowModal from '../windows/WindowModal'
import ColumnDefinitionEditorDialog from './ColumnDefinitionEditorDialog'

const ItemsTable = props => {
  const dispatch = useDispatch()
  const [columns, setColumns] = useState(null)
  //const [renderTrigger, setRenderTrigger] = useState(0) // State to trigger re-renders
  const config = useSelector(activeModuleConfig)
  const selectedSubnavFromStore = useSelector(activeSubnav)
  // Allow an override subnav (e.g., from tab selection) without mutating global state
  const selectedSubnav = props?.subnavOverride || selectedSubnavFromStore
  const [isLoading, setIsLoading] = useState(true)
  const [emptySearch, setEmptySearch] = useState(false)

  //const [selectedRow, setSelectedRow] = useState(null)
  const { openWindow, panelMode, panelObId, setPanelObId, devMode } = useWindowManager()
  const { globalSearchValue, setGlobalSearchValue } = useGlobal()

  const listTypeNorm = selectedSubnav?.listType === 'nodeLists' ? 'wfNodeLists' : selectedSubnav?.listType
  const nodeKey = selectedSubnav?.workflowNodeId ?? selectedSubnav?.primaryKey
  const listParams = {
    // legacy fields (from configs/metadata)
    listType: listTypeNorm,
    primaryKey: listTypeNorm === 'wfNodeLists' ? nodeKey : selectedSubnav?.primaryKey ?? selectedSubnav?.typeFilter,
    secondaryKey: selectedSubnav?.secondaryKey,
    siloValue: selectedSubnav?.primaryKey ?? selectedSubnav?.siloValue,
    siloNameSpace: selectedSubnav?.siloNameSpace ?? selectedSubnav?.nameSpace,
    nameSpace: selectedSubnav?.nameSpace,
    filterKey: selectedSubnav?.filterKey,
    filterValue: selectedSubnav?.filterValue,
    // normalized mirrors for forward-compatibility
    namespace: selectedSubnav?.nameSpace,
    parentId:
      listTypeNorm === 'parentLists' || listTypeNorm === 'parentIds'
        ? selectedSubnav?.primaryKey ?? selectedSubnav?.typeFilter
        : undefined,
    nodeId: listTypeNorm === 'wfNodeLists' ? nodeKey : undefined,
    value: listTypeNorm?.toLowerCase()?.startsWith('silo')
      ? selectedSubnav?.primaryKey ?? selectedSubnav?.siloValue
      : undefined,
    layer:
      listTypeNorm === 'siloALists'
        ? 'A'
        : listTypeNorm === 'siloBLists'
        ? 'B'
        : listTypeNorm === 'siloCLists'
        ? 'C'
        : listTypeNorm === 'siloDLists'
        ? 'D'
        : listTypeNorm === 'siloELists'
        ? 'E'
        : listTypeNorm === 'siloFLists'
        ? 'F'
        : listTypeNorm === 'siloGLists'
        ? 'G'
        : undefined,
    name: selectedSubnav?.secondaryKey,
    disableGlobalSearch: selectedSubnav?.disableGlobalSearch === true
  }

  const listData =
    listTypeNorm === 'wfNodeLists'
      ? useListByWorkflowNode({
          nodeId: nodeKey,
          forceLoad: listParams?.forceLoad,
          asRef: listParams?.asRef,
          disableGlobalSearch: selectedSubnav?.disableGlobalSearch === true
        })
      : useLists(listParams)

  // Selected module name (appName) used when updating config in Redux
  const appName = useSelector(state => state?.modules?.selectedModule)

  // Available column definition keys for selector
  const columnDefKeys = useMemo(() => Object.keys(config?.columnDefinitions || {}), [config])

  // Current column set key
  const currentColSetKey = useMemo(
    () => selectedSubnav?.tableColumns ?? config?.defaultTableColumns ?? 'standard',
    [selectedSubnav?.tableColumns, config?.defaultTableColumns]
  )

  // Modal hook for Add/Edit Column Definitions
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

  const openAddColumnDefinition = () => {
    const libraryKeys = Object.keys(cols.columnLibrary || {})
    openModal({
      component: (
        <ColumnDefinitionEditorDialog
          libraryKeys={libraryKeys}
          onCancel={closeModal}
          onSave={async ({ key, columns, makeActive }) => {
            try {
              if (!key || !Array.isArray(columns) || !appName) return
              const nextDefs = { ...(config?.columnDefinitions || {}) }
              nextDefs[key] = columns
              const nextConfig = { ...config, columnDefinitions: nextDefs }
              // Optionally set active on subnav
              let nextSubNav = config?.subNav
              if (makeActive && selectedSubnav?.tid) {
                nextSubNav = Array.isArray(config?.subNav)
                  ? config.subNav.map(sn => (sn?.tid === selectedSubnav.tid ? { ...sn, tableColumns: key } : sn))
                  : config?.subNav
              }
              const nextConfigFinal = { ...nextConfig, subNav: nextSubNav }
              dispatch(setModuleConfigState({ appName, config: nextConfigFinal }))

              // Persist modulecolumns and maybe modulesubnav
              const moduleId = config?.moduleId
              if (moduleId) {
                try {
                  const fetched = await gqlAPI.gqlAPIGetById(moduleId, false, true, true)
                  const moduleObject = fetched?.object || fetched
                  if (moduleObject) {
                    moduleObject.modulecolumns = JSON.stringify(nextDefs)
                    if (Array.isArray(nextSubNav)) moduleObject.modulesubnav = JSON.stringify(nextSubNav)
                    await gqlAPI.gqlAPISaveObjectAndEmit(moduleObject, {})
                  }
                } catch (persistErr) {
                  console.error('Failed to persist new column definition:', persistErr)
                }
              }
            } finally {
              closeModal()
            }
          }}
        />
      ),
      width: 70,
      height: 70,
      maxWidthPx: 1100,
      maxHeightPx: 700,
      zIndex: 'top'
    })
  }

  const openEditCurrentColumnDefinition = () => {
    const libKeys = Object.keys(cols.columnLibrary || {})
    const editKey = currentColSetKey
    const initial = Array.isArray(config?.columnDefinitions?.[editKey]) ? config.columnDefinitions[editKey] : []
    openModal({
      component: (
        <ColumnDefinitionEditorDialog
          initialKey={editKey}
          initialColumns={initial}
          libraryKeys={libKeys}
          onCancel={closeModal}
          onSave={async ({ key, columns, makeActive }) => {
            try {
              if (!key || !Array.isArray(columns) || !appName) return
              const nextDefs = { ...(config?.columnDefinitions || {}) }
              nextDefs[key] = columns
              const nextConfig = { ...config, columnDefinitions: nextDefs }
              let nextSubNav = config?.subNav
              if (makeActive && selectedSubnav?.tid) {
                nextSubNav = Array.isArray(config?.subNav)
                  ? config.subNav.map(sn => (sn?.tid === selectedSubnav.tid ? { ...sn, tableColumns: key } : sn))
                  : config?.subNav
              }
              const nextConfigFinal = { ...nextConfig, subNav: nextSubNav }
              dispatch(setModuleConfigState({ appName, config: nextConfigFinal }))

              const moduleId = config?.moduleId
              if (moduleId) {
                try {
                  const fetched = await gqlAPI.gqlAPIGetById(moduleId, false, true, true)
                  const moduleObject = fetched?.object || fetched
                  if (moduleObject) {
                    moduleObject.modulecolumns = JSON.stringify(nextDefs)
                    if (Array.isArray(nextSubNav)) moduleObject.modulesubnav = JSON.stringify(nextSubNav)
                    await gqlAPI.gqlAPISaveObjectAndEmit(moduleObject, {})
                  }
                } catch (persistErr) {
                  console.error('Failed to persist edited column definition:', persistErr)
                }
              }
            } finally {
              closeModal()
            }
          }}
        />
      ),
      width: 70,
      height: 70,
      maxWidthPx: 1100,
      maxHeightPx: 700,
      zIndex: 'top'
    })
  }

  const handleChangeColumnSet = async event => {
    try {
      const nextKey = event?.target?.value
      if (!nextKey || !appName || !selectedSubnav?.tid || !config) return
      if (!config?.columnDefinitions || !config.columnDefinitions[nextKey]) return
      // immutably update the subNav entry for the active subnav
      const nextSubNav = Array.isArray(config?.subNav)
        ? config.subNav.map(sn => (sn?.tid === selectedSubnav.tid ? { ...sn, tableColumns: nextKey } : sn))
        : config?.subNav
      const nextConfig = { ...config, subNav: nextSubNav }
      dispatch(setModuleConfigState({ appName, config: nextConfig }))

      // Persist change to module object's modulesubnav JSON if moduleId is available
      const moduleId = config?.moduleId
      if (moduleId && Array.isArray(nextSubNav)) {
        try {
          const fetched = await gqlAPI.gqlAPIGetById(moduleId, false, true, true)
          const moduleObject = fetched?.object || fetched
          if (moduleObject) {
            moduleObject.modulesubnav = JSON.stringify(nextSubNav)
            await gqlAPI.gqlAPISaveObjectAndEmit(moduleObject, {})
          }
        } catch (persistErr) {
          console.error('Failed to persist subnav column set change:', persistErr)
        }
      }
    } catch (e) {
      console.error('Failed to switch column set', e)
    }
  }

  // In DynamicTableV2.js or any component that uses DataGrid
  useEffect(() => {
    if (columns) {
      //console.log('All columns:', columns)
      // Check for any columns missing align property
      const missingAlign = columns.filter(col => col.align === undefined)
      if (missingAlign.length > 0) {
        console.error('Columns missing align property:', missingAlign)
      }
    }
  }, [columns])

  useEffect(() => {
    if (selectedSubnav && config) {
      let cols = []
      const colRef = selectedSubnav?.tableColumns ?? 'standard'
      const selectedColumnDefs = config?.columnDefinitions[colRef]

      if (selectedColumnDefs) {
        cols = buildColumnArray(selectedColumnDefs, openWindow) || []
      } else {
        cols = buildColumnArray(defaultColumns, openWindow) || []
      }

      // Make sure selectedIconColumn is defined
      if (selectedIconColumn) {
        // Filter out any undefined entries before setting state
        setColumns([selectedIconColumn, ...cols].filter(Boolean))
      } else {
        setColumns(cols.filter(Boolean))
      }
    }
  }, [config, selectedSubnav])

  useEffect(() => {
    if (globalSearchValue && listData?.objects?.length === 0 && emptySearch !== true) {
      setEmptySearch(true)
      //console.log(`Search active - empty list:`, listData)
      //console.log('No items found for search:', globalSearchValue)
    } else if (emptySearch === true) {
      setEmptySearch(false)
    }
  }, [globalSearchValue, listData?.objects?.length, selectedSubnav, config])

  useEffect(() => {
    // console.log(`ContentAreaLoader globalSearchValue changed`, globalSearchValue)
    if (listData?.objects?.length) {
      setPanelObId(listData.objects[0]?.obId || null)
    }
  }, [globalSearchValue])

  // Store timeout ID outside the function to persist between calls
  let hoverTimeout = null
  let lastHoveredRowId = null

  const handleRowMouseOver = event => {
    if (panelMode) {
      const rowId = event.currentTarget.dataset.id
      // if (rowId === false || rowId === undefined) {
      //   setPanelObId(null)
      //   return
      // }
      lastHoveredRowId = rowId
      // Clear any previous timeout to avoid multiple triggers
      if (hoverTimeout) clearTimeout(hoverTimeout)
      hoverTimeout = setTimeout(() => {
        // Only set if still hovering the same row
        const hoveredElement = document.querySelector(`[data-id="${rowId}"]:hover`)
        if (lastHoveredRowId === rowId && hoveredElement) {
          setPanelObId(rowId)
        }
      }, 150)
    }
  }

  const defaultColumns = [
    cols.columnLibrary.windowButton,
    cols.columnLibrary.childrenButton,
    cols.columnLibrary.objName,
    cols.columnLibrary.obId,
    cols.columnLibrary.nameSpace,
    cols.columnLibrary.updatedAt,
    cols.columnLibrary.editor,
    cols.columnLibrary.creator
  ]

  const safeColumns = useMemo(() => {
    // If columns is null or empty, return a default "safe" column
    if (!columns || columns.length === 0) {
      return [
        {
          field: 'placeholder',
          headerName: 'Loading...',
          align: 'left',
          headerAlign: 'left',
          disableColumnMenu: true,
          sortable: false,
          filterable: false
        }
      ]
    }

    // Filter out undefined/null columns and ensure all have required properties
    const filteredColumns = columns.filter(Boolean).map(col => ({
      ...col,
      align: col.align || 'left',
      headerAlign: col.headerAlign || 'left',
      field: col.field || 'unknown', // Ensure field is always present
      headerName: col.headerName || col.field || 'Unknown'
    }))

    if (filteredColumns.length === 0) {
      return [
        {
          field: 'placeholder',
          headerName: 'No columns defined',
          align: 'left',
          headerAlign: 'left',
          disableColumnMenu: true,
          sortable: false,
          filterable: false
        }
      ]
    }

    return filteredColumns
  }, [columns])

  // Columns are ready when we have a non-empty real array (not placeholder)
  const columnsReady = useMemo(() => Array.isArray(columns) && columns.length > 0, [columns])

  const selectedIconColumn = {
    field: 'selectedIcon',
    headerName: '',
    maxWidth: 10,
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    align: 'left',
    headerAlign: 'left',
    renderCell: params => {
      const isSelected = params.api.isRowSelected(params.id)
      return isSelected ? (
        <Box sx={{ paddingTop: '6px', color: 'primary' }}>
          <Icon icon='mdi:arrow-right-box' sx={{ fontSize: 24, marginTop: '4px' }} />
        </Box>
      ) : null
    }
  }

  useEffect(() => {
    const ready = columnsReady && selectedSubnav && listData && config
    setIsLoading(!ready)
  }, [columnsReady, selectedSubnav, listData, config])

  const getRowId = row => {
    const rowId = row?.obId
    if (!rowId) {
      console.error(`WTF is going on with this row`, row)
    } else {
      return rowId
    }
  }

  const getAdjacentRowId = direction => {
    if (panelObId && listData?.objects?.length > 0) {
      const currentIndex = listData.objects.findIndex(obj => obj.obId === panelObId)
      if (currentIndex !== -1) {
        if (direction === 'next' && currentIndex < listData.objects.length - 1) {
          return listData.objects[currentIndex + 1].obId
        }
        if (direction === 'prev' && currentIndex > 0) {
          return listData.objects[currentIndex - 1].obId
        }
      }
    }
    return null
  }

  const handleRowClick = params => {
    // if (panelOnbId    ) {
    //   // if (selectedRow) {
    //   setSelectedRow(null)
    //   setPanelObId(null) // Set the thumbnail object ID
    // }
  }

  const handleRowDoubleClick = params => {
    // setPanelObId(null)
    // setSelectedRow(params.row.obId)
    // openWindow(params.row.obId)
  }

  const handleLeaveGrid = e => {
    const toEl = e?.relatedTarget
    const goingToPanel = toEl && typeof toEl.closest === 'function' && toEl.closest('.panel-thumb-container')

    const goingToPreviewPortal = toEl && typeof toEl.closest === 'function' && toEl.closest('.preview-thumbnail-portal')

    if (goingToPanel || goingToPreviewPortal) {
      // Don't clear when moving into the panel or a preview portal; nested thumbs will manage their own lifecycle
      return
    }

    // Small delay to avoid flicker
    setTimeout(() => {
      const stillInGrid = e.currentTarget && e.currentTarget.matches(':hover')
      if (!stillInGrid) {
        setPanelObId(null)
      }
    }, 150)
  }

  // Modify the getRowClassName function to include panel selection
  const getRowClassName = params => {
    // Get opacity class based on update time
    const updatedAt = params.row.updatedAt
    let opacityClass = ''
    if (updatedAt) {
      const updatedAtDate = new Date(updatedAt)
      if (!isNaN(updatedAtDate.getTime())) {
        const now = new Date()
        const elapsedSeconds = (now - updatedAtDate) / 1000
        const fadeDuration = 180 // 3 minutes in seconds
        const opacity = Math.max(1 - elapsedSeconds / fadeDuration, 0)
        const opacityLevel = Math.ceil(opacity * 10) * 10 // 100, 90, ..., 0
        opacityClass = `opacity-${opacityLevel}`
      }
    }

    // Add panel-row class if this row's ID matches panelObId
    const rowId = params.row.obId || params.id
    return panelObId === rowId ? `${opacityClass} panel-row` : opacityClass
  }

  // The MUI DataGrid does not have a built-in "onRolloverEvent" (mouse over row) prop.
  // However, you can use the `onMouseOver` event on the DataGrid's rows via the `componentsProps` prop.
  // Example below adds a handler for row mouse over:

  // Add a ref to the search input
  // ...rest of your imports

  const searchInputRef = useRef(null)

  // Add keydown handler for Escape
  const handleClearSearch = () => {
    setGlobalSearchValue(null)
    if (searchInputRef.current) {
      searchInputRef.current.blur()
      searchInputRef.current.value = '' // Clear the input value
    }
    //setEmptySearch(false) // Reset empty search state
  }

  return (
    <ErrorBoundary>
      <Grid container spacing={6.5}>
        <Grid item xs={12} sx={{ padding: '0px' }}>
          {devMode ? (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                px: 2,
                py: 1,
                mb: 1,
                borderRadius: 1,
                border: theme => `1px dashed ${theme.palette.warning.main}`,
                backgroundColor: theme => theme.palette.action.hover
              }}
            >
              <Typography variant='caption' sx={{ fontWeight: 600, color: 'warning.main' }}>
                Dev Table Controls
              </Typography>
              <Typography variant='caption' sx={{ color: 'text.secondary' }}>
                Column set
              </Typography>
              <FormControl size='small' sx={{ minWidth: 200 }}>
                <Select
                  value={currentColSetKey}
                  onChange={handleChangeColumnSet}
                  displayEmpty
                  renderValue={val => (val ? val : 'standard')}
                >
                  {columnDefKeys.length > 0 ? (
                    columnDefKeys.map(key => (
                      <MenuItem key={key} value={key}>
                        <Typography variant='body2' sx={{ fontFamily: 'monospace' }}>
                          {key}
                        </Typography>
                      </MenuItem>
                    ))
                  ) : (
                    <MenuItem value={currentColSetKey} disabled>
                      <Typography variant='body2' sx={{ fontFamily: 'monospace' }}>
                        No columnDefinitions
                      </Typography>
                    </MenuItem>
                  )}
                </Select>
              </FormControl>
              <Tooltip title='Add new table definition'>
                <span>
                  <IconButton size='small' onClick={openAddColumnDefinition}>
                    <Icon icon='mdi:table-plus' />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title='Edit current table definition'>
                <span>
                  <IconButton
                    size='small'
                    onClick={openEditCurrentColumnDefinition}
                    disabled={!config?.columnDefinitions?.[currentColSetKey]}
                  >
                    <Icon icon='mdi:table-edit' />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
          ) : null}
          {emptySearch === true ? (
            <Alert
              severity='error'
              sx={{ width: '100%', marginTop: '0px' }}
              action={
                <IconButton color='inherit' size='small' aria-label='clear search' onClick={handleClearSearch}>
                  <Icon icon='mdi:close' fontSize={20} />
                </IconButton>
              }
            >
              No items were found for your search: <strong>{globalSearchValue}</strong>
            </Alert>
          ) : null}
          {!isLoading ? (
            <DataGrid
              columnHeaderHeight={30}
              rowsPerPageOptions={[10, 25, 50, 100]}
              autoHeight
              rowHeight={35}
              pageSize={25}
              rows={listData?.objects ?? []}
              columns={safeColumns ?? []}
              getRowId={getRowId}
              onRowDoubleClick={handleRowDoubleClick}
              onRowClick={handleRowClick}
              getRowClassName={getRowClassName}
              onMouseLeave={handleLeaveGrid}
              disableColumnMenu={!columnsReady}
              slotProps={{
                row: {
                  onMouseOver: handleRowMouseOver
                }
              }}
              sx={{
                '& .opacity-100': { backgroundColor: 'rgba(146, 207, 247, 1)' },
                '& .opacity-90': { backgroundColor: 'rgba(146, 207, 247, 0.9)' },
                '& .opacity-80': { backgroundColor: 'rgba(146, 207, 247, 0.8)' },
                '& .opacity-70': { backgroundColor: 'rgba(146, 207, 247, 0.7)' },
                '& .opacity-60': { backgroundColor: 'rgba(146, 207, 247, 0.6)' },
                '& .opacity-50': { backgroundColor: 'rgba(146, 207, 247, 0.5)' },
                '& .opacity-40': { backgroundColor: 'rgba(146, 207, 247, 0.4)' },
                '& .opacity-30': { backgroundColor: 'rgba(146, 207, 247, 0.3)' },
                '& .opacity-20': { backgroundColor: 'rgba(146, 207, 247, 0.2)' },
                '& .opacity-10': { backgroundColor: 'rgba(146, 207, 247, 0.1)' },
                '& .opacity-0': { backgroundColor: 'rgba(146, 207, 247, 0)' },
                '& .Mui-selected.opacity-100': {
                  backgroundColor: 'rgba(146, 207, 247, 1) !important'
                },
                '& .Mui-selected.opacity-90': {
                  backgroundColor: 'rgba(146, 207, 247, 0.9) !important'
                },
                '& .Mui-selected.opacity-80': {
                  backgroundColor: 'rgba(146, 207, 247, 0.8) !important'
                },
                '& .Mui-selected.opacity-70': {
                  backgroundColor: 'rgba(146, 207, 247, 0.7) !important'
                },
                '& .Mui-selected.opacity-60': {
                  backgroundColor: 'rgba(146, 207, 247, 0.6) !important'
                },
                '& .Mui-selected.opacity-50': {
                  backgroundColor: 'rgba(146, 207, 247, 0.5) !important'
                },
                '& .Mui-selected.opacity-40': {
                  backgroundColor: 'rgba(146, 207, 247, 0.4) !important'
                },
                '& .Mui-selected.opacity-30': {
                  backgroundColor: 'rgba(146, 207, 247, 0.3) !important'
                },
                '& .Mui-selected.opacity-20': {
                  backgroundColor: 'rgba(146, 207, 247, 0.2) !important'
                },
                '& .Mui-selected.opacity-10': {
                  backgroundColor: 'rgba(146, 207, 247, 0.1) !important'
                },
                '& .Mui-selected.opacity-0': {
                  backgroundColor: 'rgba(146, 207, 247, 0) !important'
                },
                '& .panel-row': {
                  backgroundColor: theme => `${theme.palette.primary.main} !important`,
                  color: theme => theme.palette.primary.contrastText
                },
                '& .Mui-selected.panel-row': {
                  backgroundColor: theme => `${theme.palette.primary.main} !important`,
                  color: theme => theme.palette.primary.contrastText
                },
                '& .panel-row.opacity-100, & .panel-row.opacity-90, & .panel-row.opacity-80, & .panel-row.opacity-70, & .panel-row.opacity-60, & .panel-row.opacity-50, & .panel-row.opacity-40, & .panel-row.opacity-30, & .panel-row.opacity-20, & .panel-row.opacity-10, & .panel-row.opacity-0':
                  {
                    backgroundColor: theme => `${theme.palette.primary.main} !important`
                  }
              }}
            />
          ) : (
            <Typography sx={{ marginTop: '10px', marginLeft: '10px' }}>No items were found...</Typography>
          )}
          {/* Modal host for ColumnDefinitionEditorDialog */}
          <WindowModal
            isOpen={isOpen}
            onClose={closeModal}
            width={width}
            height={height}
            zIndex={zIndex}
            maxWidthPx={maxWidthPx}
            maxHeightPx={maxHeightPx}
            closeOnBackdrop={closeOnBackdrop}
            showCloseIcon={showCloseIcon}
          >
            {ModalContent}
          </WindowModal>
        </Grid>
      </Grid>
    </ErrorBoundary>
  )
}

export default ItemsTable
