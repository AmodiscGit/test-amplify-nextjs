import { useState, useEffect, useCallback } from 'react'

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



export const LinkAddSelectedTable = (props) => {
  const { items, handleRemoveClick, handleViewLinkedObjectClick } = props
  //console.log(`LinkAddSelectedTable props`, props)
  const columnBuilder = new LinkTableColumnBuilder({ handleRemoveClick, handleViewLinkedObjectClick })
  const [columns, setColumns] = useState(columnBuilder.selectListColumns)


  // useEffect(() => {
  //   //console.log(`prop.linkedlist.lookupColumns`, prop.linklist.lookupColumns)
  //   //console.log(`Selected items`, items)
  // }, [items])


  return (
    <ThemeProvider theme={theme}>
      <Grid container spacing={6.5}>
        <Grid item xs={12} sx={{ padding: '10px' }}>
          <DataGrid
            hideFooter
            style={{ headerHeight: 0 }}
            autoHeight
            rowHeight={40}
            rows={items ?? []}
            columns={columns}
            getRowId={(row) => row.obId}
          />
        </Grid>
      </Grid>
    </ThemeProvider>
  )
}

export default LinkAddSelectedTable
