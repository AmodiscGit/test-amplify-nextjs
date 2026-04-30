// useModal.js
import { useState, useCallback } from 'react'

const useModal = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [ModalContent, setModalContent] = useState(null)
  const [width, setWidth] = useState(null)
  const [height, setHeight] = useState(null)
  const [zIndex, setZIndex] = useState(null)
  const [maxWidthPx, setMaxWidthPx] = useState(null)
  const [maxHeightPx, setMaxHeightPx] = useState(null)
  const [closeOnBackdrop, setCloseOnBackdrop] = useState(false)
  const [showCloseIcon, setShowCloseIcon] = useState(true)

  const openModal = useCallback(
    ({ component, width, height, zIndex, maxWidthPx, maxHeightPx, closeOnBackdrop, showCloseIcon }) => {
      //console.log('useModal. Open modal', { component, width, height })
      setModalContent(component)
      setIsOpen(true)
      // Interpret width/height as viewport percentages by default, not huge absolute values
      setWidth(typeof width === 'number' ? width : 90)
      setHeight(typeof height === 'number' ? height : 90)
      setMaxWidthPx(typeof maxWidthPx === 'number' ? maxWidthPx : null)
      setMaxHeightPx(typeof maxHeightPx === 'number' ? maxHeightPx : null)
      setCloseOnBackdrop(!!closeOnBackdrop) // default false; opt-in when true
      setShowCloseIcon(showCloseIcon !== false) // default true
      // Handle zIndex: allow special keywords 'top'/'max' to pass through so WindowModal can resolve appropriately.
      if (zIndex === 'top' || zIndex === 'max') {
        setZIndex(zIndex)
      } else if (typeof zIndex === 'number' && Number.isFinite(zIndex)) {
        setZIndex(zIndex)
      } else {
        setZIndex(null)
      }
    },
    []
  )

  const closeModal = useCallback(() => {
    setIsOpen(false)
    setModalContent(null)
    setWidth(null)
    setHeight(null)
    setZIndex(null)
    setMaxWidthPx(null)
    setMaxHeightPx(null)
    setCloseOnBackdrop(false)
    setShowCloseIcon(true)
  }, [])

  return {
    isOpen,
    openModal,
    closeModal,
    ModalContent,
    width,
    height,
    zIndex,
    maxWidthPx,
    maxHeightPx,
    closeOnBackdrop,
    showCloseIcon
  }
}

export default useModal
