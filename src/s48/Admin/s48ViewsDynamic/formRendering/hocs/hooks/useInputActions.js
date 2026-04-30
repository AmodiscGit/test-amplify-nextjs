import { useDispatch } from 'react-redux'
import { openWindow } from 'src/s48/Store/slices/windowmanager'
import PropertyEditorModal from '../../../windows/devComponents/PropertyEditorModal'

export const useInputActions = (prop, formObject, openModal, closeModal) => {
  const dispatch = useDispatch()

  const handleOpenWindowEdit = () => {
    try {
      if (formObject) {
        const targetObId = formObject[prop?.lookup?.key ?? prop?.lookup?.key ?? prop.key]
        if (targetObId) {
          dispatch(openWindow({ obId: targetObId, props: { propkey: prop.key, nameSpace: formObject.nameSpace } }))
        }
      }
    } catch (error) {
      console.error(`Error in handleOpenWindowEdit`, error.message)
    }
  }

  const handleOpenModal = () => {
    openModal({
      component: (
        <PropertyEditorModal
          formObject={formObject}
          nameSpace={formObject.nameSpace}
          closeModal={closeModal}
          prop={prop}
        />
      ),
      width: 95,
      height: 90
    })
  }

  const handleOpenAddModal = () => {
    openModal({
      component: (
        <PropertyEditorModal
          formObject={formObject}
          nameSpace={formObject.nameSpace}
          closeModal={closeModal}
          prop={prop}
          isNewProp={true}
        />
      ),
      width: 95,
      height: 90
    })
  }

  const handleWebSearch = () => {
    const searchValue = formObject[prop.key]
    if (searchValue) {
      const query = encodeURIComponent(searchValue)
      if (query) {
        window.open(`https://www.google.com/search?q=${query}`, '_blank', 'noopener,noreferrer')
      }
    }
  }

  const handleOpenWeb = () => {
    if (prop.openWeb && prop.openWeb.pattern) {
      let url = prop.openWeb.pattern.replace(/\$\{([^}]+)\}/g, (_, key) => {
        return encodeURIComponent(formObject[key] ?? '')
      })
      if (url && !url.match(/\$\{.+\}/)) {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    }
  }

  const handleOpenMaps = () => {
    if (prop.openMap) {
      let search = formObject[prop.key]
      let url = 'https://www.google.com/maps/dir/'
      if (prop?.openMap?.pattern) {
        search = prop.openMap.pattern.replace(/\$\{([^}]+)\}/g, (_, key) => {
          return encodeURIComponent(formObject[key] ?? '')
        })
      }
      url = `${url}${search}`
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  return {
    handleOpenWindowEdit,
    handleOpenModal,
    handleOpenAddModal,
    handleWebSearch,
    handleOpenWeb,
    handleOpenMaps
  }
}
