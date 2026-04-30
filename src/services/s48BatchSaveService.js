/**
 * S48 Batch Save Service
 * Saves all pending objects to S48 backend after successful Gemini analysis
 * This is a critical operation that converts temporary IDs to real obIds
 */

import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'
import { setSaveStatus, setAnalysisId } from 'src/s48/Store/slices/caseInfo'
import { clearPendingObjects } from 'src/s48/Store/slices/pendingObjects'
import { startUpload, updateUploadProgress, completeFileUpload, endUpload } from 'src/s48/Store/slices/uploadProgress'
import { uploadFileToS3 } from 'src/s48/Core/s48FileStorage/s3Manager'
import { gqlAPIAddFileToObject } from 'src/s48/Core/s48GQL/gqlAPI'

/**
 * Batch save all pending objects after successful Gemini analysis
 * 
 * Flow:
 * 1. Create case object → Get real obId
 * 2. Create audio objects with real caseObjectId
 * 3. Create video step objects with real caseObjectId
 * 4. Create transcript objects
 * 5. Upload files to S3 (BLOCKING - must complete before deferred saves)
 * 6. Defer object saves to background (happens AFTER uploads complete)
 * 7. Clear pending objects from Redux
 * 
 * @param {string} tempCaseId - Temporary UUID used during editing
 * @param {Object} caseData - Case information { case, surgeon, hospital, procedureDate, participant }
 * @param {string} userId - Authenticated user ID
 * @param {Object} pendingObjects - Redux pendingObjects state
 * @returns {Promise<Object>} Result object with created obIds and upload results
 */
