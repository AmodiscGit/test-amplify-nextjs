import React from 'react'
import ActionEditor from './ActionEdit/ActionEditor'
import SubNavEditor from './SubNavEdit/SubNavEditor'
import GenericEditor from './GenericEditor'

const controlMap = {
  subNav: SubNavEditor,
  moduleActions: ActionEditor,
  action: ActionEditor,
  actions: ActionEditor
}

export const getLineControl = (type, baseType, controlVariant) => {
  const loadKey = type ?? baseType
  const ControlComponent = controlMap[loadKey] || GenericEditor

  // Return a function that renders the chosen control component with the variant prop
  return (props) => <ControlComponent {...props} variant={controlVariant} />
}
