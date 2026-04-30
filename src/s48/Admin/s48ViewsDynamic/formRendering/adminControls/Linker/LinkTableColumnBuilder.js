import { TextField } from '@mui/material'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'
import Tooltip from '@mui/material/Tooltip'

import { columnLibrary as cols } from 'src/s48/Admin/s48ViewsDynamic/tableControls/columnLibrary'
import { buildColumnFromDef } from 'src/s48/Admin/s48ViewsDynamic/tableControls/columnBuilder'
import KeywordSelectChip from './KeywordSelect'

export class LinkTableColumnBuilder {
  constructor(props) {
    //console.log(`LinkTableColumnBuilder props.config`, props.config)
    this.config = props.config
    this.keywords = props?.config?.keywords ?? []
    this.keywordsHeader = props?.config?.keywordsHeader ?? 'Keywords'
    this.handleViewLinkedObjectClick = props?.handleViewLinkedObjectClick
    this.handleRemoveLinkClick = props?.handleRemoveLinkClick
    this.handleRemoveClick = props?.handleRemoveClick //just from the add dialog so its ephemeral anyway
    this.handleAddClick = props?.handleAddClick

    // reusable library columns
    this.objName = cols.objName
    this.updatedAt = cols.updatedAt
    this.editor = cols.editor
    this.buildColumn = buildColumnFromDef

    // this.keywords = linkCols.keywords
    // this.description = linkCols.description

    this.linkedListColumns = [
      this.objName,
      this.keyWordEdit,
      this.descriptionEdit,
      this.viewButton,
      this.removeLinkButton
    ]

    this.addListColumns = [this.objName, this.updatedAt, this.editor, this.viewButton, this.addButton]

    this.selectListColumns = [this.objName, this.keyWordEdit, this.descriptionEdit, this.removeButton]
  }

  addButton = {
    minWidth: 45,
    maxWidth: 45,
    sortable: false,
    field: 'add',
    headerName: '',
    renderCell: ({ row }) => (
      <Tooltip placement='left' title={`Add link to ${row.objName}`}>
        <IconButton size='small' onClick={() => this.handleAddClick(row)}>
          <Icon icon='bi:plus-circle' />
        </IconButton>
      </Tooltip>
    )
  }

  removeButton = {
    minWidth: 45,
    maxWidth: 45,
    sortable: false,
    field: 'remove',
    headerName: '',
    renderCell: ({ row }) => (
      <Tooltip placement='left' title={`Remove ${row.objName}`}>
        <IconButton size='small' onClick={() => this.handleRemoveClick(row)}>
          <Icon icon='clarity:remove-solid' />
        </IconButton>
      </Tooltip>
    )
  }

  removeLinkButton = {
    minWidth: 40,
    maxWidth: 40,
    sortable: false,
    field: 'remove',
    headerName: '',
    renderCell: ({ row }) => (
      <Tooltip placement='left' title={`Remove link to ${row.objName}`}>
        <IconButton size='small' onClick={() => this.handleRemoveLinkClick(row)}>
          <Icon icon='clarity:remove-solid' />
        </IconButton>
      </Tooltip>
    )
  }

  viewButton = {
    minWidth: 40,
    maxWidth: 40,
    sortable: false,
    field: 'view',
    headerName: '',
    renderCell: ({ row }) => (
      <Tooltip placement='left' title={`View details of ${row.objName}`}>
        <IconButton
          size='small'
          onClick={event => {
            event.stopPropagation() // This stops the click event from propagating.
            this.handleViewLinkedObjectClick(row)
          }}
        >
          <Icon icon='majesticons:open-line' />
        </IconButton>
      </Tooltip>
    )
  }

  // Example editable column implementations

  keyWordEdit = {
    field: 'syslinkkeywords',
    headerName: this.keywordsHeader,
    editable: true,
    width: 350,
    renderEditCell: params => {
      const { id, api, field } = params

      //console.log("renderEditCell params:", params);
      const handleChange = event => {
        //
        const newValue = event.target.value
        console.log('newValue', newValue)
        api.setEditCellValue({ id, field, value: newValue })
        // api.setCellMode(id, field, 'view');
        //api.commitCellChange({ id, field });
        //api.setCellMode(id, field, 'view');
      }

      return <KeywordSelectChip handleValueChange={handleChange} keywords={this.keywords} />
    }
  }

  descriptionEdit = {
    field: 'syslinkdescription',
    headerName: 'Description',
    editable: true,
    width: 350,
    renderEditCell: params => {
      const { id, value = '', api, field } = params

      //console.log("renderEditCell params:", params);
      const handleChange = event => {
        //
        const newValue = event.target.value
        console.log('newValue', newValue)
        api.setEditCellValue({ id, field, value: newValue })
        // api.setCellMode(id, field, 'view');
        //api.commitCellChange({ id, field });
        //api.setCellMode(id, field, 'view');
      }

      return <TextField handleValueChange={handleChange} value={value} />
    }
  }
}

// const linkCols = {
//   addButton: {
//     minWidth: 45,
//     maxWidth: 45,
//     sortable: false,
//     field: 'add',
//     headerName: '',
//     renderCell: ({ row }) => {
//       return (
//         <Tooltip placement='left' title={`Remove link to ${row.objName}`}>
//           <IconButton size='small' onClick={() => this.handleAddClick(row)}>
//             <Icon icon='clarity:remove-solid' />
//           </IconButton>
//         </Tooltip>
//       )
//     }
//   },
//   removeButton: {
//     minWidth: 45,
//     maxWidth: 45,
//     sortable: false,
//     field: 'remove',
//     headerName: '',
//     renderCell: ({ row }) => {
//       return (
//         <Tooltip placement='left' title={`Remove link to ${row.objName}`}>
//           <IconButton size='small' onClick={() => this.handleRemoveClick(row)}>
//             <Icon icon='clarity:remove-solid' />
//           </IconButton>
//         </Tooltip>
//       )
//     }
//   },
//   openItem: {
//     minWidth: 45,
//     maxWidth: 45,
//     sortable: false,
//     field: 'open',
//     headerName: '',
//     renderCell: ({ row }) => {
//       return (
//         <Tooltip placement='left' title={`View details for ${row.objName}`}>
//           <IconButton size='small' onClick={() => handleOpenClick(row)}>
//             <Icon icon='majesticons:open' />
//           </IconButton>
//         </Tooltip>
//       )
//     }
//   }
// }
