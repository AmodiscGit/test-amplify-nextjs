/**
 * Poll job status until complete or max retries reached
 * @param {string} jobId - The job ID to poll
 * @param {Object} options - Polling options
 * @param {number} options.maxRetries - Maximum number of poll attempts (default: 120 for 10 min with 5s intervals)
 * @param {number} options.pollingInterval - Milliseconds between polls (default: 5000 = 5 seconds)
 * @param {Function} options.onProgress - Callback on each poll update: (status, progress) => void
 * @returns {Promise<Object>} Complete job result or throws error if failed/timeout
 */
export async function pollJobStatus(jobId, options = {}) {
  const {
    maxRetries = 120, // 120 * 5s = 10 minutes
    pollingInterval = 5000,
    onProgress = null,
  } = options;

  let attemptCount = 0;
  
  const poll = async () => {
    attemptCount++;
    
    try {
      console.log(`[Poll] Attempt ${attemptCount}/${maxRetries} - Fetching job status for ${jobId}`);
      
      const response = await fetch(`/api/analysis-job-status?jobId=${jobId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`API returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      console.log(`[Poll] Status: ${data.status}`, data);

      // Invoke progress callback if provided
      if (onProgress) {
        onProgress(data.status, {
          attempt: attemptCount,
          maxRetries,
          jobId,
          data,
        });
      }

      // Job complete - return result
      if (data.status === 'completed' || data.status === 'success') {
        console.log(`✅ [Poll] Job completed after ${attemptCount} attempts`);
        return data.result || data.data || data;
      }

      // Job failed
      if (data.status === 'failed' || data.status === 'error') {
        throw new Error(data.error || data.message || 'Job failed');
      }

      // Still processing - check if we should retry
      if (attemptCount >= maxRetries) {
        throw new Error(
          `Job polling timeout after ${attemptCount} attempts (${(attemptCount * pollingInterval) / 1000}s)`
        );
      }

      // Wait and poll again
      console.log(`[Poll] Job still processing (${data.status}), retrying in ${pollingInterval}ms...`);
      await new Promise(resolve => setTimeout(resolve, pollingInterval));
      
      return poll();
      
    } catch (error) {
      console.error(`[Poll] Error on attempt ${attemptCount}:`, error.message);
      
      // Retry on network errors, but not on fatal errors
      if (attemptCount < maxRetries && error.message.includes('fetch')) {
        await new Promise(resolve => setTimeout(resolve, pollingInterval));
        return poll();
      }
      
      throw error;
    }
  };

  return poll();
}

/**
 * Poll job status until complete or max retries reached
 * @param {string} jobId - The job ID to poll
 * @param {Object} options - Polling options
 * @param {number} options.maxRetries - Maximum number of poll attempts (default: 120)
 * @param {number} options.pollingInterval - Milliseconds between polls (default: 5000)
 * @param {Function} options.onProgress - Progress callback: (status, progress) => void
 * @returns {Promise<Object>} Complete job result or throws error if failed/timeout
 */
export async function pollJobStatusWithBackoff(jobId, options = {}) {
  const { onProgress = null } = options;
  
  let attemptCount = 0;
  const maxRetries = 60;
  let delayMs = 1000;
  const maxDelayMs = 30000;
  
  const poll = async () => {
    attemptCount++;
    
    try {
      console.log(`[Poll-Backoff] Attempt ${attemptCount}/${maxRetries} - Fetching job ${jobId}`);
      
      const response = await fetch(`/api/analysis-job-status?jobId=${jobId}`);
      
      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      const data = await response.json();
      
      if (onProgress) {
        onProgress(data.status, { attempt: attemptCount, data });
      }

      // Complete
      if (data.status === 'completed' || data.status === 'success') {
        console.log(`✅ [Poll-Backoff] Completed after ${attemptCount} attempts`);
        return data.result || data.data || data;
      }

      // Failed
      if (data.status === 'failed' || data.status === 'error') {
        throw new Error(data.error || 'Job failed');
      }

      // Max retries reached
      if (attemptCount >= maxRetries) {
        throw new Error(`Polling timeout after ${attemptCount} attempts`);
      }

      // Wait with exponential backoff
      const waitTime = Math.min(delayMs, maxDelayMs);
      console.log(`[Poll-Backoff] Retrying in ${waitTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      
      // Exponential backoff
      delayMs = Math.min(delayMs * 1.5, maxDelayMs);
      
      return poll();
      
    } catch (error) {
      console.error(`[Poll-Backoff] Error:`, error.message);
      throw error;
    }
  };

  return poll();
}
