export const processTemplate = (template, data) => {
  return template.replace(/\${(.*?)}/g, (_, path) => {
    const value = getPropertyByPath(path, data)
    return value !== undefined ? value : ''
  })
}

export const getPropertyByPath = (path, data) => {
  return path.split('.').reduce((acc, part) => {
    if (acc && acc[part] !== undefined) {
      return acc[part]
    }
    return undefined
  }, data)
}
