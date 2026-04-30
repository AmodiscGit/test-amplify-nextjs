import React from 'react'
import { Box, Stack, Typography, Tooltip } from '@mui/material'
import { alpha } from '@mui/material/styles'
import Icon from 'src/@core/components/icon'
import ListCountBadge from '../../s48Components/ListCountBadge'
import ColumnItem from './ColumnItem'

const paletteKeys = new Set(['primary', 'secondary', 'error', 'warning', 'info', 'success', 'default'])

const ColumnPanel = ({
  title,
  icon,
  items,
  sortKey,
  count,
  loading,
  headerColor,
  disableAutoCollapse,
  renderItem,
  autoCollapseState
}) => {
  const sorted = React.useMemo(() => {
    if (!Array.isArray(items)) return []
    if (!sortKey) return items
    try {
      return [...items].sort((a, b) => {
        const av = a?.[sortKey] ?? a?.props?.find?.(p => p?.key === sortKey)?.value
        const bv = b?.[sortKey] ?? b?.props?.find?.(p => p?.key === sortKey)?.value
        if (av == null && bv == null) return 0
        if (av == null) return 1
        if (bv == null) return -1
        return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' })
      })
    } catch (e) {
      return items
    }
  }, [items, sortKey])

  const usePalette = headerColor && paletteKeys.has(String(headerColor))
  const headerBg = usePalette
    ? headerColor === 'default'
      ? 'background.paper'
      : `${headerColor}.main`
    : headerColor || 'primary.main'
  const headerFg = usePalette
    ? headerColor === 'default'
      ? 'text.primary'
      : `${headerColor}.contrastText`
    : 'common.white'

  const [collapsed, setCollapsed] = React.useState(() => {
    if (autoCollapseState === 'collapse') {
      return true
    }
    return !disableAutoCollapse && (Number(count) || 0) === 0
  })
  const prevCountRef = React.useRef(Number(count) || 0)
  const prevAutoState = React.useRef(autoCollapseState)
  React.useEffect(() => {
    if (autoCollapseState === 'collapse') {
      if (!collapsed) {
        setCollapsed(true)
      }
      prevCountRef.current = Number(count) || 0
    } else {
      if (prevAutoState.current === 'collapse' && autoCollapseState == null) {
        setCollapsed(false)
      }
      if (autoCollapseState == null) {
        const n = Number(count) || 0
        const prev = prevCountRef.current
        if (!disableAutoCollapse && n === 0) {
          setCollapsed(true)
        } else if (prev === 0 && n > 0) {
          setCollapsed(false)
        }
        prevCountRef.current = n
      } else {
        prevCountRef.current = Number(count) || 0
      }
    }
    prevAutoState.current = autoCollapseState
  }, [autoCollapseState, collapsed, count, disableAutoCollapse])

  const collapsedWidth = 64
  const handleToggle = () => {
    if (autoCollapseState === 'collapse') {
      return
    }
    setCollapsed(c => !c)
  }
  const isEmpty = (Number(count) || 0) === 0

  const renderNode = (item, options) => {
    if (typeof renderItem === 'function') {
      return renderItem(item, options)
    }
    return <ColumnItem item={item} compact={options?.compact} />
  }

  return (
    <Stack
      spacing={1.5}
      sx={{
        minWidth: collapsed ? collapsedWidth : 280,
        width: collapsed ? collapsedWidth : 320,
        flexShrink: 0,
        height: '100%',
        minHeight: 0,
        transition: theme =>
          theme.transitions.create(['min-width', 'width'], {
            duration: theme.transitions.duration.shortest,
            easing: theme.transitions.easing.easeInOut
          }),
        willChange: 'width'
      }}
    >
      {collapsed ? (
        <>
          <Tooltip title={`${title} (${Number(count) || 0})`} placement='top'>
            <Stack
              onClick={handleToggle}
              role='button'
              tabIndex={0}
              direction='row'
              alignItems='center'
              justifyContent='space-between'
              spacing={0.5}
              sx={{
                px: 0.75,
                py: 0.75,
                height: 41,
                boxSizing: 'border-box',
                backgroundColor: headerBg,
                color: headerFg,
                borderRadius: 1,
                cursor: 'pointer',
                transition: theme =>
                  theme.transitions.create(['background-color', 'color'], {
                    duration: theme.transitions.duration.shortest
                  })
              }}
            >
              {icon ? <Icon icon={icon} fontSize='1.4rem' sx={{ color: headerFg }} /> : null}
              <ListCountBadge
                count={Number.isFinite(count) ? count : sorted?.length ?? 0}
                loading={!!loading}
                badgeColor='secondary'
                badgeColorZero='default'
                max={999}
                pulseOnSearch
                inline
              />
            </Stack>
          </Tooltip>
          {Array.isArray(sorted) && sorted.length > 0 ? (
            <Stack
              spacing={1}
              sx={{
                height: theme => `calc(100% - 41px - ${theme.spacing(1.5)})`,
                minHeight: 0,
                overflowY: 'auto'
              }}
            >
              {sorted.map((item, idx) => (
                <React.Fragment key={item?.obId + ':' + (item?.vid || '') || item?.tid || item?.id || `compact-${idx}`}>
                  {renderNode(item, { compact: true })}
                </React.Fragment>
              ))}
            </Stack>
          ) : (
            <Stack
              sx={{
                height: theme => `calc(100% - 41px - ${theme.spacing(1.5)})`,
                backgroundColor: theme => alpha(theme.palette.grey[500], 0.06),
                borderBottomLeftRadius: theme => theme.shape.borderRadius,
                borderBottomRightRadius: theme => theme.shape.borderRadius,
                borderTopLeftRadius: 0,
                borderTopRightRadius: 0
              }}
            />
          )}
        </>
      ) : (
        <>
          <Stack
            direction='row'
            alignItems='center'
            spacing={1}
            onClick={handleToggle}
            sx={{
              px: 1,
              py: 0.75,
              height: 41,
              boxSizing: 'border-box',
              backgroundColor: headerBg,
              color: headerFg,
              borderRadius: 1,
              transition: theme =>
                theme.transitions.create(['background-color', 'color'], {
                  duration: theme.transitions.duration.shortest
                })
            }}
          >
            {icon ? <Icon icon={icon} fontSize='1.4rem' sx={{ color: headerFg }} /> : null}
            <Typography variant='subtitle1' sx={{ color: headerFg }}>
              {title}
            </Typography>
            <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
              <ListCountBadge
                count={Number.isFinite(count) ? count : sorted?.length ?? 0}
                loading={!!loading}
                badgeColor='secondary'
                badgeColorZero='default'
                max={999}
                pulseOnSearch
                inline
              />
            </Box>
          </Stack>
          <Stack
            spacing={1}
            sx={{
              height: theme => `calc(100% - 41px - ${theme.spacing(1.5)})`,
              minHeight: 0,
              overflowY: 'auto',
              ...(isEmpty
                ? {
                    backgroundColor: theme => alpha(theme.palette.grey[500], 0.06),
                    borderBottomLeftRadius: theme => theme.shape.borderRadius,
                    borderBottomRightRadius: theme => theme.shape.borderRadius,
                    borderTopLeftRadius: 0,
                    borderTopRightRadius: 0
                  }
                : {})
            }}
          >
            {sorted.map((item, idx) => (
              <React.Fragment key={item?.obId + ':' + (item?.vid || '') || item?.tid || item?.id || `item-${idx}`}>
                {renderNode(item, { compact: false })}
              </React.Fragment>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  )
}

export default ColumnPanel
