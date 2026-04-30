//ADMIN HOOK
import { useMemo } from 'react'
import { useNamespaceList } from 'src/s48/Admin/s48Hooks/appHooks'
import { dashNav } from 'src/s48/Admin/s48MainNav/DashNav'
import { myStuffNav } from 'src/s48/Admin/s48MainNav/MyStuffNav'
import { devNav } from 'src/s48/Admin/s48MainNav/DevNav'

export const useMainNav = () => {
  const moduleList = useNamespaceList({ namespace: 'S48.SYS.MODULE' })

  const validateAndFormatPath = inputPath => {
    const parts = inputPath.split('/').filter(Boolean)
    const formattedPath = '/' + parts.join('/')
    return formattedPath.toLowerCase()
  }

  const toTitleCase = str => {
    return str.replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase())
  }

  // Compute the navigation dynamically using useMemo
  const mainNav = useMemo(() => {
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

    if (!moduleList || moduleList.objects.length === 0) {
      return filterVisible([...dashNav, ...myStuffNav, ...devNav]) // Return static nav if no modules are available
    }

    const getModuleDynamicNav = moduleObjects => {
      const moduleNav = []
      moduleObjects.forEach(obj => {
        if (obj?.disabled !== 'true') {
          moduleNav.push({
            title: obj?.modulenavname ?? obj?.modulename,
            icon: obj.moduleicon,
            path: validateAndFormatPath(obj.siloA),
            groupname: obj?.groupname ?? null, // optional, to group modules in the nav
            groupIcon: obj?.groupicon ?? 'oui:token-module', // icon for the section header, if provided
            groupPosition: obj?.groupposition, // number for sorting the header section
            position: obj?.position // optional, to sort modules within the group
          })
        }
      })
      return moduleNav
    }

    const moduleNav = getModuleDynamicNav(moduleList.objects)
    return filterVisible([...dashNav, ...myStuffNav, ...moduleNav, ...devNav])
  }, [moduleList?.objects])

  return mainNav
}
