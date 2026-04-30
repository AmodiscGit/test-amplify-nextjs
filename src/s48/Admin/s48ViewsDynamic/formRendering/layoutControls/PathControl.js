import React from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Link from '@mui/material/Link'
import { usePath } from 'src/s48/Admin/s48Hooks/hookImplementations/usePath'
import { useWindowManager } from 'src/s48/Admin/s48Hooks/appHooks'
import { useObject } from 'src/s48/Hooks/useObject'

/**
 * PathControl
 * Renders an object ancestry path using usePath.
 *
 * prop options:
 * - separator: string or ReactNode used between links (default: '/')
 * - stopNameSpace: base namespace to treat as root (string)
 * - showLeaf: boolean to include the leaf object in the path (default: true)
 * - labelKey: property name to display for each object (default: 'objName')
 * - maxDepth: number (default: 10)
 * - size: 'small' | 'medium' | 'large' (default: 'medium')
 */
const PathControl = props => {
  const { formObject: formObjectProp, prop, obId: explicitObId } = props

  const separator = prop?.separator ?? null // use Breadcrumbs default icon when null
  const stopNameSpace = prop?.stopNameSpace ?? prop?.rootNameSpace ?? null
  const showLeaf = prop?.showLeaf !== false
  const labelKey = prop?.labelKey ?? 'objName'
  const maxDepth = Number.isFinite(prop?.maxDepth) ? prop.maxDepth : 10
  const size = typeof prop?.size === 'string' ? prop.size.toLowerCase() : 'medium'

  const sizeMap = {
    small: { fontSize: '0.75rem', py: 0.25, sepMx: 1.0 },
    medium: { fontSize: '0.875rem', py: 0.5, sepMx: 1.25 },
    large: { fontSize: '1rem', py: 0.75, sepMx: 1.5 }
  }
  const sz = sizeMap[size] || sizeMap.medium

  // Allow explicit obId prop; if provided, resolve a formObject via useObject; else use passed formObject
  const resolvedFormObject = explicitObId ? useObject(explicitObId) : formObjectProp
  const startId = resolvedFormObject?.obId
  const path = usePath(startId, stopNameSpace, maxDepth)
  const { openWindow } = useWindowManager()

  const handleClick = (event, obId) => {
    event.preventDefault()
    try {
      if (obId) openWindow(obId)
    } catch (err) {
      console.warn('[PathControl] openWindow failed for obId', obId, err)
    }
  }

  // Build display list; optionally hide the leaf item
  const displayIds = React.useMemo(() => {
    if (!path?.ids) return []
    if (showLeaf) return path.ids
    return path.ids.slice(0, -1)
  }, [path?.ids, showLeaf])

  const crumbs = displayIds.map((obId, idx) => {
    const obj = path.objects[path.ids.indexOf(obId)]
    const label = obj?.[labelKey] ?? obj?.objName ?? obId
    const isLast = idx === displayIds.length - 1
    // If showing leaf and this is the last item, render as plain text (no link)
    if (showLeaf && isLast) {
      // Render as non-clickable but styled like a link for visual consistency
      return (
        <Link
          key={obId}
          component='span'
          color='inherit'
          underline='none'
          aria-current='page'
          sx={{ fontSize: sz.fontSize, cursor: 'default' }}
        >
          {label}
        </Link>
      )
    }
    return (
      <Link
        key={obId}
        color='inherit'
        href='#'
        onClick={e => handleClick(e, obId)}
        underline='hover'
        sx={{ fontSize: sz.fontSize }}
      >
        {label}
      </Link>
    )
  })

  // If path not loaded yet, render a minimal placeholder
  if (!path || displayIds.length === 0) {
    return null
  }

  return (
    <Box sx={{ width: '100%', py: sz.py }}>
      <Breadcrumbs
        separator={separator ?? '›'}
        aria-label='breadcrumb'
        sx={{
          '& .MuiBreadcrumbs-separator': {
            mx: sz.sepMx,
            fontSize: `calc(${sz.fontSize} * 1.15)`,
            color: 'text.primary',
            fontWeight: 700
          }
        }}
      >
        {crumbs}
      </Breadcrumbs>
    </Box>
  )
}

export default PathControl
