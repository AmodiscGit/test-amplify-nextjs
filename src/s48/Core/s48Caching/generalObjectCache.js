import { cacheInstance } from './cache';
//the cache object is: objectDataCache

// Initialize the cache and set up the event listener
export const objectDataCache = cacheInstance(5000, 'objectDataCache');

export const clearObjectFromCache = (obId) => {
  console.log(`Clearing object from cache`, obId)
  objectDataCache.delete(obId)
}
