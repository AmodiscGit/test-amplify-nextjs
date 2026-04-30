/**
 * Global flag to pause subscriptions during file uploads
 * Prevents GraphQL subscription loops from blocking the event loop
 * during concurrent batch saves and file uploads
 */

let isUploadInProgress = false;

/**
 * Set the upload in progress flag
 * @param {boolean} value - true to pause subscriptions, false to resume
 */
export const setUploadInProgress = (value) => {
  isUploadInProgress = value;
  console.log(`[uploadInProgress] Flag set to: ${value}`);
};

/**
 * Get the current upload in progress flag
 * @returns {boolean} true if upload is in progress, false otherwise
 */
export const getUploadInProgress = () => {
  return isUploadInProgress;
};
