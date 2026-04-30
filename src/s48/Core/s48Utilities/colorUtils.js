export const stringToColor = (str, tone = 'light') => {
  // Defensive: normalize input to a string to prevent length access errors
  if (str == null) {
    str = ''
  } else if (typeof str !== 'string') {
    try {
      str = String(str)
    } catch (e) {
      str = ''
    }
  }

  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }

  let color = '#'
  for (let i = 0; i < 3; i++) {
    let value = (hash >> (i * 8)) & 0xff
    if (tone === 'light') {
      value = Math.floor((value + 255) / 2) // lighten
    } else if (tone === 'dark') {
      value = Math.floor(value / 2) // darken
    }
    color += ('00' + value.toString(16)).substr(-2)
  }

  return color
}
