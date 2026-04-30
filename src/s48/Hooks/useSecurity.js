import { useContext, useMemo } from 'react'
import { useSelector } from 'react-redux'
import { selectCurrentUser, selectAbilitiesArray } from 'src/s48/Store/slices/securitySelectors'
import { AbilityContext } from 'src/s48/Security/AbilityContext'
import {
  signUp as amplifySignUp,
  confirmSignUp as amplifyConfirmSignUp,
  resendSignUpCode as amplifyResendSignUpCode,
  resetPassword as amplifyResetPassword,
  confirmResetPassword as amplifyConfirmResetPassword
} from 'aws-amplify/auth'
import { completeRegistration as gqlCompleteRegistration } from 'src/s48/Core/s48GQL/gqlSecurity'

export const useSecurity = () => {
  const ability = useContext(AbilityContext)
  // Redux-backed authenticated user and abilities array for React consumers
  const user = useSelector(selectCurrentUser)
  const abilitiesArray = useSelector(selectAbilitiesArray)
  // Full security slice for role/ability editors and admin screens
  const securityStore = useSelector(state => state.securityStore)

  const isUber = useMemo(() => !!ability?.can('manage', 'All'), [ability])

  const can = (action, subject) => {
    return !!ability?.can(action, subject)
  }

  const canAnyOrAll = (abilityArray, pessimistic = false) => {
    if (!Array.isArray(abilityArray) || abilityArray.length === 0) return false
    if (!ability) return false
    return pessimistic
      ? abilityArray.every(a => ability.can(a.action, a.subject))
      : abilityArray.some(a => ability.can(a.action, a.subject))
  }

  const canExecuteAction = (action, ignoreUber = false) => {
    try {
      if (!ignoreUber && isUber) return true
      if (!action || (!action?.perms && !action?.reqperms)) return true
      const abilityArray = action?.perms ?? action?.reqperms
      return canAnyOrAll(abilityArray, action?.pessimistic)
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error in canExecuteAction:', err)
      return false
    }
  }

  // Auth flows
  const signUp = async ({ username, password, attributes = {}, autoSignIn = true }) => {
    try {
      return await amplifySignUp({ username, password, options: { userAttributes: attributes, autoSignIn } })
    } catch (err) {
      // Don't log errors that will be handled by the calling component
      if (err?.name !== 'UsernameExistsException') {
        console.error('useSecurity.signUp error:', err)
      }
      throw err
    }
  }

  const confirmSignUp = async ({ username, code }) => {
    try {
      return await amplifyConfirmSignUp({ username, confirmationCode: code })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('useSecurity.confirmSignUp error:', err)
      throw err
    }
  }

  const resendSignUpCode = async username => {
    try {
      return await amplifyResendSignUpCode({ username })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('useSecurity.resendSignUpCode error:', err)
      throw err
    }
  }

  const forgotPassword = async username => {
    try {
      return await amplifyResetPassword({ username })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('useSecurity.forgotPassword error:', err)
      throw err
    }
  }

  const confirmForgotPassword = async ({ username, code, newPassword }) => {
    try {
      return await amplifyConfirmResetPassword({ username, newPassword, confirmationCode: code })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('useSecurity.confirmForgotPassword error:', err)
      throw err
    }
  }

  const completeRegistration = async params => {
    try {
      return await gqlCompleteRegistration(params)
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('useSecurity.completeRegistration error:', err)
      throw err
    }
  }

  return {
    // Redux-backed state
    user,
    abilitiesArray,
    securityStore,
    can,
    canAnyOrAll,
    canExecuteAction,
    isUber,
    signUp,
    confirmSignUp,
    resendSignUpCode,
    forgotPassword,
    confirmForgotPassword,
    completeRegistration
  }
}

export default useSecurity
