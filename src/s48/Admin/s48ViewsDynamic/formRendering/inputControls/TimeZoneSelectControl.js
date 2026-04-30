import React, { useState, useEffect } from 'react'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import Popper from '@mui/material/Popper'
import Paper from '@mui/material/Paper'
import inputBase from '../hocs/InputHOC'

// Define a reasonable default zIndex value
const DEFAULT_MENU_ZINDEX = 2000000 // Adjust as needed

const TIMEZONES = [
  { value: '', label: 'Select Timezone' },

  // UTC
  { value: 'UTC', label: 'UTC±0 - Coordinated Universal Time' },

  // Europe
  { value: 'Europe/London', label: 'Europe/London UTC±0/+1 - United Kingdom (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Europe/Paris UTC+1/+2 - France (CET/CEST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin UTC+1/+2 - Germany (CET/CEST)' },
  { value: 'Europe/Rome', label: 'Europe/Rome UTC+1/+2 - Italy (CET/CEST)' },
  { value: 'Europe/Madrid', label: 'Europe/Madrid UTC+1/+2 - Spain (CET/CEST)' },
  { value: 'Europe/Amsterdam', label: 'Europe/Amsterdam UTC+1/+2 - Netherlands (CET/CEST)' },
  { value: 'Europe/Brussels', label: 'Europe/Brussels UTC+1/+2 - Belgium (CET/CEST)' },
  { value: 'Europe/Zurich', label: 'Europe/Zurich UTC+1/+2 - Switzerland (CET/CEST)' },
  { value: 'Europe/Vienna', label: 'Europe/Vienna UTC+1/+2 - Austria (CET/CEST)' },
  { value: 'Europe/Prague', label: 'Europe/Prague UTC+1/+2 - Czech Republic (CET/CEST)' },
  { value: 'Europe/Warsaw', label: 'Europe/Warsaw UTC+1/+2 - Poland (CET/CEST)' },
  { value: 'Europe/Stockholm', label: 'Europe/Stockholm UTC+1/+2 - Sweden (CET/CEST)' },
  { value: 'Europe/Copenhagen', label: 'Europe/Copenhagen UTC+1/+2 - Denmark (CET/CEST)' },
  { value: 'Europe/Oslo', label: 'Europe/Oslo UTC+1/+2 - Norway (CET/CEST)' },
  { value: 'Europe/Helsinki', label: 'Europe/Helsinki UTC+2/+3 - Finland (EET/EEST)' },
  { value: 'Europe/Athens', label: 'Europe/Athens UTC+2/+3 - Greece (EET/EEST)' },
  { value: 'Europe/Istanbul', label: 'Europe/Istanbul UTC+3 - Turkey (TRT)' },
  { value: 'Europe/Moscow', label: 'Europe/Moscow UTC+3 - Russia (MSK)' },
  { value: 'Europe/Kiev', label: 'Europe/Kiev UTC+2/+3 - Ukraine (EET/EEST)' },

  // North America
  { value: 'America/New_York', label: 'America/New_York UTC-5/-4 - Eastern Time (EST/EDT)' },
  { value: 'America/Chicago', label: 'America/Chicago UTC-6/-5 - Central Time (CST/CDT)' },
  { value: 'America/Denver', label: 'America/Denver UTC-7/-6 - Mountain Time (MST/MDT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles UTC-8/-7 - Pacific Time (PST/PDT)' },
  { value: 'America/Anchorage', label: 'America/Anchorage UTC-9/-8 - Alaska Time (AKST/AKDT)' },
  { value: 'Pacific/Honolulu', label: 'Pacific/Honolulu UTC-10 - Hawaii Time (HST)' },
  { value: 'America/Toronto', label: 'America/Toronto UTC-5/-4 - Canada Eastern (EST/EDT)' },
  { value: 'America/Vancouver', label: 'America/Vancouver UTC-8/-7 - Canada Pacific (PST/PDT)' },
  { value: 'America/Mexico_City', label: 'America/Mexico_City UTC-6/-5 - Mexico (CST/CDT)' },

  // South America
  { value: 'America/Sao_Paulo', label: 'America/Sao_Paulo UTC-3/-2 - Brazil (BRT/BRST)' },
  { value: 'America/Argentina/Buenos_Aires', label: 'America/Buenos_Aires UTC-3 - Argentina (ART)' },
  { value: 'America/Santiago', label: 'America/Santiago UTC-4/-3 - Chile (CLT/CLST)' },
  { value: 'America/Lima', label: 'America/Lima UTC-5 - Peru (PET)' },
  { value: 'America/Bogota', label: 'America/Bogota UTC-5 - Colombia (COT)' },
  { value: 'America/Caracas', label: 'America/Caracas UTC-4 - Venezuela (VET)' },

  // Asia
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo UTC+9 - Japan (JST)' },
  { value: 'Asia/Shanghai', label: 'Asia/Shanghai UTC+8 - China (CST)' },
  { value: 'Asia/Seoul', label: 'Asia/Seoul UTC+9 - South Korea (KST)' },
  { value: 'Asia/Hong_Kong', label: 'Asia/Hong_Kong UTC+8 - Hong Kong (HKT)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore UTC+8 - Singapore (SGT)' },
  { value: 'Asia/Bangkok', label: 'Asia/Bangkok UTC+7 - Thailand (ICT)' },
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta UTC+7 - Indonesia (WIB)' },
  { value: 'Asia/Manila', label: 'Asia/Manila UTC+8 - Philippines (PST)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata UTC+5:30 - India (IST)' },
  { value: 'Asia/Karachi', label: 'Asia/Karachi UTC+5 - Pakistan (PKT)' },
  { value: 'Asia/Dhaka', label: 'Asia/Dhaka UTC+6 - Bangladesh (BST)' },
  { value: 'Asia/Kathmandu', label: 'Asia/Kathmandu UTC+5:45 - Nepal (NPT)' },
  { value: 'Asia/Colombo', label: 'Asia/Colombo UTC+5:30 - Sri Lanka (SLST)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai UTC+4 - UAE (GST)' },
  { value: 'Asia/Tehran', label: 'Asia/Tehran UTC+3:30/+4:30 - Iran (IRST/IRDT)' },
  { value: 'Asia/Riyadh', label: 'Asia/Riyadh UTC+3 - Saudi Arabia (AST)' },
  { value: 'Asia/Jerusalem', label: 'Asia/Jerusalem UTC+2/+3 - Israel (IST/IDT)' },

  // Africa
  { value: 'Africa/Cairo', label: 'Africa/Cairo UTC+2 - Egypt (EET)' },
  { value: 'Africa/Lagos', label: 'Africa/Lagos UTC+1 - Nigeria (WAT)' },
  { value: 'Africa/Johannesburg', label: 'Africa/Johannesburg UTC+2 - South Africa (SAST)' },
  { value: 'Africa/Nairobi', label: 'Africa/Nairobi UTC+3 - Kenya (EAT)' },
  { value: 'Africa/Casablanca', label: 'Africa/Casablanca UTC±0/+1 - Morocco (WET/WEST)' },
  { value: 'Africa/Algiers', label: 'Africa/Algiers UTC+1 - Algeria (CET)' },
  { value: 'Africa/Tunis', label: 'Africa/Tunis UTC+1 - Tunisia (CET)' },

  // Oceania
  { value: 'Australia/Sydney', label: 'Australia/Sydney UTC+10/+11 - Australia Eastern (AEDT/AEST)' },
  { value: 'Australia/Melbourne', label: 'Australia/Melbourne UTC+10/+11 - Australia Eastern (AEDT/AEST)' },
  { value: 'Australia/Brisbane', label: 'Australia/Brisbane UTC+10 - Australia Eastern (AEST)' },
  { value: 'Australia/Perth', label: 'Australia/Perth UTC+8 - Australia Western (AWST)' },
  { value: 'Australia/Adelaide', label: 'Australia/Adelaide UTC+9:30/+10:30 - Australia Central (ACDT/ACST)' },
  { value: 'Australia/Darwin', label: 'Australia/Darwin UTC+9:30 - Australia Central (ACST)' },
  { value: 'Pacific/Auckland', label: 'Pacific/Auckland UTC+12/+13 - New Zealand (NZDT/NZST)' },
  { value: 'Pacific/Fiji', label: 'Pacific/Fiji UTC+12/+13 - Fiji (FJT/FJST)' },
  { value: 'Pacific/Guam', label: 'Pacific/Guam UTC+10 - Guam (ChST)' },
  { value: 'Pacific/Tahiti', label: 'Pacific/Tahiti UTC-10 - French Polynesia (TAHT)' }
]

