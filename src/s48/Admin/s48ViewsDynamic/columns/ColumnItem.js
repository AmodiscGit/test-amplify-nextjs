import React from 'react'
import { Box, Paper, Typography } from '@mui/material'
import { useMetaData, useWindowManager } from '../../s48Hooks/appHooks'
import Icon from 'src/@core/components/icon'
import WindowThumbIconButton from '../windows/WindowThumbIconButton'
import ListCountBadge from '../../s48Components/ListCountBadge'

const ColumnItem = ({
  item,
  compact = false,
  onClick,
  allowOpen = true,
  selected = false,
  selectionColor = 'primary.main',
  childCount,
  childLoading,
  onRollover
}) => {
  // Track hover/focus so we only render the child count badge on rollover
  const [isRollover, setIsRollover] = React.useState(false)
  const rolloverCalledRef = React.useRef(false)

  const meta = useMetaData(item?.nameSpace || item?.metaData?.nameSpace)
  const { openWindow } = useWindowManager()

  const targetId = item?.obId || item?.nodeId || item?.wfId || null
  const canOpen = typeof targetId === 'string' && targetId.length > 0

  const iconFromProps = item?.props?.find?.(p => p?.key === 'icon')?.value
  const iconKey = item?.icon || item?.metaData?.icon || iconFromProps || meta?.icon

  const infoColorFromProps = item?.props?.find?.(p => {
    const k = p?.key
    return k === 'infoColor' || k === 'infocolor'
  })?.value
  const baseColor =
    item?.metaData?.infoColor ||
    item?.infoColor ||
    infoColorFromProps ||
    meta?.infoColor ||
    item?.metaData?.color ||
    item?.color ||
    item?.props?.find?.(p => p?.key === 'color')?.value

  const paletteKeys = new Set(['primary', 'secondary', 'error', 'warning', 'info', 'success', 'default'])
  const color = paletteKeys.has(String(baseColor))
    ? baseColor === 'default'
      ? 'divider'
      : `${baseColor}.main`
    : baseColor

  const objName = item?.objName || item?.name || item?.props?.find?.(p => p?.key === 'objName')?.value

  // Show badge whenever data is loading or available; rollover only triggers query
  const showChildBadge = !compact && (childLoading || Number.isFinite(childCount))

  React.useEffect(() => {
    if (isRollover && !rolloverCalledRef.current) {
      rolloverCalledRef.current = true
      if (typeof onRollover === 'function') {
        try {
          onRollover(item)
        } catch (e) {
          // no-op
        }
      }
    }
  }, [isRollover, onRollover, item])

  const handleInvoke = event => {
    if (typeof onClick === 'function') {
      onClick(item, event)
      if (event?.defaultPrevented) return
    }
    if (allowOpen && canOpen) openWindow(targetId)
  }

  const actionable = typeof onClick === 'function' || (allowOpen && canOpen)

  const handleKeyDown = e => {
    if (!actionable) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (typeof onClick === 'function') {
        onClick(item, e)
        if (e.defaultPrevented) return
      }
      if (allowOpen && canOpen) openWindow(targetId)
    }
  }

  return (
    <Paper
      variant='outlined'
      sx={{
        p: compact ? 0.5 : 1,
        display: 'flex',
        alignItems: 'center',
        gap: compact ? 0.5 : 1,
        minHeight: 40,
        cursor: canOpen || typeof onClick === 'function' ? 'pointer' : 'default',
        transition: 'background-color 0.15s ease, box-shadow 0.15s ease, transform 0.08s ease',
        ...(canOpen
          ? {
              '&:hover': {
                bgcolor: 'action.hover',
                boxShadow: compact ? 0 : 2,
                transform: compact ? 'none' : 'translateY(-1px)'
              }
            }
          : {}),
        ...(selected
          ? {
              borderColor: selectionColor,
              boxShadow: theme => theme.shadows[3],
              bgcolor: theme => theme.palette.action.selected
            }
          : {}),
        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: 2
        }
      }}
      onClick={handleInvoke}
      onMouseEnter={() => setIsRollover(true)}
      onMouseLeave={() => setIsRollover(false)}
      onFocus={() => setIsRollover(true)}
      onBlur={() => setIsRollover(false)}
      role={actionable ? 'button' : undefined}
      tabIndex={actionable ? 0 : -1}
      onKeyDown={handleKeyDown}
    >
      <Box sx={{ width: 4, bgcolor: color || 'divider', borderRadius: 1, alignSelf: 'stretch', flexShrink: 0 }} />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: compact ? 0.5 : 1, flex: 1, minWidth: 0 }}>
        {iconKey ? (
          <Box
            sx={{
              position: 'relative',
              width: compact ? 18 : 22,
              height: compact ? 18 : 22,
              display: 'inline-flex',
              alignItems: 'center'
            }}
          >
            <Icon icon={iconKey} fontSize={compact ? '18px' : '22px'} />
            {item?.obId ? (
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  '& .MuiIconButton-root': {
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    m: 0,
                    p: 0,
                    opacity: 0,
                    color: 'transparent',
                    bgcolor: 'transparent',
                    '&:hover': { bgcolor: 'transparent', opacity: 0 },
                    '& > *': { display: 'none' }
                  }
                }}
              >
                <WindowThumbIconButton obj={item} />
              </Box>
            ) : null}
          </Box>
        ) : null}
        {compact ? null : (
          <Typography variant='body2' noWrap title={objName} sx={{ flex: 1 }}>
            {objName}
          </Typography>
        )}
      </Box>
      {showChildBadge ? (
        <Box sx={{ pl: compact ? 0 : 0.5, flexShrink: 0 }}>
          <ListCountBadge
            count={Number.isFinite(childCount) ? childCount : 0}
            loading={childLoading === true}
            badgeColor='primary'
            badgeColorZero='default'
            max={999}
            inline
          />
        </Box>
      ) : null}
    </Paper>
  )
}

export default ColumnItem
