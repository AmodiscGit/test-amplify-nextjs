import { useState, useEffect } from 'react'
import List from '@mui/material/List'
import Avatar from '@mui/material/Avatar'
import Button from '@mui/material/Button'
import ListItem from '@mui/material/ListItem'
import IconButton from '@mui/material/IconButton'
import ListItemText from '@mui/material/ListItemText'
import ListItemButton from '@mui/material/ListItemButton'

import Icon from 'src/@core/components/icon'

export const SubNavActionsUsed = props => {
  const { selectedList, availableList, removeFromSelected } = props

  useEffect(() => {
    console.log(`SubNavActionsUsed selectedList change`, selectedList)
    console.log(`SubNavActionsUsed availableList`, availableList)
  }, [selectedList])

  const Actions = () => {
    if (selectedList && availableList?.length) {
      console.log(`>>> SubNavActionsUsed drawing actions`)
      return (
        <>
          {selectedList.map((item, index) => {
            const actionDef = availableList.find(def => def.tid === item)
            if (actionDef) {
              return (
                <ListItem key={index}>
                  <Button
                    size='small'
                    color={actionDef?.color ?? 'primary'}
                    variant={actionDef?.variant ?? 'contained'}
                    startIcon={<Icon icon={actionDef?.icon} fontSize='small' />}
                  >
                    {actionDef?.text ?? 'BUTTON TEXT'}
                  </Button>
                  <IconButton sx={{ marginLeft: '4px' }} onClick={() => removeFromSelected(item)}>
                    <Icon icon={'mingcute:right-fill'} />
                  </IconButton>
                </ListItem>
              )
            } else {
              console.log(`Available action not found`, item)
              removeFromSelected(item)
              //remove from list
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

export default SubNavActionsUsed
