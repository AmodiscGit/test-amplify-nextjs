/**
 * Formats a date string based on a template.
 *
 * Tokens (UTC vs Local):
 * - YYYY: Full year (UTC)
 * - YY:   2-digit year (UTC)
 * - MM:   Month number 01-12 (UTC)
 * - mm:   Month short name e.g. Jan (Localised)
 * - MMM:  Month short name e.g. Jan (Localised, alias of mm)
 * - MMMM: Month full name e.g. January (Localised)
 * - DD:   Day of month 01-31 (UTC)
 * - dd:   Weekday short name e.g. Mon (Localised)
 * - ddd:  Weekday short name e.g. Mon (Localised, alias of dd)
 * - dddd: Weekday full name e.g. Monday (Localised)
 * - e:    JS weekday number 0-6 (Sun=0) based on Local time
 * - E:    ISO weekday number 1-7 (Mon=1, Sun=7) based on Local time
 * - HH:   Hours 00-23 (UTC)
 * - hh:   Hours 00-23 (Local)
 * - MI:   Minutes 00-59 (UTC)
 * - mi:   Minutes 00-59 (Local)
 * - SS:   Seconds 00-59 (UTC)
 * - ss:   Seconds 00-59 (Local)
 * - Z:    UTC offset of Local time in +HH:MM (or -HH:MM)
 * - zzz:  Local timezone short name (e.g. GMT, BST, PDT) if available
 *
 * Notes:
 * - Month/weekday names and timezone name are rendered using the current locale.
 * - If template is missing/blank, defaults to UK style 'DD/MM/YYYY'.
 *
 * @param {string|Date} isoDate - The date (ISO string or Date).
 * @param {string} template - The template for formatting.
 * @returns {string} The formatted date string.
 */
export const parseDate = dateString => {
  try {
    return new Date(dateString?.length === 10 ? dateString : dateString)
  } catch (e) {
    console.error(`processPricesCurrencyData Error parsing date: ${dateString}`, e)
    return new Date()
  }
}

export const getWeek = (dateIn, shift = 0) => {
  let date
  if (typeof dateIn === 'string') {
    date = parseDate(dateIn)
  } else if (dateIn instanceof Date) {
    date = dateIn
  } else {
    throw new Error('Invalid date input. Expected a Date object or an ISO date string.')
  }

  // Clone and normalize the date to UTC midnight
  const d = new Date(date.getTime())
  d.setUTCHours(0, 0, 0, 0)

  // Adjust to get ISO week: Monday=0, Sunday=6
  const dayNr = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - dayNr + 3)
  const year = d.getUTCFullYear()

  // Get first Thursday of the year
  const firstThursday = new Date(Date.UTC(year, 0, 4))
  const firstThursdayDayNr = (firstThursday.getUTCDay() + 6) % 7
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstThursdayDayNr + 3)

  // Calculate week number
  const weekNumber = 1 + Math.round((d - firstThursday) / (7 * 24 * 3600 * 1000)) + shift

  return `${year}-${weekNumber.toString().padStart(2, '0')}`
}

export const formatDate = date => {
  try {
    if (!date || !(date instanceof Date) || isNaN(date.getTime())) {
      return null
    }
    return date.toISOString().split('T')[0]
  } catch (e) {
    console.error(`processPricesCurrencyData Error formatting date: ${date}`, e)
    return new Date().toISOString().split('T')[0]
  }
}

export const getNextWorkday = (date, weekLength) => {
  const totalWorkingDays = new Set(
    weekLength === 5
      ? [1, 2, 3, 4, 5] // Monday to Friday
      : weekLength === 6
      ? [1, 2, 3, 4, 5, 6] // Monday to Saturday
      : [1, 2, 3, 4, 5, 6, 0] // All days (weekLength = 7)
  )

  const result = new Date(date)
  do {
    result.setUTCDate(result.getUTCDate() + 1)
  } while (!totalWorkingDays.has(result.getUTCDay()))
  return result
}

