import React from 'react'
import { ProjectComponents } from 'src/moduleViews/ProjectComponents'

export const CustomTemplateControl = ({ ...props }) => {
  const { prop } = props
  const componentName = prop.key
  //console.log(`CustomControl to load custom control:`, componentName)
  //console.log(`CustomControl props:`, props)
  return <>{ProjectComponents[componentName] ? React.createElement(ProjectComponents[componentName], props) : null}</>
}

export default CustomTemplateControl
