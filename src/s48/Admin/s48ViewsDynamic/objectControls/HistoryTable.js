import { useEffect, useState } from 'react'

// ** MUI Imports
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import Alert from '@mui/material/Alert'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'
import Select from '@mui/material/Select'

// ** Icon Imports
import Icon from 'src/@core/components/icon'

import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'

const getRowId = row => row.vid

const HistoryTable = props => {
  const { id } = props
  const [historyItems, setHistoryItems] = useState(null)

  useEffect(() => {
    const loadhistory = async () => {
      if (id) {
        const result = await gqlAPI.gqlAPIListHistory(id)
        //console.log('Loaded history for ', object?.obId)
        setHistoryItems(result.objects)
      }

      // console.log('history', store?.historyObjects)
    }
    loadhistory()
  }, [id])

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
        {historyItems ? (
          <Card>
            <DataGrid
              autoHeight
              rowHeight={35}
              rows={historyItems ?? []}
              columns={columns}
              getRowId={getRowId}
              initialState={{
                sorting: {
                  sortModel: [{ field: 'updatedAt', sort: 'desc' }]
                }
              }}
              // disableRowSelectionOnClick
              // pageSizeOptions={[10, 25, 50]}
              // paginationModel={paginationModel}
              // onPaginationModelChange={setPaginationModel}
            />
          </Card>
        ) : (
          <Alert severity='info'>Loading history please wait a moment...</Alert>
        )}
      </Grid>
    </Grid>
  )
}

export default HistoryTable
