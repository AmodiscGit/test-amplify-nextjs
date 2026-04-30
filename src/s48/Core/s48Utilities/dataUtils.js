import { HmacSHA256, enc } from 'crypto-js'

/**
 * Generates a short, unique identifier using HmacSHA256 and Base64 encoding.
 *
 * @param {number} length - The desired length of the unique identifier. Default is 8.
 * @param {string} secretKey - A secret key used for HMAC generation. It's recommended to keep this key secure.
 * @returns {string} A URL-safe, Base64-encoded unique identifier of the specified length.
 */
export const generateUniqueId = (length = 8, secretKey = 'aB3dE5fG7hJ9kLmN1pQrStUvWxYz0123') => {
  // Ensure the length is a positive integer
  if (length <= 0) {
    throw new Error('Length must be a positive integer')
  }

  // Create a unique message using current timestamp and a random number
  const message = `${Date.now()}-${Math.random()}`

  // Generate HMAC-SHA256 hash of the message using the secret key
  const hash = HmacSHA256(message, secretKey)

  // Encode the hash to Base64
  let base64 = enc.Base64.stringify(hash)
    .replace(/\+/g, '-') // Replace '+' with '-'
    .replace(/\//g, '_') // Replace '/' with '_'
    .replace(/=+$/, '') // Remove padding '='

  // Ensure the Base64 string is long enough
  if (base64.length < length) {
    // If not, recursively generate a longer hash
    return generateUniqueId(length, secretKey)
  }

  // Return the substring of the desired length
  return base64.substring(0, length)
}