export const getPreviousWorkday = (date, weekLength) => {
  const totalWorkingDays = new Set(
    weekLength === 5
      ? [1, 2, 3, 4, 5] // Monday to Friday
      : weekLength === 6
      ? [1, 2, 3, 4, 5, 6] // Monday to Saturday
      : [1, 2, 3, 4, 5, 6, 0] // All days (weekLength = 7)
  )

  const result = new Date(date)
  do {
    result.setUTCDate(result.getUTCDate() - 1)
  } while (!totalWorkingDays.has(result.getUTCDay()))
  return result
}

export const isWorkingDay = (date, weekLength) => {
  // Normalize the date to UTC day, month, and year
  const normalizedDate = normaliseToUTC(date)

  // Define the set of working days
  const totalWorkingDays = new Set(
    weekLength === 5
      ? [1, 2, 3, 4, 5] // Monday to Friday
      : weekLength === 6
      ? [1, 2, 3, 4, 5, 6] // Monday to Saturday
      : [1, 2, 3, 4, 5, 6, 0] // All days (weekLength = 7)
  )

  // Check if the UTC day of the week is within the working days
  return totalWorkingDays.has(normalizedDate.getUTCDay())
}

export const getWeekRange = weekStr => {
  let year, weekNumStr
  // Support both formats: "YYYY-W##" and "YYYY-##"
  if (weekStr.includes('-W')) {
    ;[year, weekNumStr] = weekStr.split('-W')
  } else {
    ;[year, weekNumStr] = weekStr.split('-')
  }
  const weekNum = parseInt(weekNumStr, 10)
  if (isNaN(weekNum)) {
    console.error('Invalid week number in weekStr:', weekStr)
    return { weekStart: new Date('Invalid Date'), weekEnd: new Date('Invalid Date') }
  }
  const jan1 = new Date(year, 0, 1)
  // Calculate the day of week for Jan 1 (with Monday as 1, Sunday as 7)
  let jan1Day = jan1.getDay()
  jan1Day = jan1Day === 0 ? 7 : jan1Day
  // Calculate the offset: days to add to reach Monday of the week
  const daysOffset = (weekNum - 1) * 7 - (jan1Day - 1)
  const weekStart = new Date(jan1)
  weekStart.setDate(jan1.getDate() + daysOffset)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)
  return { weekStart, weekEnd }
}

/**
 * Calculates the number of working days between two dates based on the specified week length.
 *
 * @param {string|Date} start - The start date (inclusive). Can be a Date object or a date string.
 * @param {string|Date} end - The end date (inclusive). Can be a Date object or a date string.
 * @param {number} weekLength - Defines the working days in a week.
 *   - 5: Monday to Friday
 *   - 6: Monday to Saturday
 *   - 7: All days (Monday to Sunday)
 *
 * @returns {number} The total number of working days between the start and end dates.
 *
 * @throws {Error} If the input dates are invalid or if weekLength is not 5, 6, or 7.
 */
export const calculateWorkingDays = (start, end, weekLength) => {
  // Validate weekLength
  if (![5, 6, 7].includes(weekLength)) {
    throw new Error('Invalid weekLength. It must be one of the following values: 5, 6, 7.')
  }

  // Helper function to convert input to a normalized UTC Date object
  const getNormalizedDate = (dateInput, paramName) => {
    let dateObj

    if (dateInput instanceof Date) {
      dateObj = dateInput
    } else if (typeof dateInput === 'string') {
      dateObj = parseDate(dateInput)
      if (!(dateObj instanceof Date) || isNaN(dateObj)) {
        throw new Error(`Invalid date string provided for '${paramName}': ${dateInput}`)
      }
    } else {
      throw new Error(`Invalid type for '${paramName}'. Expected a Date object or a date string.`)
    }

    return normaliseToUTC(dateObj)
  }

  // Normalize and validate start and end dates
  const normalizedStart = getNormalizedDate(start, 'start')
  const normalizedEnd = getNormalizedDate(end, 'end')

  // Ensure that start date is not after end date
  if (normalizedStart > normalizedEnd) {
    throw new Error("The 'start' date must not be later than the 'end' date.")
  }

  // Define the set of working days based on weekLength
  const totalWorkingDays = new Set(
    weekLength === 5
      ? [1, 2, 3, 4, 5] // Monday to Friday
      : weekLength === 6
      ? [1, 2, 3, 4, 5, 6] // Monday to Saturday
      : [0, 1, 2, 3, 4, 5, 6] // All days (weekLength = 7)
  )

  let count = 0
  const current = new Date(normalizedStart) // Clone to avoid mutating the original date

  while (current <= normalizedEnd) {
    if (totalWorkingDays.has(current.getUTCDay())) {
      count++
    }
    current.setUTCDate(current.getUTCDate() + 1)
  }

  return count
}

