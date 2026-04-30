import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { focusWindow } from 'src/s48/Store/slices/windowmanager'

export const useMouseInteractions = obId => {
  const dispatch = useDispatch()
  const [isHovered, setIsHovered] = useState(false)
  const [anchorEl, setAnchorEl] = useState(null)

  let enterTimer = null

  const handleMouseEnter = event => {
    clearTimeout(enterTimer)
    enterTimer = setTimeout(() => {
      if (!isHovered) {
        setIsHovered(true)
        setAnchorEl(event.currentTarget)
      }
    }, 150)
  }

  const handleMouseLeave = () => {
    clearTimeout(enterTimer)
    setIsHovered(false)
    setAnchorEl(null)
  }

  const handleFocus = () => {}

  const handleClick = () => dispatch(focusWindow({ id: obId }))

  return {
    isHovered,
    anchorEl,
    handlers: {
      handleMouseEnter,
      handleMouseLeave,
      handleFocus,
      handleClick
    }
  }
}
