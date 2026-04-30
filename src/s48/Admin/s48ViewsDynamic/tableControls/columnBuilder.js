import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

import { columnLibrary } from './columnLibrary'
import { formatISODateShort, formatDateTemplate } from 'src/s48/Core/s48Utilities/timeUtils'

export const buildColumnFromDef = params => {
  try {
    const {
      field,
      headerName,
      flex = 0.25,
      editable = params?.editable ?? false,
      minWidth = 170,
      maxWidth,
      variant = 'standard',
      color = 'text.secondary',
      displayField,
      displayValue,
      displayValue2,
      dateFormat,
      linkField,
      variant2 = 'standard',
      color2 = 'text.secondary',
      displayField2,
      openWindow,
      align = 'left', // Add default align
      headerAlign = 'left' // Add default headerAlign
    } = params

    const getDisplayValue = row => {
      //console.log(`getDisplayValue for row`, { row, displayField, field })
      try {
        let value = displayValue
        if (!value) {
          //console.log(`No displayValue provided, using row[displayField] or row[field]`)
          value = row[displayField ?? field]
        }

        if (dateFormat) {
          if (dateFormat === 'short') {
            //console.log(`Formatting value as short date for field ${field}`, value)
            value = formatISODateShort(value)
            //console.log(`Formatting value result ${field}`, value)
          } else if (typeof dateFormat === 'string') {
            // Allow custom templates via formatDateTemplate
            value = formatDateTemplate(value, dateFormat)
          }
        }
        //console.log(`getDisplayValue for ${field}`, value)
        return value
      } catch (error) {
        value = displayValue ?? row[displayField ?? field]
        console.error(`Error in getDisplayValue for field ${field}: ${error.message}`)
        return `${value}!!!`
      }
    }

    return {
      field: field,
      headerName: headerName ?? field,
      editable: editable,
      flex: flex ?? 0.25,
      minWidth: minWidth ?? 170,
      maxWidth: maxWidth,
      align: align, // Include align
      headerAlign: headerAlign, // Include headerAlign
      renderCell: ({ row }) => {
        const value = getDisplayValue(row)
        const isLink = linkField && row[linkField]
        //console.log(`Rendering cell for field ${field}`, { value, isLink, row, linkField, linkValue: row[linkField] })
        return (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {isLink ? (
              <Typography
                variant={`${variant ?? 'standard'}`}
                noWrap
                sx={{ color: color ?? 'text.secondary', cursor: 'pointer', textDecoration: 'underline' }}
                onClick={() => openWindow && openWindow(row[linkField])}
              >
                {value}
              </Typography>
            ) : (
              <Typography variant={`${variant ?? 'standard'}`} noWrap sx={{ color: color ?? 'text.secondary' }}>
                {value}
              </Typography>
            )}
            {displayField2 ? (
              <Typography variant={`${variant2 ?? 'standard'}`} noWrap sx={{ color: color2 ?? 'text.secondary' }}>
                {displayValue2}
              </Typography>
            ) : null}
          </Box>
        )
      }
    }
  } catch (error) {
    console.error(`buildColumnFromDef error`, error.message)
    return {
      field: params?.field || 'error',
      headerName: 'Error',
      align: 'left',
      headerAlign: 'left'
    }
  }
}

export const buildColumnArray = (columns, openWindow) => {
  try {
    const colArray = []
    columns.forEach(colDef => {
      let tableCol = null
      if (colDef.col) {
        const libEntry = columnLibrary[colDef.col]
        tableCol = typeof libEntry === 'function' ? libEntry(colDef) : libEntry
      } else if (colDef.field) {
        tableCol = buildColumnFromDef({ ...colDef, openWindow })
      }

      if (tableCol) {
        // Ensure alignment properties are always present
        tableCol = {
          ...tableCol,
          align: tableCol.align || 'left',
          headerAlign: tableCol.headerAlign || 'left'
        }
        colArray.push(tableCol)
      }
    })
    return colArray
  } catch (error) {
    console.error(`buildColumn array`, error.message)
    return [] // Always return a valid empty array
  }
}
