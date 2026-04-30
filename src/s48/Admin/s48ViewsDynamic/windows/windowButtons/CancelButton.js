import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { Button } from '@mui/material' // Corrected import statement

import { useObject } from 'src/s48/Admin/s48Hooks/appHooks'

//import { revertObject } from 'src/s48/Admin/s48Store/objects'

export const CancelButton = props => {
  const formObject = useObject(props.id)
  const modalDisable = props.modalDisable
  // const dispatch = useDispatch()
  // const objectStore = useSelector(state => state.objects, shallowEqual)

  const onCancelClick = () => {
    formObject.revertEdits()
    //dispatch(revertObject({ data: props.formObject?.obId }))
  }

  return (
    <>
      {formObject.isEdited === true ? (
        <Button
          color='error'
          variant='outlined'
          size='small'
          sx={{ ml: 2 }}
          onClick={() => onCancelClick()}
          disabled={modalDisable}
        >
          Cancel
        </Button>
      ) : null}
    </>
  )
}

export default CancelButton