export const getDayOfWeek = date => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  return days[date.getUTCDay()] // Use getUTCDay instead of getDay
}

export const normaliseToUTC = date => {
  return new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() // Only keep year, month, and day
    )
  )
}

/**
 * Finds the closest working date to the given date, either the next or previous working day.
 *
 * @param {string|Date} inputDate - The date from which to find the closest working day.
 * @param {number} weekLength - The length of the week.
 *   - 5: Monday to Friday
 *   - 6: Monday to Saturday
 *   - 7: All days (Monday to Sunday)
 * @param {string} direction - The direction to search.
 *   - 'from': Find the next working day after the given date.
 *   - 'to': Find the previous working day before the given date.
 *
 * @returns {Date} The closest working date based on the parameters.
 *
 * @throws {Error} If the direction parameter is neither 'from' nor 'to'.
 */
export const getClosestWorkingDate = (inputDate, weekLength, direction) => {
  try {
    // Normalize the input date to UTC
    const date = normaliseToUTC(new Date(inputDate))

    if (direction === 'from') {
      return getNextWorkday(date, weekLength)
    } else if (direction === 'to') {
      return getPreviousWorkday(date, weekLength)
    } else {
      throw new Error("Invalid direction parameter. Use 'from' or 'to'.")
    }
  } catch (error) {
    console.error(`Error in getClosestWorkingDate: ${error.message}`)
    return null
  }
}

