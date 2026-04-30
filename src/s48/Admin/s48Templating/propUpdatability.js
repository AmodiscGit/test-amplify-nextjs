import { hasPermission } from '../s48Security/permissions/checkPermissions'

//will return the modified prop with a read only set to true if no perms
//it will also modify the property to give  prop[`updateDenied`] = true if the user does nto have permissions
//and also include the abilities that enabled the user to read if they have a match
export const modPropPerms = (props) => {
  const { user, prop } = props

  //console.log(`templating canUpdate props`, props)
  if (prop?.readonly === true) {
    return prop
  }

  if (prop?.updateperms) {
    const permReturn = hasPermission(user, prop.updateperms, 'update')
    //console.log(`canUpdate ${prop?.label}`, permReturn)
    if (permReturn.canUpdate === true) {
      prop[`updateEnablers`] = permReturn.enablingPerms
      prop['readonly'] = false
      return prop
    } else {
      prop[`updateDenied`] = true
      prop.readonly = true
      return prop
    }
  }

  return prop
}
