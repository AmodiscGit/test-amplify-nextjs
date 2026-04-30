/**
 * S48 Audio File Service - Creates audio object in S48 backend
 * The actual file upload is handled by the useFiles hook
 * 
 * UPDATED FOR DELAYED SAVE:
 * - saveAudioFileToS48: Original function (DEPRECATED - kept for backward compatibility)
 * - addAudioToPendingObjects: New function to store audio metadata without creating S48 object
 */

import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'
import { addPendingAudioObject } from 'src/s48/Store/slices/pendingObjects'
import { generateUUID } from 'src/lib/uuidUtil'

/**
 * DEPRECATED: Use addAudioToPendingObjects instead for new code
 * 
 * Create audio object in S48 backend
 * This should be called after the audio file is transcribed and ready to save
 * 
 * @param {File} file - The audio file that was uploaded
 * @param {string} caseObjectId - The case object ID (parentId)
 * @param {string} userId - The authenticated user's ID
 * @returns {Promise<Object>} The created audio object
 */
export const saveAudioFileToS48 = async (file, caseObjectId, userId, caseName) => {
  try {
    if (!file) {
      throw new Error('Audio file is required')
    }
    if (!caseObjectId) {
      throw new Error('Case object ID is required')
    }

    console.log('Creating S48 audio object:', {
      fileName: file.name,
      caseObjectId,
      fileSize: file.size,
    })

    // Create audio object in S48
    const timestamp_str = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const audioObjName = `Audio - ${file.name?.replace(/\.[^/.]+$/, '') || 'Audio'} (${timestamp_str})`

    console.log('Creating S48 audio object with name:', audioObjName)

    const audioObj = await objectFunctions.createEmptyObjectV2({
      parentId: caseObjectId,
      nameSpace: 'AMO.USER.VFP.CASE.AUDIO',
      name: audioObjName,
      siloA: `caseObjectId||${caseObjectId}`,
      siloB: userId ? `userId||${userId}` : 'no userId',
      siloC: file?.name ? `objectName||${file.name}` : 'no file name',
      siloD: caseName ? `caseName||${caseName}` : 'no caseName',
      siloE: null,
      siloF: null,
      siloG: null,
    })

    // Set file properties on the audio object
    audioObj.fileName = file.name
    audioObj.fileSize = file.size.toString()
    audioObj.fileType = file.type || 'audio/mp3'
    audioObj.createdAt = new Date().toISOString()

    console.log('Audio object created with ID:', audioObj.obId)

    // Save to backend via Redux store
    store.dispatch(objectFunctions.saveObject({ object: audioObj }))

    console.log('Audio object saved to S48 backend with ID:', audioObj.obId)

    return {
      audioObject: audioObj,
      obId: audioObj.obId,
    }
  } catch (err) {
    console.error('Error saving audio object to backend:', err)
    throw err
  }
}

/**
 * NEW: Add audio metadata to pending objects (no S48 save yet)
 * Called during draft phase - waits for Gemini analysis before saving
 * 
 * @param {Object} audioMetadata - { fileName, transcript, transcriptId, s3Key }
 * @param {string} caseName - Case name for reference
 * @returns {void} - Dispatches to Redux
 */
export const addAudioToPendingObjects = (audioMetadata, caseName) => {
  try {
    if (!audioMetadata?.fileName) {
      throw new Error('Audio file name is required')
    }

    const audioId = generateUUID()
    
    console.log('📌 Adding audio to pending objects:', {
      id: audioId,
      fileName: audioMetadata.fileName,
      hasTranscript: !!audioMetadata.transcript
    })

    store.dispatch(addPendingAudioObject({
      id: audioId,
      fileName: audioMetadata.fileName,
      transcript: audioMetadata.transcript || '',
      transcriptId: audioMetadata.transcriptId || null,
      caseName: caseName || '',
      s3Key: audioMetadata.s3Key || null,
      createdAt: new Date().toISOString()
    }))

    console.log('✅ Audio added to pending objects')
    return audioId
  } catch (err) {
    console.error('❌ Error adding audio to pending objects:', err)
    throw err
  }
}