export const formatDateTemplate = (isoDate, template) => {
  try {
    const date = isoDate instanceof Date ? new Date(isoDate) : new Date(isoDate)

    // If date is invalid, return 'N/A'
    if (!(date instanceof Date) || isNaN(date.getTime())) return 'N/A'

    // Default to UK style date if template is not supplied or is blank
    let tpl = typeof template === 'string' && template.trim() ? template : 'DD/MM/YYYY'

    // Backwards-compat: map common date-fns-like tokens to our internal tokens
    const normalizeTemplate = s => {
      let out = s
      // Years
      out = out.replace(/yyyy/g, 'YYYY').replace(/yy/g, 'YY')
      // Weekday names
      out = out.replace(/EEEE/g, 'dddd').replace(/EEE/g, 'ddd')
      // Day of month 'dd' (avoid touching 'ddd'/'dddd')
      out = out.replace(/(^|[^d])dd(?!d)/g, '$1DD')
      // Hours: date-fns 'HH' means local 24h
      out = out.replace(/HH/g, 'hh')
      // Minutes: map occurrences like HH:mm or :mm to :mi
      out = out.replace(/([Hh]{1,2}):mm\b/g, '$1:mi')
      out = out.replace(/:mm\b/g, ':mi')
      return out
    }
    tpl = normalizeTemplate(tpl)

    // Helpers for timezone info
    const getOffset = d => {
      const offMin = -d.getTimezoneOffset() // invert to match +HH:MM for east of UTC
      const sign = offMin >= 0 ? '+' : '-'
      const abs = Math.abs(offMin)
      const hh = Math.floor(abs / 60)
      const mm = abs % 60
      return `${sign}${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`
    }

    const getTZShort = d => {
      try {
        const parts = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' }).formatToParts(d)
        const tz = parts.find(p => p.type === 'timeZoneName')?.value
        return tz || ''
      } catch {}
      return ''
    }

    const replacements = {
      // Year / Month / Day (UTC for numeric date parts)
      YYYY: date.getUTCFullYear().toString(),
      YY: date.getUTCFullYear().toString().slice(2),
      MM: (date.getUTCMonth() + 1).toString().padStart(2, '0'),
      mm: date.toLocaleString(undefined, { month: 'short' }),
      MMM: date.toLocaleString(undefined, { month: 'short' }),
      MMMM: date.toLocaleString(undefined, { month: 'long' }),
      DD: date.getUTCDate().toString().padStart(2, '0'),

      // Weekday (localised)
      dd: date.toLocaleString(undefined, { weekday: 'short' }),
      ddd: date.toLocaleString(undefined, { weekday: 'short' }),
      dddd: date.toLocaleString(undefined, { weekday: 'long' }),
      e: date.getDay().toString(), // 0-6 Sun..Sat
      E: (((date.getDay() + 6) % 7) + 1).toString(), // 1-7 Mon..Sun

      // Time (UTC vs Local)
      HH: date.getUTCHours().toString().padStart(2, '0'),
      hh: date.getHours().toString().padStart(2, '0'),
      MI: date.getUTCMinutes().toString().padStart(2, '0'),
      mi: date.getMinutes().toString().padStart(2, '0'),
      SS: date.getUTCSeconds().toString().padStart(2, '0'),
      ss: date.getSeconds().toString().padStart(2, '0'),

      // Timezone
      Z: getOffset(date),
      zzz: getTZShort(date)
    }

    // Build a regex that matches known tokens, longest-first to avoid partial matches (e.g. YYYY before YY)
    const tokens = Object.keys(replacements).sort((a, b) => b.length - a.length)
    const tokenRegex = new RegExp(tokens.join('|'), 'g')
    const formattedDate = tpl.replace(tokenRegex, match => replacements[match] ?? match)

    // If replacement produced unexpected tokens, fail-safe to 'N/A'
    if (typeof formattedDate !== 'string' || /NaN|undefined/.test(formattedDate)) return 'N/A'

    return formattedDate
  } catch (e) {
    // Any unexpected error should return 'N/A'
    return 'N/A'
  }
}

/**
 * Formats a date string based on a template, evaluated in a specific IANA time zone.
 *
 * Token semantics largely mirror formatDateTemplate, with this difference:
 * - Tokens representing "local" values (e.g. hh, mi, ss, dd, ddd, dddd, mm/MMM/MMMM, YYYY/YY, MM, DD)
 *   are resolved in the provided timeZone.
 * - Tokens representing UTC values (HH, MI, SS) are resolved from the UTC instant.
 *
 * @param {string|Date} isoDate - The date (ISO string or Date).
 * @param {string} template - The template string of tokens to apply.
 * @param {string} timeZone - IANA time zone identifier (e.g., 'Europe/London').
 * @returns {string} The formatted date string.
 */
