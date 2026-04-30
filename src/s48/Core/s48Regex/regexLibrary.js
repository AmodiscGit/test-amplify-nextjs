export const regexLibrary = [
  {
    name: 'email',
    pattern: '^(?:$|[A-Za-z0-9_.+-]+@[A-Za-z0-9-]+\\.(?:com|co\\.uk|org|net|edu|gov))$',
    message: 'Invalid email format'
  },
  {
    name: 'phone',
    pattern: '/^\\+?[0-9]{1,4}?[-.\\s]?\\(?[0-9]{1,3}?\\)?[-.\\s]?[0-9]{3}[-.\\s]?[0-9]{4,6}$/',
    message: 'Invalid phone number format'
  },
  {
    name: 'url',
    pattern: '/^(https?:\\/\\/)?([\\w.-]+)\\.([a-zA-Z]{2,})([\\/\\w .-]*)*\\/?$/',
    message: 'Invalid URL format'
  }
]
