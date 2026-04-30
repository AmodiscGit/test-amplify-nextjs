import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { setWindowInstanceProperty, clearWindowInstanceProperty } from 'src/s48/Store/slices/global'

/**
 * Custom hook to manage window instance properties.
 *
 * @param {string} winId - The window instance ID.
 * @param {string} key - The property key.
 * @param {any} [defaultValue] - The default value to return if the property is null.
 * @returns {object} - An object containing the property, setProperty, and clearProperty functions.
 *
 * @example
 * const { property, setProperty, clearProperty } = useWindowInstanceProperty('win1', 'title', 'Default Title');
 *
 * // Set the property value
 * setProperty('New Title');
 *
 * // Clear the property value
 * clearProperty();
 */
const useWindowInstanceProperty = (winId, key, defaultValue = null) => {
  const dispatch = useDispatch()

  const property = useSelector(state => {
    return state.global.windowProperties?.[winId]?.[key] ?? defaultValue
  })

  const setProperty = useCallback(
    data => {
      dispatch(setWindowInstanceProperty({ winId, key, data }))
    },
    [dispatch, winId, key]
  )

  const clearProperty = useCallback(() => {
    dispatch(clearWindowInstanceProperty({ winId, key }))
  }, [dispatch, winId, key])

  return { property, setProperty, clearProperty }
}

export default useWindowInstanceProperty
