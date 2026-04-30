import { useState, useEffect, useCallback } from 'react'
// ** Redux Imports
import { useDispatch } from 'react-redux'
import { useRouter } from 'next/router'

// ** Next Imports
import Link from 'next/link'

// ** MUI Imports
import { ThemeProvider, createTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid'
import { DataGrid } from '@mui/x-data-grid'

import { LinkTableColumnBuilder } from './LinkTableColumnBuilder'

const theme = createTheme({
  components: {
    MuiDataGrid: {
      styleOverrides: {
        columnHeader: {
          height: '0px',  // Set your desired height
          lineHeight: '30px'
        }
      }
    }
  }
});



export const LinkAddLookupTable = (props) => {
  const dispatch = useDispatch()
  const { items, prop, handleAddClick, handleViewLinkedObjectClick } = props
  const columnBuilder = new LinkTableColumnBuilder({ handleAddClick, handleViewLinkedObjectClick })

  const [columns, setColumns] = useState(columnBuilder.addListColumns)

  //console.log(`LinkedLookupTable: props.prop.linklist`, props)

  useEffect(() => {
    //console.log(`prop.linkedlist.lookupColumns`, prop.linklist.lookupColumns)
  }, [])

  const handleDoubleClick = (event) => {
    //console.log(`handleDoubleClick = (event)`, event)
    handleAddClick(event.row)
  }

  return (
    <ThemeProvider theme={theme}>
      <Grid container spacing={6.5}>
        <Grid item xs={12} sx={{ padding: '10px' }}>
          <DataGrid
            style={{ headerHeight: 0 }}
            autoHeight
            rowHeight={40}
            rows={items ?? []}
            columns={columns}
            getRowId={(row) => row.obId}
            onRowDoubleClick={handleDoubleClick}
          />
        </Grid>
      </Grid>
    </ThemeProvider>
  )
}

export default LinkAddLookupTable
