import React from 'react'
import { ProjectComponents } from 'src/moduleViews/ProjectComponents'

//the ProjectComponents sits outside the s48 and is designed to
//define Controls that are specific to a project
export const CustomProjectControl = props => {
  const { componentName } = props
  //console.log(`CustomControl to load custom control:`, componentName)
  return <>{ProjectComponents[componentName] ? React.createElement(ProjectComponents[componentName], props) : null}</>
}

export default CustomProjectControl
