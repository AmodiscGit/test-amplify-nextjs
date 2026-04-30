/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useMemo } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { fetchMetaData, fetchBlankMetaData } from 'src/s48/Core/s48MetaData/metaDataManager'
import { setMetaData } from 'src/s48/Store/slices/metaData'

// Normalize a namespace that may include ">>" suffix (e.g., "FOO>>BAR")
const normalizeNameSpace = ns => {
  if (!ns || typeof ns !== 'string') return null
  const base = ns.split('>>')[0]
  return base || null
}

// Returns metadata object for a given namespace (or null while loading/missing).
// Caches in Redux at state.metadata.metaData[nameSpace].
export const useMetaData = nameSpace => {
  const dispatch = useDispatch()
  const ns = useMemo(() => normalizeNameSpace(nameSpace), [nameSpace])

  const metaData = useSelector(state => (ns ? state?.metadata?.metaData?.[ns] || null : null), shallowEqual)

  useEffect(() => {
    if (!ns) return
    // Only fetch if not already present
    if (!metaData) {
      ;(async () => {
        try {
          const data = await fetchMetaData(ns)
          if (data) {
            dispatch(setMetaData({ nameSpace: ns, data }))
          } else {
            const blank = fetchBlankMetaData()
            dispatch(setMetaData({ nameSpace: ns, data: blank }))
          }
        } catch (e) {
          console.error('useMetaData: fetch error', e?.message)
          const blank = fetchBlankMetaData()
          dispatch(setMetaData({ nameSpace: ns, data: blank }))
        }
      })()
    }
  }, [ns, metaData, dispatch])

  return metaData || null
}

export default useMetaData
