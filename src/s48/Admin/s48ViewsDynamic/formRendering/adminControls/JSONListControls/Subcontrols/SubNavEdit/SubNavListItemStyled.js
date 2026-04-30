import ListItem from '@mui/material/ListItem'
import { styled } from '@mui/material/styles'

const ListItemStyled = styled(ListItem)(({ theme }) => ({
  borderLeftWidth: '10px',
  borderLeftStyle: 'solid',
  padding: theme.spacing(0, 5),
  marginBottom: theme.spacing(1)
}))

export default ListItemStyled
