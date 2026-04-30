import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Grid from '@mui/material/Grid'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'
import Icon from 'src/@core/components/icon'

import ErrorBoundary from '../ErrorBoundary'
import { buildColumnArray } from './columnBuilder'
import * as cols from './columnLibrary'

import * as globalFuncs from 'src/s48/Store/slices/global'
import { activeList, activeModuleConfig, activeSubnav } from 'src/s48/Store/slices/modules'

const ItemsTable = props => {
  const dispatch = useDispatch()

  const [columns, setColumns] = useState(null)
  const [renderTrigger, setRenderTrigger] = useState(0) // State to trigger re-renders

  const config = useSelector(activeModuleConfig)
  const selectedSubnav = useSelector(activeSubnav)
  const data = useSelector(activeList)

  useEffect(() => {
    if (selectedSubnav && config) {
      let cols = []
      const colRef = selectedSubnav?.tableColumns ?? 'standard'
      const selectedColumnDefs = config?.columnDefinitions[colRef]
      if (selectedColumnDefs) {
        cols = buildColumnArray(selectedColumnDefs)
      } else {
        cols = buildColumnArray(defaultColumns)
      }
      // Prepend the selectedIconColumn to the columns array
      setColumns([selectedIconColumn, ...cols])
    }
  }, [config, selectedSubnav])

  // Trigger re-render every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setRenderTrigger(prev => prev + 1)
    }, 60000) // Every 60 seconds
    return () => clearInterval(interval)
  }, [])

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

  const selectedIconColumn = {
    field: 'selectedIcon',
    headerName: '',
    maxWidth: 30,
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    renderCell: params => {
      const isSelected = params.api.isRowSelected(params.id)
      return isSelected ? (
        <Box sx={{ paddingTop: '6px', color: 'primary' }}>
          <Icon icon='mdi:arrow-right-box' sx={{ fontSize: 24, marginTop: '4px' }} />
        </Box>
      ) : null
    }
  }

  const getRowId = row => {
    const rowId = row?.obId
    if (!rowId) {
      console.error(`WTF is going on with this row`, row)
    } else {
      return rowId
    }
  }

  const handleRowDoubleClick = params => {
    dispatch(globalFuncs.openWindow({ obId: params.row.obId }))
  }

  const getRowClassName = params => {
    const updatedAt = params.row.updatedAt
    if (!updatedAt) return ''
    const updatedAtDate = new Date(updatedAt)
    if (isNaN(updatedAtDate.getTime())) return ''
    const now = new Date()
    const elapsedSeconds = (now - updatedAtDate) / 1000
    const fadeDuration = 180 // 3 minutes in seconds
    const opacity = Math.max(1 - elapsedSeconds / fadeDuration, 0)
    const opacityLevel = Math.ceil(opacity * 10) * 10 // 100, 90, ..., 0
    return `opacity-${opacityLevel}`
  }

  return (
    <ErrorBoundary>
      <Grid container spacing={6.5}>
        <Grid item xs={12} sx={{ padding: '10px' }}>
          {columns && selectedSubnav && data && data[0] && config ? (
            <DataGrid
              headerHeight={40}
              autoHeight
              rowHeight={35}
              rows={data ?? []}
              columns={columns}
              getRowId={getRowId}
              onRowDoubleClick={handleRowDoubleClick}
              getRowClassName={getRowClassName}
              sx={{
                // Opacity classes for normal rows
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
                // Opacity classes for selected rows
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
                }
              }}
            />
          ) : (
            <Typography sx={{ marginTop: '10px', marginLeft: '10px' }}>No items were found !!!</Typography>
          )}
        </Grid>
      </Grid>
    </ErrorBoundary>
  )
}

export default ItemsTable
