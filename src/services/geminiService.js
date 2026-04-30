/**
 * Gemini Service - Handles API calls to Google's Generative AI
 * Now uses server-side /api/analyze-transcript route to protect API key
 */

import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'
import { setCaseObjectId, setAnalysisId, setSaveStatus } from 'src/s48/Store/slices/caseInfo'
import { batchSaveAllObjects, saveAnalysisOutputToS48, uploadVideoFilesToS3, uploadAudioFilesToS3, cleanupTemporaryS3Files } from './s48BatchSaveService'
import { setUploadInProgress } from 'src/s48/Core/s48Caching/uploadInProgress'
import { startUpload, updateUploadProgress, completeFileUpload, endUpload } from 'src/s48/Store/slices/uploadProgress'
import { parseGeminiAnalysis } from 'src/utils/parseGeminiAnalysis'
import { fetchWithRetry } from 'src/utils/retryFetch'

const API_BASE_URL = 'https://64918wqp1e.execute-api.eu-west-3.amazonaws.com/prod';

const buildApiUrl = (path) => `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

export const analyzeTranscriptWithGemini = async (transcript, caseObjectId = null, userId = null, caseName = null) => {
  try {
    console.log('Sending transcript to server for Gemini analysis...');

    // Call Lambda to queue analysis job (async with SQS)
    const queueUrl = buildApiUrl('/queue-analysis');
    const queueResponse = await fetch(queueUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        transcript,
        caseObjectId,
        userId,
        caseName,
      }),
    });

    if (!queueResponse.ok) {
      const errorData = await queueResponse.json().catch(() => ({}));
      console.error('[Client] Queue analysis error:', {
        status: queueResponse.status,
        error: errorData,
      });
      throw new Error(`Failed to queue analysis: ${errorData.error || queueResponse.statusText}`);
    }

    const queueData = await queueResponse.json();
    const analysisJobId = queueData.jobId;
    
    console.log(`✓ Analysis queued with jobId: ${analysisJobId}`);
    console.log('Polling for analysis completion...');
    
    // Poll for analysis completion
    const analysisResult = await pollAnalysisStatus(analysisJobId);
    
    if (!analysisResult || !analysisResult.analysis) {
      throw new Error('Invalid analysis result');
    }

    console.log('✅ Gemini analysis succeeded! Processing results...');
    
    // ✅ GEMINI ANALYSIS SUCCEEDED - Now save all pending objects to S48 backend
    console.log('🔄 Starting batch save...');
    
    // Get current state
    const currentState = store.getState();
    const caseInfo = currentState.caseInfo;
    const pendingObjects = currentState.pendingObjects;
    
    // ✅ DEBUG: Log the full pendingObjects state BEFORE batch save
    console.log('🔍 DIAGNOSTIC: Full pendingObjects state:', {
      videoSteps: pendingObjects?.videoSteps ? `${pendingObjects.videoSteps.length} steps` : 'undefined/null',
      audioObjects: pendingObjects?.audioObjects ? `${pendingObjects.audioObjects.length} objects` : 'undefined/null',
      mcqObjects: pendingObjects?.mcqObjects ? `${pendingObjects.mcqObjects.length} objects` : 'undefined/null',
      quickfireObjects: pendingObjects?.quickfireObjects ? `${pendingObjects.quickfireObjects.length} objects` : 'undefined/null',
      fullObject: JSON.stringify(pendingObjects, null, 2)
    });
    
    if (caseInfo?.tempCaseId) {
      try {
        console.log('🔄 Starting batch save with tempCaseId:', caseInfo.tempCaseId);
        
        // 🔴 PAUSE SUBSCRIPTIONS: Set flag before batch save + uploads
        setUploadInProgress(true);
        console.log('🔴 [UPLOAD SEQUENCE] Paused subscriptions for batch save + file uploads');
        
        // Batch save all pending objects and get real obIds
        const batchResult = await batchSaveAllObjects(
          caseInfo.tempCaseId,
          {
            case: caseInfo.case,
            surgeon: caseInfo.surgeon,
            hospital: caseInfo.hospital,
            procedureDate: caseInfo.procedureDate,
            participant: caseInfo.participant
          },
          userId,
          pendingObjects
        );

        // Check if batch save was successful
        if (!batchResult?.caseObjectId) {
          throw new Error('Batch save did not return real caseObjectId');
        }
        
        console.log('✅ Batch save successful! Real caseObjectId:', batchResult.caseObjectId);
        
        // Update Redux with real caseObjectId
        store.dispatch(setCaseObjectId(batchResult.caseObjectId));
        
        // Save AI outputs to S48
        const analysisOutput = await saveAnalysisOutputToS48(
          analysisResult,
          batchResult.caseObjectId,
          userId,
          caseInfo.case
        );
        
        if (analysisOutput?.obId) {
          store.dispatch(setAnalysisId(analysisOutput.obId));
          console.log('✅ AI analysis output saved:', analysisOutput.obId);
        }
        
        // Now save MCQ and Quickfire objects with the real caseObjectId
        console.log('🔄 About to call saveMCQAndQuickfireObjects...');
        await saveMCQAndQuickfireObjects(analysisResult, batchResult.caseObjectId, userId);
        console.log('✅ saveMCQAndQuickfireObjects completed!');
        
        // ✅ CRITICAL: Upload files SYNCHRONOUSLY (with await) BEFORE redirecting
        // This ensures files are in S3 and registered when user navigates to home-vfp.js
        console.log('🔄 About to start file uploads...');
        const { listFiles: listFilesThunk } = await import('src/s48/FileStorage/store/fileStore');
        const uploadedParentIds = new Set();
        
        try {
          console.log('📹 Starting file uploads (BLOCKING - files must be uploaded before redirect)...');
          console.log('📊 Pending objects:', { videoSteps: pendingObjects?.videoSteps?.length, audioObjects: pendingObjects?.audioObjects?.length });
          console.log('📊 Batch results:', { videoStepIds: batchResult?.videoStepIds?.length, audioObjectIds: batchResult?.audioObjectIds?.length });
          
          // ✅ DEBUG: Check if we have ANY files to upload
          const hasVideoSteps = pendingObjects?.videoSteps && Array.isArray(pendingObjects.videoSteps) && pendingObjects.videoSteps.length > 0;
          const hasAudioObjects = pendingObjects?.audioObjects && Array.isArray(pendingObjects.audioObjects) && pendingObjects.audioObjects.length > 0;
          console.log(`🔍 DIAGNOSTIC: Files to upload? videoSteps=${hasVideoSteps}, audioObjects=${hasAudioObjects}`);
          
          if (pendingObjects?.videoSteps?.length || pendingObjects?.audioObjects?.length) {
            // 📊 Start progress tracking
            const totalFiles = (pendingObjects.videoSteps?.length || 0) + (pendingObjects.audioObjects?.length || 0);
            store.dispatch(startUpload({
              fileName: 'Files',
              fileIndex: 0,
              totalFiles: totalFiles,
              fileSize: 0, // Will be updated per file
              message: `Starting upload of ${totalFiles} files...`
            }));
            
            // Upload video files to S3 (BLOCKING)
            if (pendingObjects?.videoSteps && Array.isArray(pendingObjects.videoSteps)) {
              try {
                console.log(`📹 Uploading ${pendingObjects.videoSteps.length} video steps...`);
                console.log(`🔍 DIAGNOSTIC: videoStepIds length: ${batchResult?.videoStepIds?.length}, videoSteps length: ${pendingObjects.videoSteps.length}`);
                
                const videoUploadResults = await uploadVideoFilesToS3(
                  pendingObjects.videoSteps,
                  batchResult.videoStepIds || []
                );
                console.log('✅ Video uploads complete. Results:', JSON.stringify(videoUploadResults, null, 2));
                console.log(`🔍 DIAGNOSTIC: videoUploadResults type: ${typeof videoUploadResults}, length: ${Array.isArray(videoUploadResults) ? videoUploadResults.length : 'not-an-array'}`);
                
                // Track parent IDs so we can refresh file lists
                let uploadCount = 0;
                let errorCount = 0;
                if (Array.isArray(videoUploadResults)) {
                  videoUploadResults.forEach(result => {
                    if (result.parentId && !result.error) {
                      uploadedParentIds.add(result.parentId);
                      uploadCount++;
                    } else if (result.error) {
                      errorCount++;
                      console.warn(`⚠️ Video upload failed: ${result.fileName} - ${result.error}`);
                    }
                  });
                }
                console.log(`📊 ${uploadCount}/${Array.isArray(videoUploadResults) ? videoUploadResults.length : 'unknown'} video files uploaded successfully, ${errorCount} errors`);
              } catch (videoErr) {
                console.error('⚠️ Video upload exception:', videoErr);
                throw videoErr; // Rethrow to block redirect
              }
            }
            
            // Upload audio files to S3 (BLOCKING)
            if (pendingObjects?.audioObjects && Array.isArray(pendingObjects.audioObjects)) {
              try {
                console.log(`🎙️  Uploading ${pendingObjects.audioObjects.length} audio files...`);
                console.log(`🔍 DIAGNOSTIC: audioObjectIds length: ${batchResult?.audioObjectIds?.length}, audioObjects length: ${pendingObjects.audioObjects.length}`);
                
                const audioUploadResults = await uploadAudioFilesToS3(
                  pendingObjects.audioObjects,
                  batchResult.audioObjectIds || []
                );
                console.log('✅ Audio uploads complete. Results:', JSON.stringify(audioUploadResults, null, 2));
                console.log(`🔍 DIAGNOSTIC: audioUploadResults type: ${typeof audioUploadResults}, length: ${Array.isArray(audioUploadResults) ? audioUploadResults.length : 'not-an-array'}`);
                
                // Track parent IDs so we can refresh file lists
                let uploadCount = 0;
                let errorCount = 0;
                if (Array.isArray(audioUploadResults)) {
                  audioUploadResults.forEach(result => {
                    if (result.parentId && !result.error) {
                      uploadedParentIds.add(result.parentId);
                      uploadCount++;
                    } else if (result.error) {
                      errorCount++;
                      console.warn(`⚠️ Audio upload failed: ${result.fileName} - ${result.error}`);
                    }
                  });
                }
                console.log(`📊 ${uploadCount}/${Array.isArray(audioUploadResults) ? audioUploadResults.length : 'unknown'} audio files uploaded successfully, ${errorCount} errors`);
              } catch (audioErr) {
                console.error('⚠️ Audio upload exception:', audioErr);
                throw audioErr; // Rethrow to block redirect
              }
            }
            
            // Refresh file lists for all objects that had files uploaded
            if (uploadedParentIds.size > 0) {
              console.log(`🔄 Refreshing file lists for ${uploadedParentIds.size} objects...`);
              for (const parentId of uploadedParentIds) {
                try {
                  store.dispatch(listFilesThunk({ obId: parentId, fileGroup: 'VIDEO' }));
                  console.log(`  ✅ Refreshed file list for ${parentId} (VIDEO)`);
                } catch (refreshErr) {
                  console.warn(`  ⚠️ Failed to refresh file list for ${parentId}:`, refreshErr);
                }
              }
            }
            
            console.log('✅ All file uploads complete and file lists refreshed');
          } else {
            console.log('📋 No files to upload');
          }
          
          // 🟢 RESUME SUBSCRIPTIONS: Clear flag after all uploads complete
          setUploadInProgress(false);
          console.log('🟢 [UPLOAD SEQUENCE] Resumed subscriptions - uploads complete');
          
        } catch (uploadErr) {
          console.error('❌ File upload failed during analysis finalization:', uploadErr);
          // 🟢 CLEAR FLAG even on error
          setUploadInProgress(false);
          store.dispatch(setSaveStatus('failed'));
          throw new Error(`File upload failed: ${uploadErr.message}`);
        }
        
        // Mark as successfully saved
        store.dispatch(setSaveStatus('saved'));
        
        // Return both analysis results and the real caseObjectId for navigation
        return {
          analysis: analysisResult,
          caseObjectId: batchResult.caseObjectId
        };
      } catch (batchErr) {
        console.error('❌ Batch save failed:', batchErr);
        store.dispatch(setSaveStatus('failed'));
        
        // OPTIONAL: Cleanup temporary S3 files if configured
        try {
          await cleanupTemporaryS3Files(caseInfo.tempCaseId);
        } catch (cleanupErr) {
          console.warn('⚠️ Cleanup failed (non-blocking):', cleanupErr);
        }
        
        throw new Error(`Failed to save analysis to backend: ${batchErr.message}`);
      }
    } else {
      console.log('⚠️ No tempCaseId found - this might be an old workflow');
      // Fallback to old logic if tempCaseId not set
      if (caseObjectId) {
        (async () => {
          try {
            const aiOutputObj = await objectFunctions.createEmptyObjectV2({
              parentId: caseObjectId,
              nameSpace: 'AMO.USER.VFP.CASE.AIOUTPUTS',
              name: `AI Analysis - ${new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)}`,
              siloA: `caseObjectId||${caseObjectId}`,
              siloB: `userId||${userId || 'unknown'}`,
              siloC: `caseName||${caseName || 'Unnamed Case'}`,
              siloD: null,
              siloE: null,
              siloF: null,
              siloG: null,
            });

            if (aiOutputObj) {
              aiOutputObj.analysisJson = JSON.stringify(analysisResult);
              aiOutputObj.analysisType = 'surgical_procedure';
              aiOutputObj.createdAt = new Date().toISOString();
              aiOutputObj.model = 'gemini-2.5-flash';
              store.dispatch(objectFunctions.saveObject({ object: aiOutputObj }));
              console.log('Analysis saved to S48:', { obId: aiOutputObj.obId });
            }
          } catch (s48Error) {
            console.warn('⚠️ Failed to save analysis:', s48Error.message);
          }
        })();
      }
    }

    return analysisResult;
  } catch (error) {
    console.error('❌ Gemini analysis error:', error);
    throw error;
  }
};

/**
 * Helper function to save MCQ and Quickfire objects with proper parent ID
 * Creates a single MCQ object containing all MCQs as JSON in mcqData property
 * Creates a single Quickfire object containing all flashcards as JSON in flashcardsData property
 * Called after batch save completes with real caseObjectId
 */
const saveMCQAndQuickfireObjects = async (analysisData, caseObjectId, userId) => {
  try {
    console.log('📊 saveMCQAndQuickfireObjects called');
    // Parse the Gemini analysis which may have sections nested in markdown
    const analysis = parseGeminiAnalysis(analysisData);
    const sections = analysis.sections || [];
    console.log('📋 Available sections:', sections.map(s => ({ title: s.title, keys: Object.keys(s) })) || []);
    
    // Save MCQ object (single object containing all MCQs as JSON)
    let mcqSection = sections.find(s => s.title === 'Multiple Choice Questions');
    console.log('🔍 Looking for MCQ section - Found:', mcqSection ? 'YES' : 'NO');
    if (mcqSection) {
      console.log('  MCQ section keys:', Object.keys(mcqSection));
      console.log('  MCQ data:', mcqSection.mcq || mcqSection);
    }
    if (mcqSection && mcqSection.mcq && Array.isArray(mcqSection.mcq) && mcqSection.mcq.length > 0) {
      try {
        console.log(`💾 Saving MCQ object with ${mcqSection.mcq.length} questions to S48...`);
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
        const mcqName = `MCQ Set - ${timestamp}`;

        const mcqObj = await objectFunctions.createEmptyObjectV2({
          parentId: caseObjectId,
          nameSpace: 'AMO.USER.VFP.CASE.MCQ',
          name: mcqName,
          siloA: `caseObjectId||${caseObjectId}`,
          siloB: `userId||${userId}`,
          siloC: null,
          siloD: null,
          siloE: null,
          siloF: null,
          siloG: null,
        });

        if (mcqObj?.obId) {
          // Store all MCQ data as JSON property (matching original format)
          mcqObj.mcqData = JSON.stringify({ mcq: mcqSection.mcq });
          mcqObj.questionCount = mcqSection.mcq.length.toString();
          mcqObj.createdAt = new Date().toISOString();

          store.dispatch(objectFunctions.saveObject({ object: mcqObj }));
          console.log(`  ✅ MCQ object created: ${mcqObj.obId} with ${mcqSection.mcq.length} questions`);
        }
      } catch (mcqErr) {
        console.error('⚠️ Failed to save MCQ object:', mcqErr);
      }
    }

    // Save Quickfire object (single object containing all flashcards as JSON)
    let quickfireSection = sections.find(s => s.title === 'Quickfire Flashcards');
    console.log('🔍 Looking for Quickfire section - Found:', quickfireSection ? 'YES' : 'NO');
    if (quickfireSection) {
      console.log('  Quickfire section keys:', Object.keys(quickfireSection));
      console.log('  Quickfire data:', quickfireSection.flashcards || quickfireSection);
    }
    if (quickfireSection && quickfireSection.flashcards && Array.isArray(quickfireSection.flashcards) && quickfireSection.flashcards.length > 0) {
      try {
        console.log(`💾 Saving Quickfire object with ${quickfireSection.flashcards.length} flashcards to S48...`);
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
        const flashcardsName = `Quickfire Flashcards - ${timestamp}`;

        const quickfireObj = await objectFunctions.createEmptyObjectV2({
          parentId: caseObjectId,
          nameSpace: 'AMO.USER.VFP.CASE.QUICKFIRE',
          name: flashcardsName,
          siloA: `caseObjectId||${caseObjectId}`,
          siloB: `userId||${userId}`,
          siloC: null,
          siloD: null,
          siloE: null,
          siloF: null,
          siloG: null,
        });

        if (quickfireObj?.obId) {
          // Store all flashcard data as JSON property (matching original format)
          console.log(`🔍 DIAGNOSTIC: Quickfire object created with obId: ${quickfireObj.obId}`);
          quickfireObj.flashcardsData = JSON.stringify(quickfireSection.flashcards);
          quickfireObj.cardCount = quickfireSection.flashcards.length.toString();
          quickfireObj.createdAt = new Date().toISOString();

          console.log(`🔄 Dispatching Quickfire save...`);
          const dispatchResult = store.dispatch(objectFunctions.saveObject({ object: quickfireObj }));
          console.log(`✅ Quickfire object created: ${quickfireObj.obId} with ${quickfireSection.flashcards.length} flashcards, dispatch result:`, dispatchResult);
        } else {
          console.error('🔍 DIAGNOSTIC: quickfireObj has no obId!', quickfireObj);
        }
      } catch (qfErr) {
        console.error('⚠️ Failed to save Quickfire object:', qfErr);
      }
    }

    console.log('✅ MCQ and Quickfire objects saved successfully');
  } catch (error) {
    console.error('❌ Failed to save MCQ/Quickfire objects:', error);
    // Don't throw - this is non-critical
  }
  console.log('🔍 DIAGNOSTIC: saveMCQAndQuickfireObjects function exiting');
};

// Poll for analysis job completion with retry logic
async function pollAnalysisStatus(jobId) {
  const maxAttempts = 600; // 20 minutes at 2-second intervals
  let attempts = 0;
  
  while (attempts < maxAttempts) {
    try {
      const statusUrl = buildApiUrl(`/analysis-status/${jobId}`);
      
      // Use retry fetch to handle rate limits gracefully
      const response = await fetchWithRetry(
        statusUrl,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        },
        3, // maxRetries for status checks
        500 // initialDelayMs
      );

      if (!response.ok) {
        throw new Error(`Status check failed: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.status === 'completed') {
        console.log('✓ Analysis completed');
        return data;
      }

      if (data.status === 'failed') {
        throw new Error(`Analysis failed: ${data.error}`);
      }

      if (data.status === 'queued' || data.status === 'processing') {
        console.log(`Analysis status: ${data.status}... (${attempts * 2}s)`);
      }

      attempts++;
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
    } catch (err) {
      console.error('Poll error:', err.message);
      attempts++;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  throw new Error('Analysis timeout after 20 minutes');
}
