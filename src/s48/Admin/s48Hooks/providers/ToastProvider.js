import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { styled } from '@mui/material/styles'
import Box from '@mui/material/Box'
import Alert from '@mui/material/Alert'

// Simple toast queue with auto-dismiss
const ToastsContext = createContext({
  toasts: [],
  showToast: (_message, _options) => {},
  clearToasts: () => {}
})

export const useToasts = () => useContext(ToastsContext)

let idSeq = 0

const Viewport = styled(Box)(({ theme }) => ({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  pointerEvents: 'none',
  zIndex: theme.zIndex.appBar + 1
}))

export const ToastViewport = ({ toasts }) => {
  return (
    <Viewport>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          gap: 1,
          width: '100%',
          pl: 0,
          pr: 2,
          // Position toasts more towards the left/title area but allow width
          alignItems: 'flex-start'
        }}
      >
        {toasts.map(t => (
          <Alert
            key={t.id}
            variant='filled'
            severity={t.severity || 'info'}
            icon={t.icon || undefined}
            sx={{
              pointerEvents: 'auto',
              px: 2,
              py: 1,
              m: 0,
              maxWidth: 'min(900px, 90%)',
              borderRadius: 1,
              // Ensure fully opaque background; filled variant provides solid bg
              opacity: 1
            }}
          >
            {t.message}
          </Alert>
        ))}
      </Box>
    </Viewport>
  )
}

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([])
  const timersRef = useRef(new Map())

  const remove = useCallback(id => {
    setToasts(prev => prev.filter(t => t.id !== id))
    const tm = timersRef.current.get(id)
    if (tm) clearTimeout(tm)
    timersRef.current.delete(id)
  }, [])

  const showToast = useCallback(
    (message, opts = {}) => {
      const id = ++idSeq

      const toast = {
        id,
        message,
        duration: opts.duration ?? 3000,
        color: opts.color, // 'info' | 'success' | 'warning' | 'error'
        severity: opts.severity, // maps to MUI Alert severity
        icon: opts.icon
      }
      setToasts(prev => [...prev, toast])
      const tm = setTimeout(() => remove(id), toast.duration)
      timersRef.current.set(id, tm)
      return id
    },
    [remove]
  )

  const clearToasts = useCallback(() => {
    timersRef.current.forEach(t => clearTimeout(t))
    timersRef.current.clear()
    setToasts([])
  }, [])

  const value = useMemo(() => ({ toasts, showToast, clearToasts }), [toasts, showToast, clearToasts])

  return <ToastsContext.Provider value={value}>{children}</ToastsContext.Provider>
}

export const ToastHost = () => {
  const { toasts } = useToasts()
  return <ToastViewport toasts={toasts} />
}