export const formatDateTemplateInTimeZone = (isoDate, template, timeZone) => {
  try {
    const date = isoDate instanceof Date ? new Date(isoDate) : new Date(isoDate)
    if (!(date instanceof Date) || isNaN(date.getTime())) return 'N/A'

    let tpl = typeof template === 'string' && template.trim() ? template : 'DD/MM/YYYY'

    // Backwards-compat: map common date-fns-like tokens to our internal tokens
    const normalizeTemplate = s => {
      let out = s
      // Years
      out = out.replace(/yyyy/g, 'YYYY').replace(/yy/g, 'YY')
      // Weekday names
      out = out.replace(/EEEE/g, 'dddd').replace(/EEE/g, 'ddd')
      // Day of month 'dd' (avoid touching 'ddd'/'dddd')
      out = out.replace(/(^|[^d])dd(?!d)/g, '$1DD')
      // Hours: date-fns 'HH' means local 24h
      out = out.replace(/HH/g, 'hh')
      // Minutes: map occurrences like HH:mm or :mm to :mi
      out = out.replace(/([Hh]{1,2}):mm\b/g, '$1:mi')
      out = out.replace(/:mm\b/g, ':mi')
      return out
    }
    tpl = normalizeTemplate(tpl)

    // Build parts for the target timeZone
    const partsFmt = new Intl.DateTimeFormat(undefined, {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
      timeZoneName: 'short'
    })
    const parts = partsFmt.formatToParts(date)
    const getPart = type => parts.find(p => p.type === type)?.value

    const yearTZ = getPart('year')
    const monthTZ = getPart('month')
    const dayTZ = getPart('day')
    const hourTZ = getPart('hour')
    const minuteTZ = getPart('minute')
    const secondTZ = getPart('second')
    const weekdayShortTZ = date.toLocaleString(undefined, { timeZone, weekday: 'short' })
    const weekdayLongTZ = date.toLocaleString(undefined, { timeZone, weekday: 'long' })
    const monthShortTZ = date.toLocaleString(undefined, { timeZone, month: 'short' })
    const monthLongTZ = date.toLocaleString(undefined, { timeZone, month: 'long' })
    const tzShortName = getPart('timeZoneName') || ''

    // Compute numeric weekday indexes for the target time zone
    const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
    const weekdayNumJS = weekdayMap[weekdayShortTZ] ?? 0 // 0-6 Sun..Sat
    const weekdayNumISO = ((weekdayNumJS + 6) % 7) + 1 // 1-7 Mon..Sun

    // Compute offset string for the given zone at this instant
    const utcAsIfTZ = Date.UTC(
      parseInt(yearTZ, 10),
      parseInt(monthTZ, 10) - 1,
      parseInt(dayTZ, 10),
      parseInt(hourTZ, 10),
      parseInt(minuteTZ, 10),
      parseInt(secondTZ, 10)
    )
    const offsetMin = Math.round((utcAsIfTZ - date.getTime()) / 60000)
    const sign = offsetMin >= 0 ? '+' : '-'
    const abs = Math.abs(offsetMin)
    const offHH = Math.floor(abs / 60)
    const offMM = abs % 60
    const offsetStr = `${sign}${offHH.toString().padStart(2, '0')}:${offMM.toString().padStart(2, '0')}`

    const replacements = {
      // Local (target TZ) calendar fields
      YYYY: yearTZ,
      YY: (yearTZ || '').toString().slice(-2),
      MM: monthTZ,
      DD: dayTZ,

      // Local (target TZ) names
      mm: monthShortTZ,
      MMM: monthShortTZ,
      MMMM: monthLongTZ,
      dd: weekdayShortTZ,
      ddd: weekdayShortTZ,
      dddd: weekdayLongTZ,
      e: weekdayNumJS.toString(),
      E: weekdayNumISO.toString(),

      // Time: UTC versus local (target TZ)
      HH: date.getUTCHours().toString().padStart(2, '0'),
      MI: date.getUTCMinutes().toString().padStart(2, '0'),
      SS: date.getUTCSeconds().toString().padStart(2, '0'),
      hh: hourTZ,
      mi: minuteTZ,
      ss: secondTZ,

      // Timezone
      Z: offsetStr,
      zzz: tzShortName
    }

    const tokens = Object.keys(replacements).sort((a, b) => b.length - a.length)
    const tokenRegex = new RegExp(tokens.join('|'), 'g')
    const formattedDate = tpl.replace(tokenRegex, m => replacements[m] ?? m)
    if (typeof formattedDate !== 'string' || /NaN|undefined/.test(formattedDate)) return 'N/A'
    return formattedDate
  } catch (e) {
    return 'N/A'
  }
}