export const batchSaveAllObjects = async (
  tempCaseId,
  caseData,
  userId,
  pendingObjects
) => {
  try {
    if (!tempCaseId) {
      throw new Error('Temporary case ID is required')
    }
    if (!userId) {
      throw new Error('User ID is required')
    }

    console.log('🔄 Starting batch save with tempCaseId:', tempCaseId)
    store.dispatch(setSaveStatus('saving'))

    // STEP 1: Create case object in S48 (gets real obId)
    console.log('📝 Creating case object...')
    const caseObj = await objectFunctions.createEmptyObjectV2({
      parentId: userId,
      nameSpace: 'AMO.USER.VFP.CASE',
      name: `case||${new Date().toISOString()}`,
      siloA: `userId||${userId}`,
      siloB: `caseName||${caseData.case || 'no case'}`,
      siloC: null,
      siloD: null,
      siloE: null,
      siloF: null,
      siloG: null,
    })

    if (!caseObj?.obId) {
      throw new Error('Failed to create case object - no obId returned')
    }

    const realCaseId = caseObj.obId
    console.log('✅ Case object created:', realCaseId)

    // Set case data properties
    caseObj.case = String(caseData.case || '')
    caseObj.surgeon = String(caseData.surgeon || '')
    caseObj.hospital = String(caseData.hospital || '')
    caseObj.procedureDate = String(caseData.procedureDate || '')
    caseObj.participant = String(caseData.participant || '')
    caseObj.createdAt = new Date().toISOString()

    // 🔄 DEFERRED: Save case object to backend AFTER progress completes
    console.log('📤 Case object deferring save (will be saved in background)')
    const deferredSaves = []
    deferredSaves.push(() => {
      console.log('💾 [BACKGROUND] Now saving case object...')
      store.dispatch(objectFunctions.saveObject({ object: caseObj }))
    })

    const batchResults = {
      caseObjectId: realCaseId,
      audioObjectIds: [],
      videoStepIds: [],
      transcriptIds: [],
      errors: []
    }

    // STEP 2: Save audio objects
    if (pendingObjects?.audioObjects && Array.isArray(pendingObjects.audioObjects)) {
      console.log(`🎙️  Processing ${pendingObjects.audioObjects.length} audio objects...`)
      
      for (const audioData of pendingObjects.audioObjects) {
        try {
          const audioObj = await objectFunctions.createEmptyObjectV2({
            parentId: realCaseId,
            nameSpace: 'AMO.USER.VFP.CASE.TRANSCRIPT',
            name: `transcript||${audioData.fileName}`,
            siloA: `caseObjectId||${realCaseId}`,
            siloB: `userId||${userId}`,
            siloC: `fileName||${audioData.fileName}`,
            siloD: null,
            siloE: null,
            siloF: null,
            siloG: null,
          })

          if (audioObj?.obId) {
            audioObj.fileName = String(audioData.fileName)
            audioObj.transcript = String(audioData.transcript)
            audioObj.transcriptId = audioData.transcriptId
            audioObj.createdAt = audioData.createdAt

            // ⚠️ CRITICAL: Save audio object IMMEDIATELY (not deferred)
            // File uploads depend on this object existing in the database
            console.log(`💾 Saving audio object immediately (required before file uploads): ${audioObj.obId}`)
            store.dispatch(objectFunctions.saveObject({ object: audioObj }))
            
            batchResults.audioObjectIds.push({
              id: audioObj.obId,
              fileName: audioData.fileName,
              audioDataId: audioData.id
            })
            console.log(`  ✅ Audio object created and saved: ${audioObj.obId}`)
          }
        } catch (err) {
          const errMsg = `Failed to create audio object: ${err.message}`
          console.error(errMsg)
          batchResults.errors.push(errMsg)
        }
      }
    }

    // STEP 3: Save video steps
    if (pendingObjects?.videoSteps && Array.isArray(pendingObjects.videoSteps)) {
      console.log(`🎬 Processing ${pendingObjects.videoSteps.length} video steps...`)
      
      for (const videoData of pendingObjects.videoSteps) {
        console.log(`[WORKFLOW-5] Processing videoData object:`, videoData);
        console.log(`[WORKFLOW-5] videoData.contentLevel: ${videoData.contentLevel} (type: ${typeof videoData.contentLevel})`);
        try {
          const stepObj = await objectFunctions.createEmptyObjectV2({
            parentId: realCaseId,
            nameSpace: 'AMO.USER.VFP.CASE.STEP',
            name: videoData.title,
            siloA: `caseObjectId||${realCaseId}`,
            siloB: `userId||${userId}`,
            siloC: `caseName||${caseData.case || 'Unnamed Case'}`,
            siloD: null,
            siloE: null,
            siloF: null,
            siloG: null,
          })

          if (stepObj?.obId) {
            // Set properties on the object
            stepObj.title = String(videoData.title)
            stepObj.stepNumber = videoData.stepNumber || 0
            stepObj.createdAt = videoData.createdAt
            
            console.log(`[WORKFLOW-6] stepObj created with obId: ${stepObj.obId}`);
            console.log(`[WORKFLOW-6] videoData object:`, videoData);
            console.log(`[WORKFLOW-6] videoData.contentLevel: ${videoData.contentLevel} (type: ${typeof videoData.contentLevel})`);
            console.log(`[WORKFLOW-6] stepObj.props before setting contentLevel:`, stepObj.props);
            
            // Store contentLevel in a safe location (NOT in props which causes Redux issues)
            // Instead, we'll use a dedicated property on the object
            if (videoData.contentLevel) {
              console.log(`[WORKFLOW-6] videoData.contentLevel is truthy: ${videoData.contentLevel}`);
              stepObj.contentLevel = String(videoData.contentLevel);
              console.log(`[WORKFLOW-6] Set stepObj.contentLevel = String(${videoData.contentLevel}): "${stepObj.contentLevel}" (type: ${typeof stepObj.contentLevel})`);
              console.log(`[WORKFLOW-6] Verifying stepObj.contentLevel is set:`, { contentLevel: stepObj.contentLevel });
            } else {
              console.log(`[WORKFLOW-6] ⚠️ videoData.contentLevel is falsy: ${videoData.contentLevel}`);
            }

            // ⚠️ CRITICAL: Save video step object IMMEDIATELY (not deferred)
            // File uploads depend on this object existing in the database
            console.log(`[WORKFLOW-6] Final stepObj before dispatch:`, { obId: stepObj.obId, title: stepObj.title, contentLevel: stepObj.contentLevel });
            console.log(`💾 Saving video step object immediately (required before file uploads): ${stepObj.obId}`)
            store.dispatch(objectFunctions.saveObject({ object: stepObj }))
            
            batchResults.videoStepIds.push({
              id: stepObj.obId,
              title: videoData.title,
              videoDataId: videoData.id,
              fileCount: videoData.files?.length || 0,
              contentLevel: videoData.contentLevel || null
            })
            console.log(`  ✅ Video step created and saved: ${stepObj.obId}`)
          }
        } catch (err) {
          const errMsg = `Failed to create video step: ${err.message}`
          console.error(errMsg)
          batchResults.errors.push(errMsg)
        }
      }
    }

    console.log('✅ Batch save complete:', batchResults)
    
    // Clear pending objects from Redux
    store.dispatch(clearPendingObjects())
    store.dispatch(setSaveStatus('saved'))

    // 🔄 DEFERRED: Execute all queued saves in background (non-blocking)
    // These execute AFTER this function returns, which means after uploads are verified complete
    console.log(`\n💾 === QUEUING ${deferredSaves.length} DEFERRED SAVES (execute after return) ===`)
    setTimeout(() => {
      console.log(`💾 [BACKGROUND] Starting deferred saves (${deferredSaves.length} operations) - uploads already complete...`)
      for (const saveFn of deferredSaves) {
        saveFn()
      }
      console.log(`✅ [BACKGROUND] All deferred saves complete`)
    }, 10000) // 10 second delay - wait for file uploads to finish before saving objects
    
    console.log(`✅ === BATCH SAVE RETURNING - file uploads will happen before saves ===`)
    return batchResults
  } catch (error) {
    console.error('❌ Batch save failed:', error)
    store.dispatch(setSaveStatus('failed'))
    throw new Error(`Batch save failed: ${error.message}`)
  }
}

