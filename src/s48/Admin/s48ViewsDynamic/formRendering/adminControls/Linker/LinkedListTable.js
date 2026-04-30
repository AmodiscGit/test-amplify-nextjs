import { useState, useEffect, useCallback } from 'react'
// ** Redux Imports
import { useDispatch } from 'react-redux'
import { useRouter } from 'next/router'

// ** Next Imports
import Link from 'next/link'

// ** MUI Imports
import { ThemeProvider, createTheme } from '@mui/material/styles'
import Grid from '@mui/material/Grid'
import Alert from '@mui/material/Alert'
import { DataGrid, GridCellModes, GridCellModesModel, GridCellParams, GridRowsProp, GridColDef } from '@mui/x-data-grid'
import Icon from 'src/@core/components/icon'

import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { LinkTableColumnBuilder } from './LinkTableColumnBuilder'
//import ModalEditor from '../../../../s48ViewsDynamic/modals/ModalEditor'

const theme = createTheme({
  components: {
    MuiDataGrid: {
      styleOverrides: {
        columnHeader: {
          height: '20px', // Set your desired height
          minHeight: '20px',
          maxHeight: '20px',
          lineHeight: '30px'
        }
      }
    }
  }
})

export const LinkedListTable = props => {
  const dispatch = useDispatch()
  console.log(`LinkedListTable = (props)`, props)
  const { store, items, config, refreshList, handleViewLinkedObjectClick, keywordsHeader, handleEditLink } = props
  const [cellModesModel, setCellModesModel] = useState({})
  const [processingTxt, setProcessingTxt] = useState(null)
  const router = useRouter()

  const handleCellClick = useCallback((params, event) => {
    if (!params.isEditable) {
      return
    }

    // Ignore portal
    if (event.target.nodeType === 1 && !event.currentTarget.contains(event.target)) {
      return
    }

    setCellModesModel(prevModel => {
      return {
        // Revert the mode of the other cells from other rows
        ...Object.keys(prevModel).reduce(
          (acc, id) => ({
            ...acc,
            [id]: Object.keys(prevModel[id]).reduce(
              (acc2, field) => ({
                ...acc2,
                [field]: { mode: GridCellModes.View }
              }),
              {}
            )
          }),
          {}
        ),
        [params.id]: {
          // Revert the mode of other cells in the same row
          ...Object.keys(prevModel[params.id] || {}).reduce(
            (acc, field) => ({ ...acc, [field]: { mode: GridCellModes.View } }),
            {}
          ),
          [params.field]: { mode: GridCellModes.Edit }
        }
      }
    })
  }, [])

  const handleCellModesModelChange = useCallback(newModel => {
    setCellModesModel(newModel)
  }, [])

  const handleRemoveLinkClick = async event => {
    setProcessingTxt('Removing link...')
    // console.log(`handleRemoveLinkClick`, event)
    // console.log(`linkId`, event.syslinkid)
    await gqlAPI.gqlAPIRemoveLinkToObject(event.syslinkid)
    setProcessingTxt(null)
    refreshList()
  }

  const mySaveOnServerFunction = async props => {
    console.log(`mySaveOnServerFunction props`, props)
  }

  const columnBuilder = new LinkTableColumnBuilder({ config, handleRemoveLinkClick, handleViewLinkedObjectClick })

  const [columns] = useState(columnBuilder.linkedListColumns)

  return (
    <ThemeProvider theme={theme}>
      <Grid container spacing={6.5}>
        {processingTxt ? (
          <Grid item xs={12} sx={{ padding: '10px' }}>
            <Alert severity='warning' icon={<Icon icon='svg-spinners:270-ring' />} variant='filled'>
              {processingTxt}
            </Alert>
          </Grid>
        ) : null}
        <Grid item xs={12} sx={{ padding: '10px' }}>
          <DataGrid
            autoHeight
            rowHeight={40}
            rows={items ?? []}
            columns={columns}
            getRowId={row => row.obId}
            cellModesModel={cellModesModel}
            onCellModesModelChange={handleCellModesModelChange}
            onCellClick={handleCellClick}
            onCellEditStop={(params, event) => {
              console.log(`onCellEditStop={(params, event)`, params, event)
            }}
            processRowUpdate={(updatedRow, originalRow) => {
              mySaveOnServerFunction(updatedRow)
            }}
          />
        </Grid>
      </Grid>
    </ThemeProvider>
  )
}

export default LinkedListTable
