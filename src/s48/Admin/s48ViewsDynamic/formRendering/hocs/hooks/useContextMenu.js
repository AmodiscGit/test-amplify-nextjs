import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { emitApplicationEvent } from 'src/s48/Store/slices/global'

export const useContextMenu = (prop, winId, isMock) => {
  const dispatch = useDispatch()
  const [contextMenu, setContextMenu] = useState(null)

  const handleContextMenu = event => {
    if (!isMock) return // Only trigger if isMock is true
    console.log('handleContextMenu', event)
    event.preventDefault()
    setContextMenu(contextMenu === null ? { mouseX: event.clientX, mouseY: event.clientY } : null)
  }

  const handleCloseContextMenu = () => {
    setContextMenu(null)
  }

  const editProperty = () => {
    if (winId) {
      dispatch(
        emitApplicationEvent({
          message: 'Edit property definition',
          target: `TemplateDesigner//${winId}`,
          data: prop.key
        })
      )
    }
    handleCloseContextMenu()
  }

  const deleteProperty = () => {
    console.log('Delete Action for:', prop.key)
    handleCloseContextMenu()
  }

  const duplicateProperty = () => {
    console.log('Duplicate Action for:', prop.key)
    handleCloseContextMenu()
  }

  return {
    contextMenu,
    handlers: {
      handleContextMenu,
      handleCloseContextMenu,
      editProperty,
      deleteProperty,
      duplicateProperty
    }
  }
}
