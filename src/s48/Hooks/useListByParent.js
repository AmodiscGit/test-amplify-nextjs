/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
import { useEffect } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { loadByParentList, getListKey } from 'src/s48/Store/slices/lists'

export const useListByParent = ({ parentId, forceLoad, asRef, stateOnly, extension }) => {
  if (!parentId) {
    return null
  } else {
    const dispatch = useDispatch()

    // Lists are keyed using getListKey('parentLists', { parentId, name }) => `${parentId}_${name ?? ''}`
    const listKey = getListKey('parentLists', { parentId })

    const parentLists = useSelector(state => {
      return state.lists.parentLists?.[listKey] || null
    }, shallowEqual)

    useEffect(() => {
      if (parentId && !parentLists && !stateOnly && forceLoad !== true) {
        // No 'name' in hook params; load the default parent list key `${parentId}_`
        dispatch(loadByParentList({ parentId, forceLoad, asRef, extension }))
      }
    }, [dispatch, parentId, forceLoad, asRef, parentLists, stateOnly, extension])

  const proxiedList = new Proxy(parentLists || {}, {
      get(target, prop) {
        if (prop === 'objectsMap') return target._root || {}
    // Values() already returns the map values; no need to index [1]
    if (prop === 'objects') return target._root ? Array.from(target._root.values()) : []
        if (prop === 'count') return target._count || 0
        return target[prop]
      }
    })
    return proxiedList
  }
}