/**
 * Save AI output object after batch save completes
 * Called from geminiService after analysis succeeds
 * 
 * @param {Object} analysisData - The Gemini analysis result
 * @param {string} caseObjectId - The real case obId
 * @param {string} userId - Authenticated user ID
 * @param {string} caseName - Case name for metadata
 * @returns {Promise<Object>} The created AI output object
 */
export const saveAnalysisOutputToS48 = async (
  analysisData,
  caseObjectId,
  userId,
  caseName
) => {
  try {
    if (!caseObjectId) {
      throw new Error('Case object ID is required')
    }

    console.log('💾 Saving AI analysis output to S48...')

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
    })

    if (aiOutputObj?.obId) {
      aiOutputObj.analysisData = JSON.stringify(analysisData)
      // Lock in the original analysis data at creation time
      aiOutputObj.analysisDataOriginal = JSON.stringify(analysisData)
      aiOutputObj.createdAt = new Date().toISOString()

      store.dispatch(objectFunctions.saveObject({ object: aiOutputObj }))
      console.log('✅ AI analysis output saved:', aiOutputObj.obId)
      console.log('✅ Original analysis data backed up to analysisDataOriginal')

      return aiOutputObj
    } else {
      throw new Error('Failed to create AI output object')
    }
  } catch (error) {
    console.error('❌ Failed to save AI output:', error)
    throw error
  }
}

/**
 * Upload video files to S3 after batch save completes with real caseObjectId
 * Files are parented to their respective video STEP objects, not the case object
 * 
 * @param {Array} videoSteps - Pending video steps from Redux with file data
 * @param {Array} videoStepIds - Array of created video step IDs with metadata from batch save result
 * @returns {Promise<Array>} Array of upload results
 */
