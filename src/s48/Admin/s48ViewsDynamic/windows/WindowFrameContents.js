import React from 'react'

import WindowContent from './WindowContent'

const WindowFrameContents = props => {
  const { id, openModal, closeModal } = props

  return <WindowContent {...props} openModal={openModal} closeModal={closeModal} />
}

export default WindowFrameContents