export const calculateSLAEnd = (
  startTime,
  slaHrs,
  holidays = [],
  returnLocalTime = false,
  includeSaturday = false,
  includeSunday = false
) => {
  try {
    let endTime = new Date(startTime)
    const workingHoursPerDay = 24
    let slaDays = Math.floor(slaHrs / workingHoursPerDay)
    let remainingHours = slaHrs % workingHoursPerDay

    // Adding whole days first
    while (slaDays > 0) {
      endTime.setDate(endTime.getDate() + 1)
      if (!includeSaturday && endTime.getDay() === 6) continue
      if (!includeSunday && endTime.getDay() === 0) continue

      const isHoliday = holidays.some(holiday => {
        const holidayDate = new Date(holiday)
        return (
          holidayDate.getDate() === endTime.getDate() &&
          holidayDate.getMonth() === endTime.getMonth() &&
          holidayDate.getFullYear() === endTime.getFullYear()
        )
      })
      if (isHoliday) continue

      slaDays--
    }

    // Now adding the remaining hours
    endTime = new Date(endTime.getTime() + remainingHours * 60 * 60 * 1000)

    // Checking if we landed on a weekend or holiday, and if so, push to next working day
    while (true) {
      if (!includeSaturday && endTime.getDay() === 6) {
        endTime.setDate(endTime.getDate() + 1)
        continue
      }
      if (!includeSunday && endTime.getDay() === 0) {
        endTime.setDate(endTime.getDate() + 1)
        continue
      }

      const isHoliday = holidays.some(holiday => {
        const holidayDate = new Date(holiday)
        return (
          holidayDate.getDate() === endTime.getDate() &&
          holidayDate.getMonth() === endTime.getMonth() &&
          holidayDate.getFullYear() === endTime.getFullYear()
        )
      })
      if (isHoliday) {
        endTime.setDate(endTime.getDate() + 1)
        continue
      }

      break
    }

    const returndate = returnLocalTime ? endTime.toString() : endTime.toISOString()

    //console.log("return date", returndate)
    return returndate
  } catch (error) {
    console.error(`Error timeUtils.calculateSLAEnd`, error.message)
  }
  return ''
}

export const timeDiffWorkingDays = (
  deadlineIso,
  pointInTimeIso = null,
  holidays = [],
  includeSaturday = false,
  includeSunday = false,
  startOfDay = '09:00',
  endOfDay = '17:00'
) => {
  const deadline = new Date(deadlineIso)
  let now = new Date()
  if (pointInTimeIso) now = new Date(pointInTimeIso)
  const startTime = startOfDay.split(':')
  const endTime = endOfDay.split(':')
  const workingMinutesPerDay = (parseInt(endTime[0], 10) - parseInt(startTime[0], 10)) * 60
  let totalMinutesDifference = 0

  // Function to check if a date is a working day
  const isWorkingDay = date => {
    const dayOfWeek = date.getDay()
    const isHoliday = holidays.includes(date.toISOString().split('T')[0])
    return !isHoliday && (dayOfWeek !== 6 || includeSaturday) && (dayOfWeek !== 0 || includeSunday)
  }

  // Function to calculate minutes for the first or last partial working day
  const calculatePartialWorkingDayMinutes = (date, isStart) => {
    const workStart = new Date(date)
    workStart.setHours(parseInt(startTime[0], 10), parseInt(startTime[1], 10), 0, 0)
    const workEnd = new Date(date)
    workEnd.setHours(parseInt(endTime[0], 10), parseInt(endTime[1], 10), 0, 0)

    if (isStart) {
      // For the start day, calculate from 'now' to 'workEnd'
      return now < workEnd ? Math.min(deadline - now, workEnd - now) / (60 * 1000) : 0
    } else {
      // For the deadline day, calculate from 'workStart' to 'deadline'
      return deadline > workStart ? Math.min(deadline - workStart, deadline - workStart) / (60 * 1000) : 0
    }
  }

  let isOverdue = now > deadline

  // Start calculation
  if (!isOverdue) {
    let currentDate = now
    while (currentDate <= deadline) {
      if (isWorkingDay(currentDate)) {
        if (currentDate.toDateString() === now.toDateString()) {
          totalMinutesDifference += calculatePartialWorkingDayMinutes(currentDate, true)
        } else if (currentDate.toDateString() === deadline.toDateString()) {
          totalMinutesDifference += calculatePartialWorkingDayMinutes(currentDate, false)
        } else {
          totalMinutesDifference += workingMinutesPerDay
        }
      }
      currentDate = new Date(currentDate.setDate(currentDate.getDate() + 1))
    }
  } else {
    // Calculate only if the deadline date is a working day
    if (isWorkingDay(deadline)) {
      totalMinutesDifference =
        calculatePartialWorkingDayMinutes(deadline, false) - calculatePartialWorkingDayMinutes(now, true)
    }
    totalMinutesDifference = -Math.abs(totalMinutesDifference) // Ensure totalMinutesDifference is negative
  }

  const absTotalMinutes = Math.abs(totalMinutesDifference)
  const days = Math.floor(absTotalMinutes / workingMinutesPerDay)
  const remainingMinutes = absTotalMinutes % workingMinutesPerDay
  const hours = Math.floor(remainingMinutes / 60)
  const mins = remainingMinutes % 60

  const displayParts = []
  if (days > 0) displayParts.push(`${days} day${days !== 1 ? 's' : ''}`)
  if (hours > 0) displayParts.push(`${hours} hour${hours !== 1 ? 's' : ''}`)
  if (mins > 0) displayParts.push(`${Math.floor(mins)} minute${mins !== 1 ? 's' : ''}`)
  const display = displayParts.length > 0 ? displayParts.join(', ') : '0 minutes'

  return {
    isOverdue,
    totalMinutes: Math.floor(totalMinutesDifference),
    days: isOverdue ? -days : days,
    hours: isOverdue ? -hours : hours,
    mins: isOverdue ? -Math.floor(mins) : Math.floor(mins),
    display
  }
}

