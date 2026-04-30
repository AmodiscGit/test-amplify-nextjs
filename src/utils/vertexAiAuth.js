/**
 * Vertex AI OAuth2 Authentication
 * Generates access tokens from service account credentials for Vertex AI API calls
 */

import { GoogleAuth } from 'google-auth-library';

let authClient = null;

/**
 * Initialize the Google Auth client with service account credentials
 * @returns {GoogleAuth} Initialized auth client
 */
function initializeAuth() {
  if (authClient) {
    return authClient;
  }

  // Parse service account JSON from environment variable
  const serviceAccountJson = process.env.GOOGLE_CLOUD_CREDENTIALS;
  
  console.log('[VertexAI Auth] initializeAuth() called');
  console.log('[VertexAI Auth] GOOGLE_CLOUD_CREDENTIALS present:', serviceAccountJson ? 'YES' : 'NO');
  console.log('[VertexAI Auth] GOOGLE_CLOUD_CREDENTIALS length:', serviceAccountJson ? serviceAccountJson.length : 0);
  
  if (!serviceAccountJson) {
    const errorMsg = 'GOOGLE_CLOUD_CREDENTIALS environment variable is not set. ' +
      'Please provide service account JSON.';
    console.error('[VertexAI Auth] ' + errorMsg);
    throw new Error(errorMsg);
  }

  let credentials;
  try {
    credentials = JSON.parse(serviceAccountJson);
    console.log('[VertexAI Auth] Service account JSON parsed successfully');
    console.log('[VertexAI Auth] Project ID:', credentials.project_id);
    console.log('[VertexAI Auth] Client email:', credentials.client_email);
  } catch (err) {
    const errorMsg = `Failed to parse GOOGLE_CLOUD_CREDENTIALS: ${err.message}`;
    console.error('[VertexAI Auth] ' + errorMsg);
    throw new Error(errorMsg);
  }

  authClient = new GoogleAuth({
    credentials,
    scopes: [
      'https://www.googleapis.com/auth/cloud-platform',
      'https://www.googleapis.com/auth/generative-language',
    ],
  });

  console.log('[VertexAI Auth] Initialized with service account:', credentials.client_email);
  return authClient;
}

/**
 * Get a fresh access token for Vertex AI API requests
 * @returns {Promise<string>} OAuth2 access token
 */
export async function getVertexAiAccessToken() {
  try {
    const auth = initializeAuth();
    const token = await auth.getAccessToken();
    
    if (!token) {
      throw new Error('Failed to obtain access token');
    }
    
    console.log('[VertexAI Auth] Access token obtained successfully');
    return token;
  } catch (error) {
    console.error('[VertexAI Auth] Error obtaining access token:', error.message);
    throw error;
  }
}

/**
 * Get project ID from service account credentials
 * @returns {string} Google Cloud project ID
 */
export function getProjectId() {
  try {
    const serviceAccountJson = process.env.GOOGLE_CLOUD_CREDENTIALS;
    
    if (!serviceAccountJson) {
      throw new Error('GOOGLE_CLOUD_CREDENTIALS environment variable not set');
    }
    
    const credentials = JSON.parse(serviceAccountJson);
    const projectId = credentials.project_id;
    
    if (!projectId) {
      throw new Error('Project ID (project_id field) not found in credentials');
    }
    
    return projectId;
  } catch (error) {
    console.error('[VertexAI Auth] Error getting project ID:', error.message);
    throw error;
  }
}

/**
 * Build Vertex AI API endpoint URL
 * @param {string} projectId - Google Cloud project ID
 * @param {string} region - Cloud region (e.g., 'us-central1', 'europe-west3')
 * @param {string} modelId - Model identifier (e.g., 'gemini-2.0-flash')
 * @returns {string} Full Vertex AI endpoint URL
 */
export function buildVertexAiEndpoint(projectId, region = 'us-central1', modelId = 'gemini-2.5-flash') {
  return `https://${region}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${region}/publishers/google/models/${modelId}:generateContent`;
}
