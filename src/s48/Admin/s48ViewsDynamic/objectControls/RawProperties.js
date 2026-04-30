import { useState, useEffect } from 'react'
import { DataGrid } from '@mui/x-data-grid'
import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'

// ** PerfectScrollbar Imports
const getRowId = (row) => row.key

const scrollableStyle = {
  position: 'relative',
  height: 'calc(100% - 1px)',// Adjust as needed
  overflow: 'hidden',
  // Adjust as needed
};

export const WorkflowRawProperties = (props) => {
  const { store } = props
  const [data, setData] = useState([])

  const columns = [
    {
      flex: 0.5,
      minWidth: 100,
      field: 'key',
      headerName: 'Key',
      renderCell: ({ row }) => {
        return (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {row.key}
          </Box>
        )
      }
    },

    {
      flex: 1.5,
      minWidth: 100,
      field: 'value',
      headerName: 'Value',
      renderCell: ({ row }) => {
        return (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {row?.value}
          </Box>
        )
      }
    },
    {
      flex: 0.5,
      minWidth: 100,
      field: 'type',
      headerName: 'Type',
      renderCell: ({ row }) => {
        return (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {row.type}
          </Box>
        )
      }
    }
  ]
  return (

    <Grid container spacing={2}
      style={{
        backgroundColor: 'white',
        marginTop: '0px',
        width: 'calc(100% - 10px)',
        marginLeft: '-20px',
        marginTop: '5px',
        marginBottom: '80px'
      }}>
      <Grid item xs={12}>
        <DataGrid
          autoHeight
          rowHeight={50}
          rows={store?.formObject?.props ?? []}
          columns={columns}
          getRowId={getRowId}
          sx={{
            '& .MuiDataGrid-root': {
              backgroundColor: 'white'
            }
          }}
        // disableRowSelectionOnClick
        // pageSizeOptions={[10, 25, 50]}
        // paginationModel={paginationModel}
        // onPaginationModelChange={setPaginationModel}
        />
      </Grid>
    </Grid>

  )
}

export default WorkflowRawProperties
