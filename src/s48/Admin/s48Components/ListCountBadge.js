/*
  Reusable list count badge that:
  - Reads filtered count from useLists when listParams are provided (or uses a direct count prop)
  - Pulses when global search is active
  - Keeps visual position stable (fixed anchor box + consistent base styles)
*/
import React, { useMemo } from 'react'
import Badge from '@mui/material/Badge'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { useLists, useGlobal } from '../s48Hooks/appHooks'

const paletteColors = new Set(['default', 'primary', 'secondary', 'error', 'info', 'success', 'warning'])

const ListCountBadge = ({
  listParams,
  count,
  loading,
  // color keeps backward compatibility; badgeColor/badgeColorZero allow dynamic selection based on count
  color = 'primary',
  badgeColor,
  badgeColorZero,
  max = 999,
  offsetY = 7.5,
  anchorSize = 10,
  pulseOnSearch = true,
  show = true,
  inline = false
}) => {
  if (!show) return null

  // Prefer direct count/loading when provided, else read from useLists
  const listData = !Number.isFinite(count) && listParams ? useLists(listParams) : undefined
  const computedCount = useMemo(() => {
    if (Number.isFinite(count)) return count
    if (Number.isFinite(listData?.count)) return listData.count
    if (Array.isArray(listData?.objects)) return listData.objects.length
    return 0
  }, [count, listData?.count, listData?.objects])

  const isLoading = useMemo(() => {
    if (typeof loading === 'boolean') return loading
    if (listData) return listData?.loading === true || listData?.loaded !== true
    return false
  }, [loading, listData])

  const { globalSearchValue } = useGlobal()
  const searchActive = pulseOnSearch && typeof globalSearchValue === 'string' && globalSearchValue.trim().length > 0

  // Determine color: prefer explicit badgeColor / badgeColorZero when provided
  const effectiveColorInput =
    typeof badgeColor !== 'undefined' || typeof badgeColorZero !== 'undefined'
      ? computedCount === 0 && typeof badgeColorZero !== 'undefined'
        ? badgeColorZero
        : badgeColor ?? color
      : color

  const usePalette = effectiveColorInput && paletteColors.has(String(effectiveColorInput))
  const muiColor = usePalette ? effectiveColorInput : 'primary'
  const customBgColor = !usePalette && effectiveColorInput ? effectiveColorInput : undefined

  return (
    <Badge
      badgeContent={
        isLoading ? <CircularProgress size={10} thickness={4} sx={{ color: 'common.white' }} /> : computedCount
      }
      color={muiColor}
      max={max}
      sx={{
        '& .MuiBadge-badge': {
          position: inline ? 'static' : 'relative',
          overflow: 'visible',
          transform: inline ? 'none' : `translate(50%, calc(-50% + ${offsetY}px))`,
          ...(customBgColor ? { bgcolor: customBgColor } : {}),
          ...(searchActive
            ? { animation: 's48Pulse 1.6s ease-in-out infinite', opacity: 0.9, willChange: 'opacity' }
            : {})
        },
        '& .MuiBadge-badge::after': searchActive
          ? {
              content: '""',
              position: 'absolute',
              inset: 0,
              borderRadius: '9999px',
              pointerEvents: 'none',
              zIndex: -1,
              backgroundColor: 'currentColor',
              animation: 's48PulseHalo 1.6s ease-in-out infinite'
            }
          : undefined,
        '@keyframes s48Pulse': {
          '0%': { opacity: 0.35 },
          '50%': { opacity: 1 },
          '100%': { opacity: 0.35 }
        },
        '@keyframes s48PulseHalo': {
          '0%': { opacity: 0.25, transform: 'scale(0.96)' },
          '50%': { opacity: 0, transform: 'scale(1.06)' },
          '100%': { opacity: 0.25, transform: 'scale(0.96)' }
        }
      }}
    >
      {/* fixed anchor so position is stable */}
      <Box sx={{ width: inline ? 0 : anchorSize, height: inline ? 0 : anchorSize }} />
    </Badge>
  )
}

export default ListCountBadge
