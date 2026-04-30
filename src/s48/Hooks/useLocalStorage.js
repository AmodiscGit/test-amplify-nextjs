import { useState } from 'react'

/**
 * Custom hook for managing state synced with local storage.
 *
 * @param {string} key - The key under which to store the value in local storage.
 * @param {any} initialValue - Initial value or a function that returns it.
 * @returns {Array} - Returns the current state and a function to update it.
 */
export const useLocalStorage = (key, initialValue) => {
  // Initialize the state with the value from local storage or the initial value
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      // Parse stored json or if none return initialValue
      return item ? JSON.parse(item) : initialValue
    } catch (error) {
      console.error('Error reading localStorage key “' + key + '”: ', error)
      return initialValue
    }
  })

  // Function to set the state and update local storage
  const setValue = value => {
    try {
      // Allow value to be a function so we have same API as useState
      const valueToStore = value instanceof Function ? value(storedValue) : value
      // Save state
      setStoredValue(valueToStore)
      // Save to local storage
      window.localStorage.setItem(key, JSON.stringify(valueToStore))
    } catch (error) {
      console.error('Error setting localStorage key “' + key + '”: ', error)
    }
  }

  return [storedValue, setValue]
}
