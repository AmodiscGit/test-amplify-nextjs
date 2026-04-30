import { useEffect, useRef } from 'react'

// Debounces apply() when value changes and it's valid + edited.
// Ensures we don't spam writes while typing; default delay 200ms.
export const useDebouncedAutoApply = ({ value, isValid, isEdited, apply, delay = 200 }) => {
  const timerRef = useRef(null)

  useEffect(() => {
    // Only attempt auto-apply when content is both valid and edited
    if (isValid && isEdited) {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        try {
          apply && apply()
        } catch (e) {
          // swallow to avoid unhandled errors during typing
          // console.error('Auto-apply failed', e)
        }
      }, delay)
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, isValid, isEdited, delay])
}

export default useDebouncedAutoApply