export const isoToLocalDate = isoStringIn => {
  let date = new Date(isoStringIn)

  let day = date.getDate() // Fetch the day.
  day = day < 10 ? '0' + day : day // Add a leading zero if necessary.

  let month = date.getMonth() + 1 // Fetch the month (note: JavaScript counts months from 0-11, not 1-12).
  month = month < 10 ? '0' + month : month // Add a leading zero if necessary.

  let year = date.getFullYear() // Fetch the year.

  let formattedDate = day + '/' + month + '/' + year
  return formattedDate
}

export const isoToLocalDateTime = isoStringin => {}

/**
 * Calculates the time difference between a given ISO date string and the current date.
 * Returns an object containing the difference in days, hours, minutes, and other related info.
 *
 * @param {string} isoDateString - The target date in ISO format.
 * @returns {Object} An object containing:
 *  - {number} days: The difference in days (signed).
 *  - {number} hours: The difference in hours (signed).
 *  - {number} minutes: The difference in minutes (signed).
 *  - {number} totalHours: The total difference in hours (signed).
 *  - {number} remainingMinutes: The remaining minutes (signed).
 *  - {string} display: A human-readable string representing the difference.
 *  - {boolean} isOverdue: A flag indicating if the target date is in the past.
 */
export const getTimeDifferenceObject = isoDateString => {
  if (!isoDateString) return '...'

  const targetDate = new Date(isoDateString)
  const currentDate = new Date()

  let differenceInMilliseconds = targetDate - currentDate
  const sign = differenceInMilliseconds < 0 ? -1 : 1
  differenceInMilliseconds = Math.abs(differenceInMilliseconds)

  const days = Math.floor(differenceInMilliseconds / (1000 * 60 * 60 * 24))
  differenceInMilliseconds -= days * (1000 * 60 * 60 * 24)

  const hours = Math.floor(differenceInMilliseconds / (1000 * 60 * 60))
  differenceInMilliseconds -= hours * (1000 * 60 * 60)

  const minutes = Math.floor(differenceInMilliseconds / (1000 * 60))
  differenceInMilliseconds -= minutes * (1000 * 60)

  const totalHours = (days * 24 + hours) * sign
  const isOverdue = sign === -1

  const remainingMinutes = minutes * sign

  const result = {
    days: days * sign,
    hours: hours * sign,
    minutes: minutes * sign,
    totalHours: totalHours,
    remainingMinutes: remainingMinutes,
    display: `${isOverdue ? '-' : ''}D:${days} H:${hours} M:${minutes}`,
    isOverdue: isOverdue
  }
  return result
}