const TimeZoneSelectControl = props => {
  const { formObject, prop, setProperty, label, isDisabled, hasError, errorStyle, canUpdate } = props
  const rawValue = formObject[prop?.key]
  const [currentTime, setCurrentTime] = useState(new Date())
  const [userTimezone, setUserTimezone] = useState('')
  const [anchorEl, setAnchorEl] = useState(null)
  const [selectWidth, setSelectWidth] = useState(null)
  const [hasNormalized, setHasNormalized] = useState(false) // Track if we've already normalized
  const selectRef = React.useRef()
  const popperRef = React.useRef()

  // Get user's timezone on component mount
  useEffect(() => {
    try {
      const detectedTz = Intl.DateTimeFormat().resolvedOptions().timeZone
      setUserTimezone(detectedTz)
    } catch (error) {
      console.warn('Could not detect user timezone, defaulting to UTC')
      setUserTimezone('UTC')
    }
  }, [])

  useEffect(() => {
    const id = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  // Add click outside handler
  useEffect(() => {
    const handleClickOutside = event => {
      if (
        selectRef.current &&
        !selectRef.current.contains(event.target) &&
        popperRef.current &&
        !popperRef.current.contains(event.target)
      ) {
        handleClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, []) // Added empty dependency array

  // Smart location-based timezone detection
  const getLocationBasedTimezone = () => {
    // Check if prop has autoKey configuration
    if (!prop?.timezone?.autoKey) return null

    const locationValue = formObject[prop.timezone.autoKey]
    if (!locationValue || typeof locationValue !== 'string') return null

    // Normalize location string for matching (lowercase, trim, remove common words)
    const normalizeLocation = str => {
      return str
        .toLowerCase()
        .trim()
        .replace(/\b(city|state|province|region)\b/g, '') // Remove common geographic terms but keep "country"
        .replace(/[^\w\s]/g, '') // Remove special characters
        .replace(/\s+/g, ' ') // Normalize whitespace
        .trim()
    }

    const normalizedLocation = normalizeLocation(locationValue)
    console.log(`Debug: Original location: "${locationValue}"`)
    console.log(`Debug: Normalized location: "${normalizedLocation}"`)

    // Location to timezone mapping with multiple search terms per timezone
    const locationTimezoneMap = [
      // North America - USA
      {
        terms: ['new york', 'nyc', 'manhattan', 'brooklyn', 'queens', 'bronx', 'eastern', 'est', 'edt', 'ny'],
        timezone: 'America/New_York'
      },
      {
        terms: ['chicago', 'illinois', 'wisconsin', 'central', 'cst', 'cdt', 'il'],
        timezone: 'America/Chicago'
      },
      {
        terms: ['denver', 'colorado', 'mountain', 'mst', 'mdt', 'co'],
        timezone: 'America/Denver'
      },
      {
        terms: [
          'los angeles',
          'la',
          'california',
          'san francisco',
          'pacific',
          'pst',
          'pdt',
          'ca',
          'hollywood',
          'sacramento',
          'san diego'
        ],
        timezone: 'America/Los_Angeles'
      },
      {
        terms: ['alaska', 'anchorage', 'akst', 'akdt', 'ak'],
        timezone: 'America/Anchorage'
      },
      {
        terms: ['hawaii', 'honolulu', 'hst', 'hi'],
        timezone: 'Pacific/Honolulu'
      },

      // USA - Additional major cities/states
      {
        terms: ['united states', 'usa', 'us', 'america', 'united states of america'],
        timezone: 'America/New_York' // Default to Eastern
      },
      {
        terms: ['florida', 'miami', 'tampa', 'orlando', 'fl'],
        timezone: 'America/New_York'
      },
      {
        terms: ['texas', 'houston', 'dallas', 'austin', 'san antonio', 'tx'],
        timezone: 'America/Chicago'
      },
      {
        terms: ['washington', 'seattle', 'wa'],
        timezone: 'America/Los_Angeles'
      },
      {
        terms: ['oregon', 'portland', 'or'],
        timezone: 'America/Los_Angeles'
      },
      {
        terms: ['nevada', 'las vegas', 'reno', 'nv'],
        timezone: 'America/Los_Angeles'
      },
      {
        terms: ['arizona', 'phoenix', 'az'],
        timezone: 'America/Phoenix'
      },

      // Canada
      {
        terms: ['toronto', 'ontario', 'canada east', 'montreal', 'ottawa', 'on'],
        timezone: 'America/Toronto'
      },
      {
        terms: ['vancouver', 'british columbia', 'canada west', 'bc'],
        timezone: 'America/Vancouver'
      },
      {
        terms: ['canada', 'canadian'],
        timezone: 'America/Toronto' // Default to Eastern Canada
      },
      {
        terms: ['calgary', 'edmonton', 'alberta', 'ab'],
        timezone: 'America/Edmonton'
      },

      // Mexico
      {
        terms: ['mexico', 'mexico city', 'mexican', 'mx'],
        timezone: 'America/Mexico_City'
      },

      // Europe - United Kingdom
      {
        terms: [
          'london',
          'uk',
          'united kingdom',
          'britain',
          'england',
          'scotland',
          'wales',
          'northern ireland',
          'gmt',
          'bst',
          'gb',
          'great britain',
          'british',
          'english'
        ],
        timezone: 'Europe/London'
      },

      // Europe - Other countries
      {
        terms: ['paris', 'france', 'french', 'fr'],
        timezone: 'Europe/Paris'
      },
      {
        terms: ['berlin', 'germany', 'german', 'deutschland', 'de'],
        timezone: 'Europe/Berlin'
      },
      {
        terms: ['rome', 'italy', 'italian', 'it'],
        timezone: 'Europe/Rome'
      },
      {
        terms: ['madrid', 'spain', 'spanish', 'es'],
        timezone: 'Europe/Madrid'
      },
      {
        terms: ['amsterdam', 'netherlands', 'holland', 'dutch', 'nl'],
        timezone: 'Europe/Amsterdam'
      },
      {
        terms: ['brussels', 'belgium', 'belgian', 'be'],
        timezone: 'Europe/Brussels'
      },
      {
        terms: ['zurich', 'switzerland', 'swiss', 'ch'],
        timezone: 'Europe/Zurich'
      },
      {
        terms: ['vienna', 'austria', 'austrian', 'at'],
        timezone: 'Europe/Vienna'
      },
      {
        terms: ['prague', 'czech', 'czechia', 'czech republic', 'cz'],
        timezone: 'Europe/Prague'
      },
      {
        terms: ['warsaw', 'poland', 'polish', 'pl'],
        timezone: 'Europe/Warsaw'
      },
      {
        terms: ['stockholm', 'sweden', 'swedish', 'se'],
        timezone: 'Europe/Stockholm'
      },
      {
        terms: ['copenhagen', 'denmark', 'danish', 'dk'],
        timezone: 'Europe/Copenhagen'
      },
      {
        terms: ['oslo', 'norway', 'norwegian', 'no'],
        timezone: 'Europe/Oslo'
      },
      {
        terms: ['helsinki', 'finland', 'finnish', 'fi'],
        timezone: 'Europe/Helsinki'
      },
      {
        terms: ['athens', 'greece', 'greek', 'gr'],
        timezone: 'Europe/Athens'
      },
      {
        terms: ['istanbul', 'turkey', 'turkish', 'tr'],
        timezone: 'Europe/Istanbul'
      },
      {
        terms: ['moscow', 'russia', 'russian', 'ru'],
        timezone: 'Europe/Moscow'
      },
      {
        terms: ['kiev', 'kyiv', 'ukraine', 'ukrainian', 'ua'],
        timezone: 'Europe/Kiev'
      },
      {
        terms: ['dublin', 'ireland', 'irish', 'ie'],
        timezone: 'Europe/Dublin'
      },
      {
        terms: ['lisbon', 'portugal', 'portuguese', 'pt'],
        timezone: 'Europe/Lisbon'
      },

      // Asia - East Asia
      {
        terms: ['tokyo', 'japan', 'japanese', 'jst', 'jp'],
        timezone: 'Asia/Tokyo'
      },
      {
        terms: ['shanghai', 'beijing', 'china', 'chinese', 'prc', 'cn'],
        timezone: 'Asia/Shanghai'
      },
      {
        terms: ['seoul', 'south korea', 'korea', 'korean', 'kr'],
        timezone: 'Asia/Seoul'
      },
      {
        terms: ['hong kong', 'hk'],
        timezone: 'Asia/Hong_Kong'
      },
      {
        terms: ['singapore', 'singaporean', 'sg'],
        timezone: 'Asia/Singapore'
      },

      // Asia - Southeast Asia
      {
        terms: ['bangkok', 'thailand', 'thai', 'th'],
        timezone: 'Asia/Bangkok'
      },
      {
        terms: ['jakarta', 'indonesia', 'indonesian', 'id'],
        timezone: 'Asia/Jakarta'
      },
      {
        terms: ['manila', 'philippines', 'filipino', 'philippine', 'ph'],
        timezone: 'Asia/Manila'
      },
      {
        terms: ['kuala lumpur', 'malaysia', 'malaysian', 'my'],
        timezone: 'Asia/Kuala_Lumpur'
      },
      {
        terms: ['vietnam', 'vietnamese', 'ho chi minh', 'hanoi', 'vn'],
        timezone: 'Asia/Ho_Chi_Minh'
      },

      // Asia - South Asia
      {
        terms: ['mumbai', 'delhi', 'bangalore', 'kolkata', 'chennai', 'india', 'indian', 'ist', 'in'],
        timezone: 'Asia/Kolkata'
      },
      {
        terms: ['karachi', 'lahore', 'islamabad', 'pakistan', 'pakistani', 'pk'],
        timezone: 'Asia/Karachi'
      },
      {
        terms: ['dhaka', 'bangladesh', 'bangladeshi', 'bd'],
        timezone: 'Asia/Dhaka'
      },
      {
        terms: ['kathmandu', 'nepal', 'nepalese', 'np'],
        timezone: 'Asia/Kathmandu'
      },
      {
        terms: ['colombo', 'sri lanka', 'sri lankan', 'lk'],
        timezone: 'Asia/Colombo'
      },

      // Asia - Middle East
      // Israel - placed first to avoid conflicts with other IST/ISR abbreviations
      {
        terms: ['israel', 'israeli', 'jerusalem', 'tel aviv', 'ist', 'isr', 'il'],
        timezone: 'Asia/Jerusalem'
      },
      {
        terms: ['dubai', 'abu dhabi', 'uae', 'emirates', 'ae'],
        timezone: 'Asia/Dubai'
      },
      {
        terms: ['tehran', 'iran', 'iranian', 'persia', 'persian', 'ir'],
        timezone: 'Asia/Tehran'
      },
      {
        terms: ['riyadh', 'saudi', 'saudi arabia', 'sa'],
        timezone: 'Asia/Riyadh'
      },

      // Africa - Major countries
      {
        terms: ['cairo', 'egypt', 'egyptian', 'eg'],
        timezone: 'Africa/Cairo'
      },
      {
        terms: ['lagos', 'abuja', 'nigeria', 'nigerian', 'ng'],
        timezone: 'Africa/Lagos'
      },
      {
        terms: ['johannesburg', 'cape town', 'south africa', 'south african', 'za'],
        timezone: 'Africa/Johannesburg'
      },
      {
        terms: ['nairobi', 'kenya', 'kenyan', 'ke'],
        timezone: 'Africa/Nairobi'
      },
      {
        terms: ['casablanca', 'morocco', 'moroccan', 'ma'],
        timezone: 'Africa/Casablanca'
      },
      {
        terms: ['algiers', 'algeria', 'algerian', 'dz'],
        timezone: 'Africa/Algiers'
      },
      {
        terms: ['tunis', 'tunisia', 'tunisian', 'tn'],
        timezone: 'Africa/Tunis'
      },

      // South America
      {
        terms: ['sao paulo', 'rio', 'brazil', 'brazilian', 'br'],
        timezone: 'America/Sao_Paulo'
      },
      {
        terms: ['buenos aires', 'argentina', 'argentinian', 'ar'],
        timezone: 'America/Argentina/Buenos_Aires'
      },
      {
        terms: ['santiago', 'chile', 'chilean', 'cl'],
        timezone: 'America/Santiago'
      },
      {
        terms: ['lima', 'peru', 'peruvian', 'pe'],
        timezone: 'America/Lima'
      },
      {
        terms: ['bogota', 'colombia', 'colombian', 'co'],
        timezone: 'America/Bogota'
      },
      {
        terms: ['caracas', 'venezuela', 'venezuelan', 've'],
        timezone: 'America/Caracas'
      },

      // Oceania
      {
        terms: ['sydney', 'melbourne', 'brisbane', 'australia east', 'australian east'],
        timezone: 'Australia/Sydney'
      },
      {
        terms: ['perth', 'australia west', 'australian west'],
        timezone: 'Australia/Perth'
      },
      {
        terms: ['adelaide', 'australia central', 'australian central'],
        timezone: 'Australia/Adelaide'
      },
      {
        terms: ['darwin', 'northern territory'],
        timezone: 'Australia/Darwin'
      },
      {
        terms: ['australia', 'australian', 'au'],
        timezone: 'Australia/Sydney' // Default to Sydney
      },
      {
        terms: ['auckland', 'wellington', 'new zealand', 'nz'],
        timezone: 'Pacific/Auckland'
      },
      {
        terms: ['fiji', 'fijian', 'fj'],
        timezone: 'Pacific/Fiji'
      },
      {
        terms: ['guam', 'gu'],
        timezone: 'Pacific/Guam'
      },
      {
        terms: ['tahiti', 'french polynesia', 'pf'],
        timezone: 'Pacific/Tahiti'
      }
    ]

    // Try to find best match
    for (const mapping of locationTimezoneMap) {
      for (const term of mapping.terms) {
        console.log(`Debug: Checking term "${term}" against "${normalizedLocation}"`)
        if (normalizedLocation.includes(term)) {
          console.log(`auto: "${locationValue}" -> ${mapping.timezone}`)
          return mapping.timezone
        }
      }
    }

    console.log(`No timezone match found for location: "${locationValue}"`)
    return null
  }

  // Create dynamic timezone list including user's timezone if not already present
  const getTimezoneOptions = () => {
    const options = [...TIMEZONES]

    // Add user's timezone if it's not in the predefined list
    if (userTimezone && !options.find(tz => tz.value === userTimezone)) {
      options.splice(1, 0, {
        // Insert after "Select Timezone" option
        value: userTimezone,
        label: `${userTimezone} (Auto-detected)`
      })
    }

    // Add location-based timezone if it's not in the list
    const locationBasedTz = getLocationBasedTimezone()
    if (locationBasedTz && !options.find(tz => tz.value === locationBasedTz)) {
      const locationValue = formObject[prop?.timezone?.autoKey]
      options.splice(userTimezone ? 2 : 1, 0, {
        value: locationBasedTz,
        label: `${locationBasedTz} (From ${locationValue})`
      })
    }

    return options
  }

  // Normalize timezone value to handle legacy data with incorrect casing
  const normalizeTimezone = inputValue => {
    if (!inputValue || inputValue === '') return inputValue

    // Get all possible timezone values including user's timezone
    const allTimezones = getTimezoneOptions()

    // Try to find exact match first
    const exactMatch = allTimezones.find(tz => tz.value === inputValue)
    if (exactMatch) return inputValue

    // Try case-insensitive match for legacy data
    const caseInsensitiveMatch = allTimezones.find(
      tz => tz.value && tz.value.toLowerCase() === inputValue.toLowerCase()
    )

    if (caseInsensitiveMatch) {
      return caseInsensitiveMatch.value
    }

    // Return original value if no match found (might be a valid timezone not in our list)
    return inputValue
  }

  // Use normalized timezone value
  const normalizedValue = normalizeTimezone(rawValue)

  // Auto-correct legacy data once per component mount/value change
  useEffect(() => {
    if (rawValue && normalizedValue && rawValue !== normalizedValue && !hasNormalized) {
      console.log(`Correcting timezone casing from "${rawValue}" to "${normalizedValue}"`)
      setProperty(prop?.key, normalizedValue, prop)
      setHasNormalized(true)
    }
  }, [rawValue, normalizedValue, hasNormalized, prop?.key, setProperty])

  // Reset normalization flag when rawValue changes (new data loaded)
  useEffect(() => {
    setHasNormalized(false)
  }, [rawValue])

  // Get display value (includes location-based detection for display only - no persistence)
  const getDisplayValue = () => {
    // Always prioritize the actual stored value first
    if (normalizedValue) return normalizedValue

    // If no stored value, show auto-detected options for display only
    const locationTz = getLocationBasedTimezone()
    return locationTz || userTimezone || 'UTC'
  }

  const displayValue = getDisplayValue()

  const handleClick = event => {
    if (selectRef.current) {
      const { width } = selectRef.current.getBoundingClientRect()
      setAnchorEl(event.currentTarget)
      setSelectWidth(width)
    }
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleChange = event => {
    try {
      const selectedValue = event.target.value
      setProperty(prop?.key, selectedValue, prop)
      handleClose() // Close the dropdown after a selection is made
    } catch (error) {
      console.error('Error handling timezone setting property', error.message)
    }
  }

  // Safe timezone handling with null checks
  const getDisplayTime = () => {
    if (!displayValue || displayValue === '') {
      return { time: 'No timezone selected', offset: '' }
    }

    try {
      // Use the display value (which includes auto-detected options)
      const displayTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: displayValue,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).format(currentTime)

      // Calculate timezone offset relative to user's timezone
      const getTimezoneOffset = () => {
        // Get current time in both timezones
        const userTime = new Date(currentTime.toLocaleString('en-US', { timeZone: userTimezone || 'UTC' }))
        const selectedTime = new Date(currentTime.toLocaleString('en-US', { timeZone: displayValue }))

        // Calculate difference in minutes
        const diffInMinutes = (selectedTime.getTime() - userTime.getTime()) / (1000 * 60)

        if (diffInMinutes === 0) {
          return '' // Same timezone
        }

        const hours = Math.floor(Math.abs(diffInMinutes) / 60)
        const minutes = Math.abs(diffInMinutes) % 60
        const sign = diffInMinutes > 0 ? '+' : '-'

        if (minutes === 0) {
          return `${sign}${hours}h`
        } else {
          return `${sign}${hours}h ${minutes}m`
        }
      }

      const offset = getTimezoneOffset()

      // Show auto-detection labels only when no value is stored
      if (!normalizedValue) {
        const locationTz = getLocationBasedTimezone()
        if (locationTz && displayValue === locationTz) {
          return { time: `${displayTime} (auto)`, offset }
        } else if (displayValue === userTimezone) {
          return { time: `${displayTime} (auto)`, offset }
        }
      }

      return { time: displayTime, offset }
    } catch (error) {
      console.error('Error formatting time for timezone:', value, error)
      return { time: 'Invalid timezone', offset: '' }
    }
  }

  // Return null if prop is not available
  if (!prop?.key) {
    return null
  }

  const open = Boolean(anchorEl)
  const { time, offset } = getDisplayTime()

  return (
    <FormControl fullWidth>
      <InputLabel id={`tz-label-${prop.key}`} sx={{ marginLeft: '-10px', marginTop: '8px' }}>
        {label || prop.key}
      </InputLabel>
      <Select
        labelId={`tz-label-${prop.key}`}
        name={prop.key}
        ref={selectRef}
        error={hasError && hasError() === true}
        variant='standard'
        value={displayValue || ''} // Show the display value (including auto-detected) in the dropdown
        onClick={handleClick}
        onChange={handleChange}
        disabled={isDisabled || !canUpdate}
        open={false} // Never open the native Select menu - we use custom Popper instead
        MenuProps={{
          style: { display: 'none' } // Hide the native menu completely
        }}
      >
        {/* Add hidden MenuItem for currently selected value so it displays properly */}
        {getTimezoneOptions()
          .filter(tz => tz.value === (displayValue || ''))
          .map((timezone, index) => (
            <MenuItem key={index} value={timezone.value} style={{ display: 'none' }}>
              {timezone.label}
            </MenuItem>
          ))}
      </Select>
      <Popper
        open={open}
        anchorEl={anchorEl}
        placement='bottom-start'
        style={{ zIndex: DEFAULT_MENU_ZINDEX }}
        ref={popperRef}
      >
        <Paper
          style={{
            minWidth: selectWidth || 'auto',
            maxHeight: '200px',
            overflowY: 'auto'
          }}
        >
          {getTimezoneOptions().map((timezone, index) => (
            <MenuItem
              key={index}
              value={timezone.value}
              onClick={() => handleChange({ target: { value: timezone.value } })}
            >
              {timezone.label}
            </MenuItem>
          ))}
        </Paper>
      </Popper>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '2px' // Reduced from 8px to 2px for tighter spacing
        }}
      >
        <Typography
          variant='body2'
          sx={{
            color: displayValue ? 'text.primary' : 'text.secondary',
            fontFamily: 'monospace', // Use monospace for consistent digit width
            flex: 1
          }}
        >
          {time}
        </Typography>
        {offset && (
          <Typography
            variant='body2'
            sx={{
              color: 'text.secondary',
              fontFamily: 'monospace', // Use monospace for consistent width
              marginLeft: '16px',
              minWidth: '60px', // Reserve minimum space for offset
              textAlign: 'right'
            }}
          >
            ({offset})
          </Typography>
        )}
      </div>
    </FormControl>
  )
}

export default inputBase(TimeZoneSelectControl)
