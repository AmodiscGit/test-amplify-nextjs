import { cacheInstance } from './cache'
let cacheCollection = {}

export const getCacheInstance = (cacheName, items = 1000) => {
  if (cacheCollection[cacheName]) {
    return cacheCollection[cacheName]
  }
  else {
    const newCache = cacheInstance(items, 'cacheName')
    cacheCollection[cacheName] = newCache
    return newCache
  }
}
