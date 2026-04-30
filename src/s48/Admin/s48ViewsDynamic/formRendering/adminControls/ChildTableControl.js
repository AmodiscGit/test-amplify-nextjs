import { useState, useEffect, useMemo, useCallback } from 'react'
import { useDispatch } from 'react-redux'
import { useRouter } from 'next/router'
import Grid from '@mui/material/Grid'
import { Alert } from '@mui/material'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'
import { keyframes } from '@mui/system'

import { buildColumnArray } from '../../../s48ViewsDynamic/tableControls/columnBuilder'
import * as cols from '../../../s48ViewsDynamic/tableControls/columnLibrary'
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'

const fadeOut = keyframes`
  from {
    background-color: #92cff7;
  }
  to {
    background-color: transparent;
  }
`

const isRecentlyUpdated = updatedAt => {
  const updatedAtDate = new Date(updatedAt)
  const now = new Date()
  return (now - updatedAtDate) / 1000 <= 120
}

export const ChildTableControl = props => {
  console.log('ChildTableControl', props)
  const { store, parentId, filter, prop } = props
  const dispatch = useDispatch()
  const router = useRouter()
  const [errorAlert, setErrorAlert] = useState(null)
  const [childrenList, setChildrenList] = useState([])

  const loadChildren = useCallback(async () => {
    if (parentId) {
      const childQuery = await gqlAPI.gqlAPIListByParentAndName(parentId)
      console.log('ChildList... childQuery', childQuery)
      if (childQuery.objects) {
        setChildrenList(childQuery.objects)
      } else {
        setChildrenList([])
      }
    }
  }, [parentId])

  useEffect(() => {
    loadChildren()
  }, [loadChildren])

  const defaultColumns = useMemo(
    () => [
      cols.columnLibrary.windowButton,
      cols.columnLibrary.objName,
      cols.columnLibrary.obId,
      cols.columnLibrary.updatedAt,
      cols.columnLibrary.editor,
      cols.columnLibrary.creator
    ],
    []
  )

  const columns = useMemo(() => {
    if (prop.columnDefs) {
      try {
        return buildColumnArray(prop.columnDefs)
      } catch (error) {
        setErrorAlert(`There was an error in the column definitions. Using default`)
        return defaultColumns
      }
    } else return defaultColumns
  }, [prop.columnDefs])

  const getRowId = useCallback(
    row => {
      const rowId = row?.obId
      if (!rowId) {
        console.error(`WTF is going on with this row`, row)
        console.error(`WTF the object list`, childrenList)
      } else {
        return rowId
      }
    },
    [childrenList]
  )

  const handleRowDoubleClick = useCallback(params => {
    //dispatch(storeFuncs.getAndSelectObject({ obId: params.row.obId, user }))
  }, [])

  const calculateOpacity = useCallback(updatedAt => {
    const updatedAtDate = new Date(updatedAt)
    const now = new Date()
    const elapsedSeconds = (now - updatedAtDate) / 1000
    const fadeDuration = 3 * 60 // 3 minutes in seconds
    return Math.max(1 - elapsedSeconds / fadeDuration, 0)
  }, [])

  const getRowClassName = useCallback(params => {
    return `fade-row-${params.row.obId}`
  }, [])

  return (
    <Grid container spacing={6.5}>
      {errorAlert ? (
        <Grid item xs={12}>
          <Alert severity='error'>{errorAlert}</Alert>
        </Grid>
      ) : null}
      <Grid item xs={12} sx={{ padding: '10px' }}>
        {childrenList && childrenList[0] ? (
          <DataGrid
            headerHeight={40}
            autoHeight
            rowHeight={40}
            rows={childrenList ?? []}
            columns={columns}
            getRowId={getRowId}
            onRowDoubleClick={handleRowDoubleClick}
            getRowClassName={params => (isRecentlyUpdated(params.row.updatedAt) ? 'recently-updated' : '')}
            sx={{
              '& .recently-updated': {
                backgroundColor: '#92cff7', // Set initial highlight color
                animation: `${fadeOut} 120s ease-out forwards` // Ensure animation ends with background as transparent
              },
              '& .Mui-selected.recently-updated': {
                backgroundColor: '#92cff7', // Ensure selected rows with recent update have the same highlight
                animation: `${fadeOut} 120s ease-out forwards`
              }
            }}
          />
        ) : (
          <Typography sx={{ marginTop: '10px', marginLeft: '10px' }}>No items were found</Typography>
        )}
      </Grid>
    </Grid>
  )
}

export default ChildTableControl
