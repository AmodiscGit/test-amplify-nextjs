/* eslint-disable react-hooks/rules-of-hooks, react-hooks/exhaustive-deps */
//import { useEffect } from 'react'
//import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { useNamespaceList } from './useLists'
//import { loadByNameSpaceList } from 'src/s48/Admin/s48Store/lists'

export const useListByNameSpace = ({ nameSpace, name, forceLoad, asRef, stateOnly, extension }) => {
  if (!nameSpace) {
    console.warn('######################## useListByNameSpace: missing nameSpace')
    return null
  } else {
    console.log(`######################## useListByNameSpace: ${nameSpace}`)

    const list = useNamespaceList({
      namespace: nameSpace,
      name,
      loadMode: forceLoad ? 'force' : stateOnly ? 'state' : 'auto',
      asRef,
      itemExtension: extension
    })
    return list
  }
}
