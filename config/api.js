/**
 * API Configuration
 * Centralized configuration for API endpoints
 */

// Lambda API Gateway endpoint (vfp-api-proxy in AWS Console)
// Region: eu-west-3
// This is the production endpoint that handles:
// - /queue-analysis (sync for small files, async for large files)
// - /analysis-status (check job status)
// - /queue-transcription (queue transcription jobs)
// - /transcription-status (check transcription status)
const LAMBDA_API_ENDPOINT = 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com';

// Video Reporting Configuration
const VIDEO_REPORT_CONFIG = {
  // Number of serious reports (privacy, sensitive content) to trigger auto-hide
  SERIOUS_REPORT_THRESHOLD: 3,
  // Total number of reports to trigger auto-hide
  TOTAL_REPORT_THRESHOLD: 5,
  // Email notification sender
  NOTIFICATION_SENDER: 'noreply@vfp-studio.com',
  // Report reasons
  REPORT_REASONS: [
    { value: 'sensitive_content', label: 'Sensitive/Identifiable content' },
    { value: 'privacy_violation', label: 'Privacy violation (faces, names, voices)' },
    { value: 'inappropriate', label: 'Inappropriate/Graphic content' },
    { value: 'incorrect_info', label: 'Factually incorrect information' },
    { value: 'other', label: 'Other (please describe)' }
  ],
  // Serious report types that count toward serious threshold
  SERIOUS_REASONS: ['sensitive_content', 'privacy_violation']
};

module.exports = {
  LAMBDA_API_ENDPOINT,
  VIDEO_REPORT_CONFIG,
};
