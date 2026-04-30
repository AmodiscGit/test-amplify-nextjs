/**
 * Utility: Fetch with automatic retry and exponential backoff
 * Handles rate limiting (429) and temporary failures (5xx)
 */

/**
 * Retry fetch with exponential backoff
 * @param {string} url - URL to fetch
 * @param {Object} options - Fetch options
 * @param {number} maxRetries - Max retry attempts (default: 5)
 * @param {number} initialDelayMs - Initial delay in milliseconds (default: 1000)
 * @returns {Promise<Response>} Fetch response
 */
export async function fetchWithRetry(url, options = {}, maxRetries = 5, initialDelayMs = 1000) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      
      // Success - return response
      if (response.ok) {
        return response;
      }
      
      // 429 (Too Many Requests) or 5xx errors - retry
      if (response.status === 429 || (response.status >= 500 && response.status < 600)) {
        const retryAfter = response.headers.get('Retry-After');
        const delayMs = calculateBackoffDelay(attempt, initialDelayMs, retryAfter);
        
        console.warn(`⚠️ [Retry] Status ${response.status} on attempt ${attempt}/${maxRetries}. Retrying in ${delayMs}ms...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
        continue;
      }
      
      // Other error - don't retry, return response for caller to handle
      return response;
    } catch (error) {
      lastError = error;
      
      // Network error - retry with backoff
      const delayMs = calculateBackoffDelay(attempt, initialDelayMs);
      console.warn(`⚠️ [Retry] Network error on attempt ${attempt}/${maxRetries}: ${error.message}. Retrying in ${delayMs}ms...`);
      
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
  }
  
  throw lastError || new Error(`Failed after ${maxRetries} attempts`);
}

/**
 * Calculate exponential backoff delay with jitter
 * @param {number} attempt - Current attempt number (1-indexed)
 * @param {number} initialDelayMs - Initial delay
 * @param {string} retryAfter - Optional Retry-After header value
 * @returns {number} Delay in milliseconds
 */
function calculateBackoffDelay(attempt, initialDelayMs = 1000, retryAfter = null) {
  // If server specifies Retry-After, use that
  if (retryAfter) {
    // Could be seconds or HTTP date - just parse as number of seconds
    const seconds = parseInt(retryAfter, 10);
    if (!isNaN(seconds)) {
      return seconds * 1000;
    }
  }
  
  // Exponential backoff: 1s, 2s, 4s, 8s, 16s...
  const exponentialDelay = initialDelayMs * Math.pow(2, attempt - 1);
  
  // Add jitter (±10%)
  const jitter = exponentialDelay * 0.1 * (Math.random() * 2 - 1);
  const delayMs = Math.max(500, exponentialDelay + jitter); // Min 500ms
  
  return Math.round(delayMs);
}

/**
 * Fetch with retry specifically for JSON endpoints
 * Automatically retries and parses JSON response
 */
export async function fetchJsonWithRetry(url, options = {}, maxRetries = 5, initialDelayMs = 1000) {
  const response = await fetchWithRetry(url, options, maxRetries, initialDelayMs);
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `API Error (${response.status}): ${response.statusText}`);
  }
  
  return response.json();
}