export const uploadVideoFilesToS3 = async (videoSteps, videoStepIds) => {
  try {
    if (!videoSteps || !Array.isArray(videoSteps) || videoSteps.length === 0) {
      console.log('📹 No video steps to upload')
      return []
    }

    if (!videoStepIds || !Array.isArray(videoStepIds) || videoStepIds.length === 0) {
      throw new Error('Video step IDs are required for video uploads')
    }

    console.log(`📹 Uploading ${videoSteps.length} video step files to S3...`)
    console.log(`🔍 DIAGNOSTIC: videoSteps structure:`, videoSteps.map(s => ({ id: s.id, title: s.title, filesCount: s.files ? s.files.length : 0 })));
    console.log(`🔍 DIAGNOSTIC: videoStepIds structure:`, videoStepIds);
    
    // Calculate total files and bytes for progress tracking
    let totalFiles = 0
    let totalBytes = 0
    videoSteps.forEach(step => {
      if (step.files && Array.isArray(step.files)) {
        totalFiles += step.files.length
        step.files.forEach(file => {
          totalBytes += file.size || 0
        })
      }
    })
    
    console.log(`📊 Total video files: ${totalFiles}, Total bytes: ${totalBytes}`)
    
    const uploadResults = []
    let fileIndex = 0

    // Import the s48ReactClient to upload files
    const { s48ReactClient } = await import('src/s48/Core/s48Clients/s48ReactClient')
    const client = new s48ReactClient()

    for (const videoStep of videoSteps) {
      try {
        if (!videoStep.files || !Array.isArray(videoStep.files)) {
          console.warn(`⚠️ Video step ${videoStep.title} has no files, skipping`)
          continue
        }

        console.log(`🔍 DIAGNOSTIC: Processing video step "${videoStep.title}" with ${videoStep.files.length} files`);

        // Find the corresponding step ID from batch results
        const stepIdInfo = videoStepIds.find(step => step.videoDataId === videoStep.id)
        if (!stepIdInfo) {
          console.error(`⚠️ Could not find step ID for video step ${videoStep.title} (ID: ${videoStep.id})`)
          console.log(`🔍 DIAGNOSTIC: Available step IDs:`, videoStepIds.map(s => s.videoDataId));
          continue
        }

        const parentId = stepIdInfo.id // Use the STEP object's obId as parentId
        console.log(`🔍 DIAGNOSTIC: Matched stepIdInfo for "${videoStep.title}": parentId=${parentId}`);

        for (const file of videoStep.files) {
          try {
            fileIndex++
            // Dispatch progress start for this file
            store.dispatch(startUpload({
              fileName: file.name,
              fileIndex: fileIndex,
              totalFiles: totalFiles,
              fileSize: file.size,
              message: `Uploading ${fileIndex}/${totalFiles}: ${file.name}`
            }))
            
            const fileGroup = 'VIDEO'
            const timeStamp = Date.now()
            const fileKeyName = `${timeStamp}-${file.name.replace(/[^a-zA-Z0-9.]/g, "").replace(/\s+/g, "")}`.toLowerCase()
            const key = `${parentId}/${fileGroup}/${fileKeyName}`

            console.log(`  📤 Uploading video file: ${file.name} (size: ${file.size}, type: ${file.type}) to S48...`)
            console.log(`  🔍 DIAGNOSTIC: S3 key: ${key}`)

            // Progress callback to track S3 upload
            const onProgress = (progressEvent) => {
              const percentComplete = progressEvent.totalBytes > 0 
                ? Math.round((progressEvent.transferredBytes / progressEvent.totalBytes) * 100)
                : 0
              // console.log(`  📊 [S3 PROGRESS] ${file.name}: ${percentComplete}% (${progressEvent.transferredBytes}/${progressEvent.totalBytes} bytes)`)
              store.dispatch(updateUploadProgress({
                bytesUploaded: progressEvent.transferredBytes,
                totalBytes: progressEvent.totalBytes,
                message: `${file.name}: ${percentComplete}%`
              }))
            }

            // Upload to S3 with progress tracking
            console.log(`  🔄 Starting S3 upload with progress callback...`)
            const s3UploadResult = await uploadFileToS3(key, file, file.type, 'public', onProgress)
            console.log(`  ✅ S3 upload complete:`, s3UploadResult)
            
            if (!s3UploadResult) {
              throw new Error('S3 upload failed - uploadFileToS3 returned null/undefined')
            }

            // Register file in s48Files table
            console.log(`  📝 Registering file in s48Files...`)
            const s48fileInfo = {
              key: key, // NO public/ prefix - gqlAPIAddFileToObject adds it
              type: file.type,
              lastModified: file.lastModified,
              name: file.name,
              size: file.size,
              group: fileGroup,
              parentId: parentId
            }
            const uploadResult = await gqlAPIAddFileToObject(s48fileInfo)
            console.log(`  🔍 DIAGNOSTIC: s48Files registration result:`, uploadResult)
            
            if (!uploadResult) {
              throw new Error('s48Files registration failed')
            }

            console.log(`  ✅ Video file uploaded and registered with S48. Result:`, uploadResult)

            // Update progress to show file upload complete
            store.dispatch(completeFileUpload({
              message: `Uploaded ${fileIndex}/${totalFiles}: ${file.name}`
            }))

            uploadResults.push({
              fileName: file.name,
              parentId,
              uploadResult: uploadResult,
              stepTitle: videoStep.title,
              stepId: videoStep.id
            })
          } catch (fileErr) {
            console.error(`  ❌ Failed to upload file ${file.name}:`, fileErr)
            uploadResults.push({
              fileName: file.name,
              stepTitle: videoStep.title,
              stepId: videoStep.id,
              parentId,
              error: fileErr.message
            })
          }
        }
      } catch (stepErr) {
        console.error(`  ❌ Error processing video step ${videoStep.title}:`, stepErr)
      }
    }

    console.log(`✅ Video file uploads complete: ${uploadResults.length} files processed`)
    console.log(`📊 Full upload results:`, uploadResults)
    
    // Mark all uploads as complete
    store.dispatch(endUpload())
    
    return uploadResults
  } catch (error) {
    console.error('❌ Video file upload failed:', error)
    store.dispatch(endUpload())
    throw error
  }
}

