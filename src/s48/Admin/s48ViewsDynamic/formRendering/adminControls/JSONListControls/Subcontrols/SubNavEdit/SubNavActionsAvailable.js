import { useState, useEffect } from 'react'
import List from '@mui/material/List'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import ListItem from '@mui/material/ListItem'
import IconButton from '@mui/material/IconButton'
import ListItemText from '@mui/material/ListItemText'
import ListItemButton from '@mui/material/ListItemButton'

import Icon from 'src/@core/components/icon'

export const SubNavActionsAvailable = props => {
  const { availableList, selectedList, addToSelected } = props

  const Actions = () => {
    if (availableList?.length) {
      console.log(`SubNavActionsAvailable availableList`, availableList)
      return (
        <>
          {availableList.map((item, index) => {
            const isSelected = selectedList.find(id => id === item.tid)
            //console.log("availableList isSelected", isSelected)
            if (!isSelected) {
              return (
                <ListItem key={index}>
                  <IconButton sx={{ marginRight: '4px' }} onClick={() => addToSelected(item.tid)}>
                    <Icon icon={'mingcute:left-fill'} />
                  </IconButton>
                  <Button
                    size='small'
                    color={item?.color ?? 'primary'}
                    variant={item?.variant ?? 'contained'}
                    startIcon={<Icon icon={item?.icon} fontSize='small' />}
                  >
                    {item?.text ?? 'BUTTON TEXT'}
                  </Button>
                </ListItem>
              )
            } else {
              return null
            }
          })}
        </>
      )
    }
  }

  return (
    <List>
      <Actions />
    </List>
  )
}

export default SubNavActionsAvailable
