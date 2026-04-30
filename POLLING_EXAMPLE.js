/**
 * EXAMPLE: How to poll Phase 2 job status in your component
 * 
 * After calling generateDetailedAnalysis() and getting isAsync: true,
 * use this polling approach:
 */

// ❌ OLD - Don't do this anymore:
// generateDetailedAnalysis().then(result => {
//   if (result.isAsync) {
//     // Stuck here with no way to get results
//     console.log('Job queued:', result.jobId);
//   }
// });

// ✅ NEW - Use polling instead:

import { generateDetailedAnalysis } from '@/services/caseStructureService';
import { pollJobStatusWithBackoff } from '@/utils/pollJobStatus';

async function runPhase2Analysis(transcript, topic, editedSubheadings, audience) {
  try {
    // Step 1: Start Phase 2 (will queue to Lambda if large)
    console.log('Starting Phase 2...');
    const response = await generateDetailedAnalysis(
      transcript,
      topic,
      editedSubheadings,
      audience
    );

    // Step 2: Check if it's async
    if (response.isAsync) {
      console.log('✅ Job queued! Job ID:', response.jobId);
      console.log('📋 Polling URL:', response.pollingUrl);
      
      // Step 3: Poll for results with progress callback
      try {
        const result = await pollJobStatusWithBackoff(response.jobId, {
          onProgress: (status, progress) => {
            console.log(`Status: ${status} (Attempt ${progress.attempt})`);
            // Update UI: show "Processing..." spinner
            // updateProgressUI(status, progress.attempt);
          },
        });
        
        console.log('✅ Analysis complete!');
        console.log('Result:', result);
        
        // Use the result (result.data or result.result)
        const analysisData = result.result || result.data || result;
        return analysisData;
        
      } catch (pollError) {
        console.error('❌ Polling failed:', pollError);
        // Show error to user
        throw pollError;
      }
    }
    
    // Step 2b: If response is synchronous (small transcript), return immediately
    else {
      console.log('✅ Analysis completed synchronously');
      return response.data;
    }
    
  } catch (error) {
    console.error('❌ Phase 2 error:', error);
    throw error;
  }
}

// USAGE in a React component:
// 
// async function handlePhase2Click() {
//   setLoading(true);
//   setStatus('Processing...');
//   
//   try {
//     const result = await runPhase2Analysis(
//       transcript,
//       topic,
//       editedSubheadings,
//       audience
//     );
//     
//     setAnalysisResult(result);
//     setStatus('Complete!');
//   } catch (error) {
//     setStatus(`Error: ${error.message}`);
//   } finally {
//     setLoading(false);
//   }
// }

// ADVANCED: Custom polling with your own status UI
import { pollJobStatus } from '@/utils/pollJobStatus';

async function advancedPolling(jobId) {
  const result = await pollJobStatus(jobId, {
    maxRetries: 120,        // 120 * 5s = 10 minutes max
    pollingInterval: 5000,  // Poll every 5 seconds
    onProgress: (status, progress) => {
      // Update UI on each poll
      const { attempt, maxRetries, data } = progress;
      const percentage = Math.round((attempt / maxRetries) * 100);
      console.log(`Progress: ${percentage}% (${attempt}/${maxRetries})`);
      
      // Show to user:
      // <div>Status: {status} ({attempt}/{maxRetries})</div>
      
      // Or show spinner with count:
      // <Spinner message={`Processing... ${attempt}/${maxRetries}`} />
    },
  });
  
  return result;
}
