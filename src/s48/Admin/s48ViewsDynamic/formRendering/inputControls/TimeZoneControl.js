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
 *   value="2023-10-15T12:00:00Z"
 *   zones={[
 *     { label: 'London', tz: 'Europe/London' },
 *     { label: 'New York', tz: 'America/New_York' }
 *   ]}
 *   defaultZone={{ label: 'London', tz: 'Europe/London' }}
 * />
 *
 * @param {Object} props - The component props.
 * @param {string} props.value - The UTC date string to be parsed and formatted.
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
import { Box, Typography, Grid, TextField, Popover } from '@mui/material'
import Icon from 'src/@core/components/icon'
import inputBase from '../hocs/InputHOC'

class TimeZoneControl extends React.PureComponent {
  constructor(props) {
    super(props)
    this.state = {
      anchorEl: null // State to manage the anchor element for the Popover
    }
  }

  handlePopoverOpen = event => {
    this.setState({ anchorEl: event.currentTarget }) // Set the anchor element
  }

  handlePopoverClose = () => {
    this.setState({ anchorEl: null }) // Clear the anchor element to close the Popover
  }

  render() {
    const {
      label,
      value,
      prop,
      zones = [], // Example: [{ label: 'London', tz: 'Europe/London' }, { label: 'New York', tz: 'America/New_York' }]
      variant = 'caption',
      showUTCString = false
    } = this.props // Whether to show the UTC string in the tooltip

    const { anchorEl } = this.state
    const open = Boolean(anchorEl)
    const defaultZone = prop?.timezone?.default //example { label: 'London', tz: 'Europe/London' }
    const format = prop?.timezone?.format || 'dd/MM/yyyy HH:mm' // Format is ignored; native Intl.DateTimeFormat is used

    //console.log(`TimeZoneDisplay value`, value)

    // Handle null or undefined value
    if (!value) {
      //console.error('UTC string is null or undefined')
      return (
        <Typography variant={variant} color='error'>
          ---
        </Typography>
      )
    }

    // Ensure the string is trimmed and parsed correctly
    const date = new Date(value.trim())

    // Validate the date
    if (isNaN(date.getTime())) {
      console.error('Invalid UTC string:', value)
      return (
        <Typography variant={variant} color='error'>
          No Date
        </Typography>
      )
    }

    // Format the date using Intl.DateTimeFormat
    const formatDate = (date, timeZone) => {
      try {
        const formatOptions = {
          timeZone,
          year: format.includes('yyyy') ? 'numeric' : undefined,
          month: format.includes('MM') ? '2-digit' : undefined,
          day: format.includes('dd') ? '2-digit' : undefined,
          hour: format.includes('HH') ? '2-digit' : undefined,
          minute: format.includes('mm') ? '2-digit' : undefined
        }

        // Remove any undefined properties from the options
        Object.keys(formatOptions).forEach(key => formatOptions[key] === undefined && delete formatOptions[key])

        return new Intl.DateTimeFormat('en-GB', formatOptions).format(date)
      } catch (error) {
        console.error('Invalid timeZone:', timeZone, error.message)
        return 'Invalid TimeZone'
      }
    }

    // Determine the default display time
    const defaultDisplay = defaultZone
      ? formatDate(date, defaultZone.tz)
      : formatDate(date, Intl.DateTimeFormat().resolvedOptions().timeZone)

    // Prepare the Popover content
    const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const localDisplay = formatDate(date, localZone)

    const popoverContent = (
      <Box sx={{ padding: 2, maxWidth: 300 }}>
        <Grid container spacing={1}>
          {localDisplay !== defaultDisplay && (
            <>
              <Grid item xs={6}>
                <Typography variant={variant} sx={{ color: 'black' }}>
                  Local:
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant={variant} sx={{ color: 'black' }}>
                  {localDisplay}
                </Typography>
              </Grid>
            </>
          )}
          {zones.map(({ label, tz }) => {
            const formattedDate = formatDate(date, tz)
            return (
              <React.Fragment key={tz}>
                <Grid item xs={6}>
                  <Typography variant={variant} sx={{ color: 'black' }}>
                    {label}:
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant={variant} sx={{ color: 'black' }}>
                    {formattedDate}
                  </Typography>
                </Grid>
              </React.Fragment>
            )
          })}
          {showUTCString && (
            <>
              <Grid item xs={6}>
                <Typography variant={variant} sx={{ color: 'black' }}>
                  UTC:
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant={variant} sx={{ color: 'black' }}>
                  {value}
                </Typography>
              </Grid>
            </>
          )}
        </Grid>
      </Box>
    )

    return (
      <>
        <TextField
          label={label}
          value={defaultDisplay}
          variant='standard'
          onMouseEnter={this.handlePopoverOpen} // Open the Popover on hover
          onMouseLeave={this.handlePopoverClose} // Close the Popover on mouse leave
          InputProps={{
            startAdornment: (
              <Box sx={{ marginRight: '5px' }}>
                <Icon icon='ix:time-zone' fontSize={16} />
              </Box>
            ),
            readOnly: true
          }}
        />
        <Popover
          open={open}
          anchorEl={anchorEl}
          onClose={this.handlePopoverClose}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'left'
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'left'
          }}
          sx={{ zIndex: 2000000 }} // Ensure the Popover has a high z-index
        >
          {popoverContent}
        </Popover>
      </>
    )
  }
}

export default inputBase(TimeZoneControl)
