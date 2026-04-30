import React from 'react'
import { useLists } from 'src/s48/Hooks/useLists'
import { useObject } from 'src/s48/Hooks/useObject'

// Framework-level hook for working with S48 link objects
// - Always calls useLists at the top level (uses listType: 'none' when obId is null)
// - Exposes helpers to query and create link objects
export const useLinks = (params = {}) => {
  const { direction = 'parents', obId = null, reason = null } = params

  const { createObject } = useObject()
  const _listType = direction === 'parents' ? 'siloCLists' : 'siloALists'

  // Always invoke hooks at the top level. If obId is not provided, pass a no-op listType.
  const allLinks = useLists(
    obId == null
      ? { listType: 'none' }
      : {
          listType: _listType,
          nameSpace: 'S48.SYS.LINK',
          primaryKey: obId,
          siloNameSpace: 'S48.SYS.LINK',
          siloValue: obId,
          callerDebug: 'LinkControl',
          stateOnly: false
        }
  )

  React.useEffect(() => {
    // console.log(`useLinks allLinks`, allLinks)
  }, [allLinks])

  // Use useMemo for computed values that depend on the hook result
  const filteredLinks = React.useMemo(() => {
    if (!reason) return allLinks?.objects || []
    return allLinks?.objects?.filter(item => item.obId.indexOf(`||${reason}||`) > -1) || []
  }, [allLinks?.objects, reason])

  const getFilteredLinks = React.useCallback(
    reasonIn => {
      if (allLinks?.objects?.length) {
        return allLinks.objects.filter(item => item.obId.indexOf(`||${reasonIn}||`) > -1)
      }
      return []
    },
    [allLinks?.objects]
  )

  const newLinkObject = React.useCallback(
    async ({ objA, objB, reason, direction }) => {
      const parentObj = direction === 'parents' ? objB : objA
      const childObj = direction === 'parents' ? objA : objB

      const newLink = await createObject({
        obId: `${parentObj.obId}||${reason}||${childObj.obId}`,
        parentId: parentObj.obId,
        nameSpace: 'S48.SYS.LINK',
        name: `${parentObj.objName} - ${childObj.objName}`,
        siloA: parentObj.obId,
        siloB: `${parentObj.obId}||${reason}`,
        siloC: childObj.obId,
        siloD: `${childObj.obId}||${reason}`
      })
      return newLink
    },
    [createObject]
  )

  const removeLink = React.useCallback(linkId => {
    // TODO: implement removal (dispatch or API)
    // console.log('Removing link:', linkId)
  }, [])

  const addLink = React.useCallback(newLink => {
    // TODO: implement add (dispatch or API)
    // console.log('useLink Adding link:', newLink)
  }, [])

  const updateLink = React.useCallback((linkId, updatedData) => {
    // TODO: implement update (dispatch or API)
    // console.log('useLink Updating link:', linkId, updatedData)
  }, [])

  return {
    allLinks,
    filteredLinks,
    getFilteredLinks,
    newLinkObject,
    removeLink,
    addLink,
    updateLink
  }
}
