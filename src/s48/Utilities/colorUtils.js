export const stringToColor = (str, tone = 'light') => {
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
