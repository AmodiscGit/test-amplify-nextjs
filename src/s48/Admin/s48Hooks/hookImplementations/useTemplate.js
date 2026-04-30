import { useEffect } from 'react'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { useObjectAndMeta } from 'src/s48/Hooks/useObjectAndMeta'

import { renderObjectTemplate } from 'src/s48/Store/slices/objects'

export const useTemplate = id => {
  const dispatch = useDispatch()
  const { formObject, metaData } = useObjectAndMeta(id)
  const template = useSelector(state => state.objects.objectTemplates[id], shallowEqual)

  useEffect(() => {
    if (formObject && metaData) {
      dispatch(renderObjectTemplate({ formObject, metaData }))
    }
  }, [formObject, metaData])

  return { template }
}
