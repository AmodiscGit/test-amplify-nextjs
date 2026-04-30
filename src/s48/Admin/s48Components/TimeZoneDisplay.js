/**
 * TimeZoneDisplay component.
 *
 * Renders a formatted date/time based on a UTC string with tooltip support showing various time zone conversions.
 * The tooltip displays the local time, a list of additional time zones provided via the `zones` prop, and the original UTC string.
 *
 * Most common time zones to consider:
 * - America/New_York
 * - Europe/London
 * - Asia/Tokyo
 * - Australia/Sydney
 * - Europe/Berlin (Germany)
 * - Europe/Stockholm (Sweden)
 * - Europe/Malta (Malta)
 *
 * @component
 * @example
 * // Example usage:
 * <TimeZoneDisplay
 *   utcString="2023-10-15T12:00:00Z"
 *   zones={[
 *     { label: 'London', tz: 'Europe/London' },
 *     { label: 'New York', tz: 'America/New_York' }
 *   ]}
 *   defaultZone={{ label: 'London', tz: 'Europe/London' }}
 * />
 *
 * @param {Object} props - The component props.
 * @param {string} props.utcString - The UTC date string to be parsed and formatted.
 * @param {Array<Object>} [props.zones=[]] - List of time zones to display in the tooltip.
 * @param {string} props.zones[].label - The display label for the time zone (e.g., 'London', 'New York').
 * @param {string} props.zones[].tz - The IANA time zone identifier (e.g., 'Europe/London', 'America/New_York').
 * @param {Object|null} [props.defaultZone=null] - The default time zone object to use for the primary display.
 * @param {string} [props.variant='caption'] - The Material-UI typography variant to be applied.
 * @param {string} [props.format='dd/MM/yyyy HH:mm'] - Format string to format the date.
 *
 * @returns {JSX.Element} The rendered TimeZoneDisplay component.
 */
import React from 'react'
import { Tooltip, Box, Typography, Stack, Grid } from '@mui/material'
import Icon from 'src/@core/components/icon'
import { formatDateTemplateInTimeZone } from 'src/s48/Utilities/timeUtils'

const TimeZoneDisplay = ({
  utcString,
  zones = [], // Example: [{ label: 'London', tz: 'Europe/London' }, { label: 'New York', tz: 'America/New_York' }]
  defaultZone = null,
  variant = 'caption',
  format = 'DD/MM/YYYY hh:mi', // Use our template-based formatter; default UK local time
  showUTCString = false // Whether to show the UTC string in the tooltip
}) => {
  //console.log(`TimeZoneDisplay utcString`, utcString)

  // Handle null or undefined utcString
  if (!utcString) {
    //console.error('UTC string is null or undefined')
    return (
      <Typography variant={variant} color='error'>
        ---
      </Typography>
    )
  }

  // Ensure the string is trimmed and parsed correctly
  const date = new Date(utcString.trim())

  // Validate the date
  if (isNaN(date.getTime())) {
    console.error('Invalid UTC string:', utcString)
    return (
      <Typography variant={variant} color='error'>
        No Date
      </Typography>
    )
  }

  // Helper using template-driven formatter in a given IANA time zone
  const fmt = (theDate, tz) => {
    try {
      return formatDateTemplateInTimeZone(theDate, format, tz)
    } catch (e) {
      console.error('Formatting error', e)
      return 'Invalid TimeZone'
    }
  }

  // Helpers for tooltip: show time-only unless day differs from defaultTZ
  const fmtTimeOnly = (theDate, tz) => formatDateTemplateInTimeZone(theDate, 'hh:mi', tz)
  const fmtDateTime = (theDate, tz) => formatDateTemplateInTimeZone(theDate, 'DD/MM/YYYY hh:mi', tz)

  const getYMDInTZ = (theDate, tz) => {
    try {
      const parts = new Intl.DateTimeFormat(undefined, {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(theDate)
      const y = parts.find(p => p.type === 'year')?.value
      const m = parts.find(p => p.type === 'month')?.value
      const d = parts.find(p => p.type === 'day')?.value
      return `${y}-${m}-${d}`
    } catch (e) {
      return ''
    }
  }

  // Determine the default display time (use provided defaultZone tz or current local tz)
  const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const defaultTZ = defaultZone?.tz || localZone
  const defaultDisplay = fmt(date, defaultTZ)
  const baseYMD = getYMDInTZ(date, defaultTZ)

  // Prepare the tooltip content
  const localDisplay = fmt(date, localZone)
  const localYMD = getYMDInTZ(date, localZone)
  const localTooltipValue =
    localYMD && baseYMD && localYMD !== baseYMD ? fmtDateTime(date, localZone) : fmtTimeOnly(date, localZone)

  const tooltipContent = (
    <Box>
      <Grid container spacing={1}>
        {localDisplay !== defaultDisplay && (
          <>
            <Grid item xs={6}>
              <Typography variant={variant} sx={{ color: 'white' }}>
                Local:
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant={variant} sx={{ color: 'white' }}>
                {localTooltipValue}
              </Typography>
            </Grid>
          </>
        )}
        {zones.map(({ label, tz }) => {
          const zoneYMD = getYMDInTZ(date, tz)
          const formattedDate =
            zoneYMD && baseYMD && zoneYMD !== baseYMD ? fmtDateTime(date, tz) : fmtTimeOnly(date, tz)
          return (
            <React.Fragment key={tz}>
              <Grid item xs={6}>
                <Typography variant={variant} sx={{ color: 'white' }}>
                  {label}:
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant={variant} sx={{ color: 'white' }}>
                  {formattedDate}
                </Typography>
              </Grid>
            </React.Fragment>
          )
        })}
        {showUTCString && (
          <>
            <Grid item xs={6}>
              <Typography variant={variant} sx={{ color: 'white' }}>
                UTC:
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography variant={variant} sx={{ color: 'white' }}>
                {utcString}
              </Typography>
            </Grid>
          </>
        )}
      </Grid>
    </Box>
  )

  return (
    <Tooltip title={tooltipContent} placement='left'>
      <Box display='flex' alignItems='center' sx={{ cursor: 'default' }}>
        <Box sx={{ marginRight: '5px' }}>
          <Icon icon='ix:time-zone' fontSize={16} />
        </Box>
        <Typography variant={variant}>{defaultDisplay}</Typography>
      </Box>
    </Tooltip>
  )
}

export default TimeZoneDisplay
