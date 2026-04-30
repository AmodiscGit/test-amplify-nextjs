import React, { useState, useEffect, useRef, memo } from 'react'
// import _ from 'lodash';
//import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Badge from '@mui/material/Badge'
import Icon from 'src/@core/components/icon'
//import { styled } from '@mui/material/styles';

import ListItemStyled from './SubNavListItemStyled'

// const ListItemStyled = styled(ListItem)(({ theme }) => ({
//   borderLeftWidth: '10px',
//   borderLeftStyle: 'solid',
//   padding: theme.spacing(0, 5),
//   marginBottom: theme.spacing(1)
// }));

const SideBarNavItem = memo(props => {
  const { item } = props

  // const lastCount = useRef(null);
  const [itemCount, setItemCount] = useState(4)

  const handleListItemClick = item => {}

  return (
    <ListItemStyled
      key={`subnav-${item.tid}`}
      onClick={() => handleListItemClick(item)}
      sx={{
        cursor: 'pointer',
        borderLeftColor: 'transparent',
        '&:hover': {
          backgroundColor: item.name ? 'rgba(0, 0, 0, 0.04)' : 'inherit'
        }
      }}
    >
      <ListItemIcon
        sx={{
          color: 'text.secondary'
        }}
      >
        <Icon icon={item?.icon ?? 'material-symbols:data-object'} />
      </ListItemIcon>
      <ListItemText
        primary={`${item.name}`}
        primaryTypographyProps={{
          noWrap: true,
          sx: { fontWeight: 500 }
        }}
      />
      {item?.showCount === true ? <Badge badgeContent={itemCount} color='primary' /> : null}
    </ListItemStyled>
  )
})

export default SideBarNavItem
