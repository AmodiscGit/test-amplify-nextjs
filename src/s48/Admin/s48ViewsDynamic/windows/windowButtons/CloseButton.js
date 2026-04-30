import { useSelector, shallowEqual } from 'react-redux'
import IconButton from '@mui/material/IconButton'
import Icon from 'src/@core/components/icon'

export const CloseButton = props => {
  const { closeWindowFrame } = props
  const objectStore = useSelector(state => state.objects, shallowEqual)

  const handleCloseClick = () => {
    closeWindowFrame(props.id)
  }

  return (
    <>
      {objectStore.objectState[props.formObject?.obId]?.edited !== true ? (
        <IconButton sx={{ ml: 1 }} onClick={() => handleCloseClick()}>
          <Icon icon='zondicons:close-outline' />
        </IconButton>
      ) : null}{' '}
    </>
  )
}

export default CloseButton
