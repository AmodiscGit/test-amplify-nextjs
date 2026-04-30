/**
 * UUID Utility - Generate client-side unique IDs
 * Uses crypto.randomUUID() with fallback to nanoid for browser compatibility
 */

/**
 * Generate a v4 UUID
 * Tries to use native crypto.randomUUID(), falls back to manual generation
 * @returns {string} A unique UUID string
 */
export const generateUUID = () => {
  // Try native implementation first (available in modern browsers)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  // Fallback: manual UUID v4 generation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/**
 * Generate a short, readable ID for temporary objects
 * Format: temp-{timestamp}-{random}
 * @returns {string} A temporary ID
 */
export const generateTempId = () => {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 8)
  return `temp-${timestamp}-${random}`
}

/**
 * Check if an ID is a temporary UUID
 * @param {string} id - The ID to check
 * @returns {boolean} True if the ID starts with 'temp-' or is a UUID-like format
 */
export const isTempId = (id) => {
  if (!id) return false
  return id.startsWith('temp-') || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}
