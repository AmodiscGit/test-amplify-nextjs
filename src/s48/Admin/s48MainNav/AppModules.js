/**
 * @deprecated Do not use this module in new code.
 * - Prefer the reactive hook `useMainNav` in `s48Hooks/hookImplementations/useMainNav.js`.
 * - This file remains only to avoid breaking legacy imports (e.g., global.getAppNav).
 *
 * What changed:
 * - Removed invalid React hook usage inside an async function.
 * - Implemented a safe, non-hook async builder that fetches modules directly via gqlAPI.
 */

// No React hooks here; this module is used from non-React contexts.
import * as gqlAPI from 'src/s48/Core/s48GQL/gqlAPI'
import { dashNav } from './DashNav'
import { myStuffNav } from './MyStuffNav'
import { devNav } from './DevNav'

const validateAndFormatPath = inputPath => {
  const parts = inputPath.split('/').filter(Boolean)
  const formattedPath = '/' + parts.join('/')
  return formattedPath.toLowerCase()
}

// Helper function to force a string into title case.
const toTitleCase = str => {
  return str.replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase())
}

const getModuleDynamicNav = async moduleList => {
  const moduleNav = []
  try {
    if (moduleList.count < 1) {
      console.error('there are no modules')
    } else {
      moduleList.objects.forEach(obj => {
        // Skip disabled modules
        if (obj?.disabled !== 'true' && obj?.hidden !== 'true') {
          moduleNav.push({
            title: obj?.modulenavname ?? obj?.modulename,
            icon: obj.moduleicon,
            path: validateAndFormatPath(obj.siloA),
            groupname: obj?.groupname ?? null,
            groupIcon: obj?.groupicon ?? 'oui:token-module',
            groupPosition: obj?.groupposition,
            position: obj?.position
          })
        }
      })
    }
  } catch (error) {
    console.error('Error attempting to get dynamic module menu', error.message)
  }
  return moduleNav
}

export const getMainNavigation = async () => {
  // This pathway is deprecated. Prefer useMainNav (hook) for reactive updates.
  if (typeof console !== 'undefined' && console.warn) {
    console.warn(
      '[DEPRECATED] getMainNavigation: Use useMainNav() from s48Hooks/hookImplementations/useMainNav.js instead.'
    )
  }

  try {
    const filterVisible = items => {
      if (!Array.isArray(items)) return []
      return items
        .filter(item => item?.visible !== false)
        .map(item => {
          if (Array.isArray(item?.children)) {
            const children = filterVisible(item.children)
            return { ...item, children }
          }
          return item
        })
    }

    const query = await gqlAPI.gqlAPIListByNameSpaceAndName('S48.SYS.MODULE', '', true)
    const moduleNav = await getModuleDynamicNav({ count: query?.objects?.length || 0, objects: query?.objects || [] })
    // Keep it flat (like useMainNav) to avoid surprises in legacy code paths
    return filterVisible([...dashNav, ...myStuffNav, ...moduleNav, ...devNav])
  } catch (e) {
    console.error('getMainNavigation failed, returning static nav only', e?.message)
    return [...dashNav, ...myStuffNav, ...devNav].filter(item => item?.visible !== false)
  }
}

export default getMainNavigation
