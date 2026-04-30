import { IconButton } from '@mui/material'
import Icon from 'src/@core/components/icon'

import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import PropertyGenericEditorModal from 'src/s48/Admin/s48ViewsDynamic/windows/devComponents/PropertyGenericEditorModal'

const PropertyEditButton = props => {
  console.log(`PropertyEditButton props`, props)

  const { devMode } = useWindowManager()

  const handlePropEditOpenModal = () => {
    props.openModal({
      component: (
        <PropertyGenericEditorModal
          formObject={props.formObject}
          nameSpace={props.formObject.nameSpace}
          closeModal={props.closeModal}
          prop={prop}
        />
      ),
      width: 95,
      height: 90
    })
  }

  return (
    <>
      {devMode ? (
        <IconButton size='small' onClick={handlePropEditOpenModal} sx={{ color: 'inherit' }}>
          <Icon icon='akar-icons:edit' fontSize={18} />
        </IconButton>
      ) : null}
    </>
  )
}

export default PropertyEditButton
