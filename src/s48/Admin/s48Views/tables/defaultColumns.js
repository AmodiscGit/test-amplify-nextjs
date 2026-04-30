import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import { DataGrid } from '@mui/x-data-grid'
import RowOptions from 'src/s48/Admin/s48Views/tables/ItemRowOptions'
import Icon from 'src/@core/components/icon'

export const defaultColumns = [
  {
    minWidth: 50,
    maxWidth: 50,
    sortable: false,
    field: 'actions',
    headerName: '',
    renderCell: ({ row }) => <RowOptions row={row} />
  },
  {
    minWidth: 50,
    maxWidth: 50,
    sortable: false,
    field: 'edit',
    headerName: '',
    renderCell: ({ row }) => {
      return (
        <IconButton size='small' onClick={() => handleRowEditClick(row)}>
          <Icon icon='material-symbols:edit-document-sharp' />
        </IconButton>
      )
    }
  },
  {
    minWidth: 50,
    maxWidth: 50,
    sortable: false,
    field: 'children',
    headerName: '',
    renderCell: ({ row }) => {
      return (
        <IconButton size='small' onClick={() => handleRowChildrenClick(row)}>
          <Icon icon='mdi:file-tree-outline' />
        </IconButton>
      )
    }
  },
  {
    flex: 0.25,
    minWidth: 80,
    field: 'objName',
    headerName: 'Name',
    renderCell: ({ row }) => {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography noWrap sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
            {row.objName}
          </Typography>
        </Box>
      )
    }
  },
  {
    flex: 0.4,
    field: 'nameSpace',
    minWidth: 170,
    headerName: 'NS',
    renderCell: ({ row }) => {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <Typography noWrap sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
            {row.nameSpace}
          </Typography>
          <Typography noWrap sx={{ color: 'text.secondary', textTransform: 'capitalize' }}>
            {row.obId}
          </Typography>
        </Box>


      )
    }
  },
  {
    flex: 0.4,
    field: 'description',
    minWidth: 170,
    headerName: 'Desc',
    renderCell: ({ row }) => {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography noWrap sx={{ color: 'text.secondary' }}>
            {row.description}
          </Typography>
        </Box>
      )
    }
  },
  {
    flex: 0.25,
    field: 'updated',
    minWidth: 170,
    headerName: 'Modified',
    renderCell: ({ row }) => {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography noWrap sx={{ color: 'text.secondary' }}>
            {row.updatedAtLong}
          </Typography>
        </Box>
      )
    }
  },
  {
    flex: 0.25,
    field: 'editor',
    minWidth: 170,
    headerName: 'Edited by',
    renderCell: ({ row }) => {
      return (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography noWrap sx={{ color: 'text.secondary' }}>
            {row.editor}
          </Typography>
        </Box>
      )
    }
  }
]
