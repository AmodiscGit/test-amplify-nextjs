/**
 * S48 Transcript Service - Saves transcripts to AWS backend via Amplify GraphQL
 * Uses the same pattern as other s48 components (e.g., useSaveActivity)
 */

import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

/**
 * Save a transcript to the S48 backend
 * Creates an object with:
 * - parentId: caseObjectId (the case this transcript belongs to)
 * - nameSpace: 'AMO.VFP.TRANSCRIPT'
 * - transcript text stored as object properties
 * 
 * @param {string} transcriptText - The formatted transcript text
 * @param {string} fileName - Original audio file name
 * @param {string} caseObjectId - The case object ID (parentId)
 * @param {string} userId - The authenticated user's ID
 * @returns {Promise<Object>} The saved object from the backend
 */
export const saveTranscriptToS48 = async (transcriptText, fileName, caseObjectId, userId, caseName) => {
  try {
    if (!transcriptText) {
      throw new Error('Transcript text is required')
    }

    // Generate a unique timestamp-based name
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const transcriptName = `Transcript - ${fileName?.replace(/\.[^/.]+$/, '') || 'Audio'} (${timestamp})`

    console.log('Creating S48 transcript object:', {
      parentId: 'transcripts',
      nameSpace: 'AMO.USER.VFP.CASE.TRANSCRIPT',
      name: transcriptName,
    })

    // Create empty object using the s48 store functions (same as useObject hook)
    const transcriptObj = await objectFunctions.createEmptyObjectV2({
      parentId: caseObjectId || 'transcripts',
      nameSpace: 'AMO.USER.VFP.CASE.TRANSCRIPT',
      name: transcriptName,
      siloA: caseObjectId ? `caseObjectId||${caseObjectId}` : null,
      siloB: userId ? `userId||${userId}` : 'no userId',
      siloC: caseName ? `caseName||${caseName}` : 'no caseName',
      siloD: fileName ? `sourceName||${fileName}` : 'no sourceName',
      siloE: null,
      siloF: null,
      siloG: null,
    })

    if (!transcriptObj) {
      throw new Error('Failed to create transcript object')
    }

    console.log('Transcript object created:', {
      obId: transcriptObj.obId,
      nameSpace: transcriptObj.nameSpace,
      parentId: transcriptObj.parentId,
      name: transcriptName,
    })

    // Store transcript text as properties (following the useSaveActivity pattern)
    transcriptObj.transcriptText = transcriptText
    transcriptObj.fileName = fileName || 'Unknown'
    transcriptObj.createdAt = new Date().toISOString()
    transcriptObj.transcriptionMethod = 'AssemblyAI'

    console.log('Transcript object properties set, saving to backend...')

    // Save to backend via Redux store (same as useObject hook does)
    store.dispatch(objectFunctions.saveObject({ object: transcriptObj }))

    console.log('Transcript saved successfully:', {
      obId: transcriptObj.obId,
      objName: transcriptObj.objName,
    })

    return transcriptObj
  } catch (error) {
    console.error('Error saving transcript to S48:', error)
    throw new Error(`Failed to save transcript: ${error.message}`)
  }
}

/**
 * Update an existing transcript
 * @param {Object} transcriptObj - The transcript object to update (must have obId)
 * @param {string} transcriptText - Updated transcript text
 * @returns {Promise<Object>} The updated object from the backend
 */
export const updateTranscriptInS48 = async (transcriptObj, transcriptText) => {
  try {
    if (!transcriptObj?.obId) {
      throw new Error('Transcript object ID is required for update')
    }

    if (!transcriptText) {
      throw new Error('Transcript text is required')
    }

    // Update transcript text property
    transcriptObj.transcriptText = transcriptText
    transcriptObj.updatedAt = new Date().toISOString()

    console.log('Updating transcript in S48 backend...')

    // Save updated object
    store.dispatch(objectFunctions.saveObject({ object: transcriptObj }))

    console.log('Transcript updated successfully:', {
      obId: transcriptObj.obId,
      objName: transcriptObj.objName,
    })

    return transcriptObj
  } catch (error) {
    console.error('Error updating transcript in S48:', error)
    throw new Error(`Failed to update transcript: ${error.message}`)
  }
}

