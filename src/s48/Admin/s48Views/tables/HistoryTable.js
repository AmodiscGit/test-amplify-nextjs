import { useState, useEffect, useCallback } from 'react'
import { useDispatch } from 'react-redux'
// ** Next Imports
import Link from 'next/link'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Menu from '@mui/material/Menu'
import Grid from '@mui/material/Grid'
import Divider from '@mui/material/Divider'
import MenuItem from '@mui/material/MenuItem'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import CardHeader from '@mui/material/CardHeader'
import { DataGrid } from '@mui/x-data-grid'
import Select from '@mui/material/Select'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

const getRowId = row => row.vid

const HistoryTable = props => {
  const { store, Components } = props
  const dispatch = useDispatch()

  useEffect(() => {
    //if (!store?.historyObjects) {
    if (store.selectedObject) {
    }
    console.log('history', store?.historyObjects)
    //}
  }, [store?.selectedObject, dispatch])

  const columns = [
    {
      flex: 0.25,
      minWidth: 80,
      field: 'editor',
      headerName: 'Editor',
      renderCell: ({ row }) => {
        return (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Typography noWrap sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
              {row.editor}
            </Typography>
          </Box>
        )
      }
    },
    {
      flex: 0.4,
      field: 'updatedAt',
      minWidth: 170,
      headerName: 'date',
      renderCell: ({ row }) => {
        return <Box sx={{ display: 'flex', alignItems: 'center' }}>{row.updatedAtLong}</Box>
      }
    },
    {
      flex: 0.4,
      field: 'vid',
      minWidth: 170,
      headerName: 'Version id',
      renderCell: ({ row }) => {
        return <Box sx={{ display: 'flex', alignItems: 'center' }}>{row.vid}</Box>
      }
    },
    {
      maxWidth: 170,
      headerName: 'actions',
      renderCell: ({ row }) => {
        return (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton sx={{ marginRight: '12px' }}>
              <Icon icon='tabler:eye' fontSize={20} />
            </IconButton>
            <IconButton>
              <Icon icon='tabler:history' fontSize={20} />
            </IconButton>
          </Box>
        )
      }
    }
  ]

  return (
    <Grid container spacing={6.5}>
      <Grid item xs={12}>
        <Card>
          <DataGrid
            autoHeight
            rowHeight={50}
            rows={store?.historyObjects ?? []}
            columns={columns}
            getRowId={getRowId}
            // disableRowSelectionOnClick
            // pageSizeOptions={[10, 25, 50]}
            // paginationModel={paginationModel}
            // onPaginationModelChange={setPaginationModel}
          />
        </Card>
      </Grid>
    </Grid>
  )
}

export default HistoryTable
