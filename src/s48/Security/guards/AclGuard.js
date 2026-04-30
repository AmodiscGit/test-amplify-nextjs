// ** React Imports
import { useState, useRef, useEffect } from 'react'
// ** Next Import
import { useRouter } from 'next/router'
// ** Context Imports
import { AbilityContext } from 'src/s48/Security/AbilityContext'
// ** Component Import
import S48NotAuthorized from 'src/s48ReactComponents/S48NotAuthorized'
import Spinner from 'src/@core/components/spinner'
// ** Hooks
import { useAuth } from 'src/s48/Hooks/useAuth'
import chalk from 'chalk'

const AclGuard = props => {
  const { aclAbilities, children, guestGuard = false, authGuard = true } = props
  const auth = useAuth()
  const router = useRouter()
  const [ability] = useState(null)
  const lastLoggedRef = useRef(null)

  // Show loading spinner while auth is still initializing
  if (auth.loading) {
    return (
      <>
        <Spinner />
      </>
    )
  }

  if (auth.user && auth.loading === true && !auth.ability) {
    return (
      <>
        Loading your landing page...
        <Spinner />
      </>
    )
  }

  if (auth.user && !auth.ability) {
    if (router.route === '/') {
      console.log(chalk.bgGreenBright("ACLGUARD: if (auth.user && !ability) if (router.route === '/')..."))
      console.log(chalk.bgGreenBright('ACLGUARD: THIS IS A HOLD UNTIL ability is defined'))
      return (
        <>
          <Spinner />
        </>
      )
    }
  }

  if (guestGuard || router.route === '/404' || router.route === '/500' || !authGuard) {
    if (auth.user && auth.ability) {
      return <AbilityContext.Provider value={auth.ability}>{children}</AbilityContext.Provider>
    } else {
      return <>{children}</>
    }
  }

  const action = aclAbilities.action

  // Build a list of additional abilities that can grant app access
  const envExtra = []
  if (process.env.APP_ACCESS_ABILITY) envExtra.push(process.env.APP_ACCESS_ABILITY)
  if (process.env.APP_ACCESS_ABILITIES) {
    envExtra.push(
      ...String(process.env.APP_ACCESS_ABILITIES)
        .split(',')
        .map(s => s && s.trim())
        .filter(Boolean)
    )
  }
  // Remove appConfig dependency for now
  const configuredAbilities = []
  const extraGrantAbilities = [...configuredAbilities, ...envExtra].filter(Boolean)

  // Only log once per unique state to prevent spam
  const currentStateKey = JSON.stringify({
    hasUser: !!auth.user,
    hasAbility: !!auth.ability,
    loading: auth.loading,
    route: router.route,
    extraGrantAbilities: extraGrantAbilities.sort()
  })

  useEffect(() => {
    if (lastLoggedRef.current !== currentStateKey && auth.ability && extraGrantAbilities.length > 0) {
      lastLoggedRef.current = currentStateKey
      
      // console.log('ACLGUARD: Environment variables:', {
      //   APP_ACCESS_ABILITY: process.env.APP_ACCESS_ABILITY,
      //   APP_ACCESS_ABILITIES: process.env.APP_ACCESS_ABILITIES,
      //   extraGrantAbilities
      // })
      
      console.log('ACLGUARD: User abilities from auth.ability:', auth.ability?.rules || 'No ability rules found')

      // Check abilities once
      extraGrantAbilities.forEach(ab => {
        try {
          if (!ab) return
          const [act, subj] = String(ab).split(':')
          const canDo = auth.ability?.can?.(act, subj)
          console.log('ACLGUARD: Can user do', act, 'on', subj, '?', canDo)
        } catch (e) {
          console.error('ACLGUARD: Error checking ability:', ab, e)
        }
      })
    }
  }, [currentStateKey, auth.ability, auth.user])

  // Helper to evaluate any extra ability
  const hasAnyExtraAbility = extraGrantAbilities.some(ab => {
    try {
      if (!ab) return false
      // Support formats like 'read:App' or 'manage:All' or just 'read'
      const [act, subj] = String(ab).split(':')
      const canDo = auth.ability?.can?.(act, subj)
      if (act && subj) return canDo
      if (act) {
        const canDoWildcard = auth.ability?.can?.(act, '*')
        return canDoWildcard
      }
      return false
    } catch (e) {
      // Don't log errors repeatedly
      return false
    }
  })

  if (
    auth.ability &&
    auth.user &&
    (auth.ability.can(action, aclAbilities.subject) ||
      auth.ability.can(action, '*') ||
      auth.ability.can('manage', 'All') ||
      hasAnyExtraAbility)
  ) {
    if (router.route === '/') {
      return (
        <>
          <Spinner />
        </>
      )
    }
    return <AbilityContext.Provider value={auth.ability}>{children}</AbilityContext.Provider>
  }

  // If we're still loading auth state, show spinner instead of error
  if (auth.loading || !auth.user || !auth.ability) {
    return (
      <>
        <Spinner />
      </>
    )
  }

  const primaryAbility = `${aclAbilities.action}:${aclAbilities.subject}`
  const needMsg = extraGrantAbilities.length ? `${primaryAbility} or one of [${extraGrantAbilities.join(', ')}]` : primaryAbility
  console.log(
    chalk.bgRedBright(`ACLGUARD:  you do not have the appropriate ability to use the app. You need ${needMsg}`)
  )

  // Show not authorized component which will handle logout and redirect
  return <S48NotAuthorized delaySeconds={3} />
}

export default AclGuard
