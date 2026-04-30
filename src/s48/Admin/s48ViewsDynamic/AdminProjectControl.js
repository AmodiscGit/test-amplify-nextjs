import React from 'react'
import { AdminComponents } from './AdminComponents'

//the AdminProjectControl sits inside the s48 and is designed to
//make loading special admin controls easier
export const AdminProjectControl = props => {
  //console.log(`AdminProjectControl to load admin control:`, props)
  const { componentName } = props
  return <>{AdminComponents[componentName] ? React.createElement(AdminComponents[componentName], props) : null}</>
}

export default AdminProjectControl
