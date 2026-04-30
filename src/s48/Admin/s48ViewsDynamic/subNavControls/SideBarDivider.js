import { useState, useEffect } from 'react'
import ListItem from '@mui/material/ListItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import ListItemButton from '@mui/material/ListItemButton'
import Badge from '@mui/material/Badge'
import Icon from 'src/@core/components/icon'
import { styled } from '@mui/material/styles'
import { gqlAPIListByNameSpaceAndName } from 'src/s48/Core/s48GQL/gqlAPI'

const ListItemStyled = styled(ListItem)(({ theme }) => ({
  padding: theme.spacing(0, 5),
  marginBottom: theme.spacing(1)
}))

export const SideBarDivider = props => {
  const {
    item,
    index,
    draggable,
    onDragStart,
    onDragOver,
    onDrop,
    onDragEnd,
    showDragHandle,
    isDragging,
    draggingIndex,
    flatIndex
  } = props
  const { onHandleDragMove, onHandleMouseDown } = props

  const handleDragEnter = e => {
    if (onDragOver) onDragOver(e)
  }

  return (
    <ListItemStyled
      key={`subnav-${index}`}
      data-subnav-index={flatIndex}
      data-subnav-id={item?.tid}
      onDragOver={e => onDragOver && onDragOver(e)}
      onDragEnter={handleDragEnter}
      onDrop={e => onDrop && onDrop(e)}
      onDragEnd={e => onDragEnd && onDragEnd(e)}
      sx={{
        backgroundColor: isDragging && draggingIndex === flatIndex ? 'rgb(115 103 240 / 0.16)' : 'rgba(0, 0, 0, 0.04)',
        transition: 'background-color 0.2s',
        '&:hover': {
          backgroundColor: 'rgba(0, 0, 0, 0.10)'
        }
      }}
    >
      {showDragHandle ? (
        <span
          role='button'
          aria-label='Reorder'
          onMouseDown={e => {
            e.preventDefault()
            e.stopPropagation()
            onHandleMouseDown && onHandleMouseDown()
          }}
          style={{
            position: 'absolute',
            left: -8,
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            alignItems: 'center',
            color: 'rgba(0,0,0,0.38)',
            cursor: isDragging ? 'grabbing' : 'grab',
            zIndex: 1
          }}
        >
          <Icon icon='mdi:drag-vertical' style={{ pointerEvents: 'none' }} />
        </span>
      ) : null}
      <ListItemText
        primary={item.name}
        primaryTypographyProps={{
          noWrap: true
        }}
      />
    </ListItemStyled>
  )
}

export default SideBarDivider