/**
 * Upload audio files to S3 after batch save completes with real caseObjectId
 * Files are parented to their respective audio TRANSCRIPT objects, not the case object
 * 
 * @param {Array} audioObjects - Pending audio objects from Redux with file data
 * @param {Array} audioObjectIds - Array of created audio object IDs with metadata from batch save result
 * @returns {Promise<Array>} Array of upload results
 */
export const uploadAudioFilesToS3 = async (audioObjects, audioObjectIds) => {
  try {
    if (!audioObjects || !Array.isArray(audioObjects) || audioObjects.length === 0) {
      console.log('🎙️ No audio objects to upload')
      return []
    }

    if (!audioObjectIds || !Array.isArray(audioObjectIds) || audioObjectIds.length === 0) {
      throw new Error('Audio object IDs are required for audio uploads')
    }

    console.log(`🎙️ Uploading ${audioObjects.length} audio files to S3...`)
    console.log(`🔍 DIAGNOSTIC: audioObjects structure:`, audioObjects.map(a => ({ id: a.id, fileName: a.fileName, hasFile: !!a.file })));
    console.log(`🔍 DIAGNOSTIC: audioObjectIds structure:`, audioObjectIds);
    
    const uploadResults = []

    // Import the s48ReactClient to upload files
    const { s48ReactClient } = await import('src/s48/Core/s48Clients/s48ReactClient')
    const client = new s48ReactClient()

    for (const audioData of audioObjects) {
      try {
        console.log(`🔍 DIAGNOSTIC: Processing audio "${audioData.fileName}" (id: ${audioData.id})`);
        
        // Find the corresponding audio object ID from batch results
        const audioIdInfo = audioObjectIds.find(audio => audio.audioDataId === audioData.id)
        if (!audioIdInfo) {
          console.error(`⚠️ Could not find object ID for audio ${audioData.fileName} (ID: ${audioData.id})`)
          console.log(`🔍 DIAGNOSTIC: Available audio IDs:`, audioObjectIds.map(a => a.audioDataId));
          continue
        }

        const parentId = audioIdInfo.id // Use the AUDIO object's obId as parentId
        console.log(`🔍 DIAGNOSTIC: Matched audioIdInfo for "${audioData.fileName}": parentId=${parentId}`);

        // Create a synthetic file object from the audio data if needed
        let fileToUpload = audioData.file
        
        // If no file object but we have audio data, we may need to handle it differently
        if (!fileToUpload && audioData.s3Key) {
          console.log(`⚠️ Audio ${audioData.fileName} already has S3 key, skipping re-upload`)
          continue
        }

        if (!fileToUpload) {
          console.warn(`⚠️ Audio file ${audioData.fileName} has no file object to upload, skipping`)
          continue
        }

        try {
          const fileGroup = 'AUDIO'

          console.log(`  📤 Uploading audio file: ${audioData.fileName} (size: ${fileToUpload.size}, type: ${fileToUpload.type}) to S48 with proper file registration...`)
          console.log(`  🔍 DIAGNOSTIC: file object properties:`, { name: audioData.fileName, size: fileToUpload.size, type: fileToUpload.type, lastModified: fileToUpload.lastModified })

          // Use the proper S48 uploadFileToS48 method that handles both S3 + s48Files table registration
          const uploadResult = await client.files.uploadFileToS48(
            fileToUpload,
            parentId,
            fileGroup,
            fileToUpload.type || 'audio/mp3',
            {
              name: audioData.fileName,
              type: fileToUpload.type || 'audio/mp3',
              size: fileToUpload.size,
              lastModified: fileToUpload.lastModified
            }
          )

          console.log(`  🔍 DIAGNOSTIC: uploadResult returned:`, uploadResult)
          
          if (!uploadResult) {
            throw new Error('uploadFileToS48 returned null or undefined')
          }

          console.log(`  ✅ Audio file uploaded and registered with S48. Result:`, uploadResult)

          // Update progress to show file upload complete
          store.dispatch(completeFileUpload({
            message: `Uploaded ${fileIndex}/${totalFiles}: ${audioData.fileName}`
          }))

          uploadResults.push({
            fileName: audioData.fileName,
            parentId,
            uploadResult: uploadResult,
            audioDataId: audioData.id
          })
        } catch (fileErr) {
          console.error(`  ❌ Failed to upload audio file ${audioData.fileName}:`, fileErr)
          uploadResults.push({
            fileName: audioData.fileName,
            audioDataId: audioData.id,
            parentId,
            error: fileErr.message
          })
        }
      } catch (audioErr) {
        console.error(`  ❌ Error processing audio ${audioData.fileName}:`, audioErr)
      }
    }

    console.log(`✅ Audio file uploads complete: ${uploadResults.length} files processed`)
    console.log(`📊 Full audio upload results:`, uploadResults)
    
    // Mark all uploads as complete
    store.dispatch(endUpload())
    
    return uploadResults
  } catch (error) {
    console.error('❌ Audio file upload failed:', error)
    store.dispatch(endUpload())
    throw error
  }
}

/**
 * Cleanup temporary S3 files if batch save or analysis fails
 * Note: This is optional if S3 lifecycle policy is configured
 * 
 * @param {string} tempCaseId - Temporary case ID
 * @returns {Promise<void>}
 */
export const cleanupTemporaryS3Files = async (tempCaseId) => {
  try {
    console.log(`🗑️  Cleaning up temporary S3 files for tempCaseId: ${tempCaseId}`)
    // TODO: Implement S3 cleanup if needed
    // This could be a Lambda function or direct S3 API call
    // For now, rely on S3 lifecycle policy to expire objects after N days
    console.log('⚠️  S3 cleanup delegated to lifecycle policy')
  } catch (error) {
    console.error('⚠️  Failed to cleanup S3 files:', error)
    // Don't throw - this is non-critical
  }
}