export const timeDifferenceAsString = (isoStringin, thresholdInDays = null) => {
  if (isoStringin) {
    let now = new Date()
    let date = new Date(isoStringin)

    let differenceInMilliseconds = date - now

    if (isNaN(differenceInMilliseconds)) {
      return 'Invalid date'
    }

    let isPast = differenceInMilliseconds < 0
    differenceInMilliseconds = Math.abs(differenceInMilliseconds)

    let days = Math.floor(differenceInMilliseconds / (1000 * 60 * 60 * 24))
    let hours = Math.floor((differenceInMilliseconds / (1000 * 60 * 60)) % 24)
    let minutes = Math.floor((differenceInMilliseconds / (1000 * 60)) % 60)

    let daysStr = days === 1 ? 'day' : 'days'
    let hoursStr = hours === 1 ? 'hr' : 'hrs'
    let minutesStr = minutes === 1 ? 'min' : 'mins'

    let result = ''

    if (days > 0) {
      result += `${days}${daysStr} `
    }
    if ((thresholdInDays === null || days <= thresholdInDays) && hours > 0) {
      result += `${hours}${hoursStr} `
    }
    if ((days === 0 && hours === 0) || thresholdInDays === null) {
      result += `${minutes}${minutesStr}`
    }

    return isPast ? `${result.trim()} ago` : `in ${result.trim()}`
  }
  return 'NA'
}

export const timeDifferenceAsDays = isoStringin => {
  if (isoStringin) {
    let now = new Date()
    let date = new Date(isoStringin)

    let differenceInMilliseconds = date - now

    let days = Math.floor(differenceInMilliseconds / 1000 / 60 / 60 / 24)

    return Math.abs(days)
  }
  return 0
}

export const rangeAnalysis = (
  startDate,
  endDate,
  { excludeChristmas = false, bankHolidays = [], includeSaturday = false, includeSunday = false } = {}
) => {
  //console.log('??? rangeAnalysis', startDate, endDate)
  const parseDate = d => {
    if (d instanceof Date) return d

    if (typeof d === 'string') {
      // ISO format: YYYY-MM-DD
      const isoMatch = d.match(/^(\d{4})-(\d{2})-(\d{2})$/)
      if (isoMatch) {
        const [, year, month, day] = isoMatch
        return new Date(+year, +month - 1, +day)
      }

      // DD/MM/YYYY format
      const dmMatch = d.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
      if (dmMatch) {
        const [, day, month, year] = dmMatch
        return new Date(+year, +month - 1, +day)
      }
    }

    return new Date(d)
  }

  const start = parseDate(startDate)
  const end = parseDate(endDate)

  let totalDays = 0
  let workingDays = 0
  let current = new Date(start)

  while (current <= end) {
    totalDays++
    const day = current.getDay()
    const isWeekend = (day === 0 && !includeSunday) || (day === 6 && !includeSaturday)

    const isChristmasWeek =
      excludeChristmas &&
      ((current.getMonth() === 11 && current.getDate() >= 25) || (current.getMonth() === 0 && current.getDate() <= 1))

    const isBankHoliday = bankHolidays.some(holiday => {
      const h = parseDate(holiday)
      return (
        h.getFullYear() === current.getFullYear() &&
        h.getMonth() === current.getMonth() &&
        h.getDate() === current.getDate()
      )
    })

    if (!isWeekend && !isChristmasWeek && !isBankHoliday) workingDays++
    current.setDate(current.getDate() + 1)
  }

  const daysOff = totalDays - workingDays
  const weeks = Math.floor(totalDays / 7)
  const floatWeeks = workingDays / 7

  const output = { weeks, workingDays, totalDays, daysOff, floatWeeks }

  //console.log('DateRange output', output)

  return output
}
