/**
 * S48 MCQ Service - Saves MCQ data to AWS backend via Amplify GraphQL
 */

import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

/**
 * Save MCQ questions to the S48 backend
 * Creates an object with:
 * - parentId: caseObjectId (the case this MCQ belongs to)
 * - nameSpace: 'AMO.USER.VFP.MCQ'
 * - MCQ data stored as JSON property
 * 
 * @param {Array} mcqArray - Array of MCQ question objects
 * @param {string} caseObjectId - The case object ID (parentId)
 * @param {string} userId - The authenticated user's ID
 * @returns {Promise<Object>} The saved object from the backend
 */
export const saveMCQsToS48 = async (mcqArray, caseObjectId, userId) => {
  try {
    if (!mcqArray || !Array.isArray(mcqArray) || mcqArray.length === 0) {
      throw new Error('MCQ array is required and must not be empty')
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const mcqName = `MCQ Set - ${timestamp}`

    console.log('Creating S48 MCQ object:', {
      parentId: 'mcqs',
      nameSpace: 'AMO.USER.VFP.CASE.MCQ',
      name: mcqName,
      questionCount: mcqArray.length,
    })

    // Create empty object using the s48 store functions
    const mcqObj = await objectFunctions.createEmptyObjectV2({
      parentId: caseObjectId || 'mcqs',
      nameSpace: 'AMO.USER.VFP.CASE.MCQ',
      name: mcqName,
      siloA: caseObjectId ? `caseObjectId||${caseObjectId}` : null,
      siloB: userId ? `userId||${userId}` : null,
      siloC: null,
      siloD: null,
      siloE: null,
      siloF: null,
      siloG: null,
    })

    if (!mcqObj) {
      throw new Error('Failed to create MCQ object')
    }

    console.log('MCQ object created:', {
      obId: mcqObj.obId,
      nameSpace: mcqObj.nameSpace,
      parentId: mcqObj.parentId,
      name: mcqName,
    })

    // Store MCQ data as JSON property
    mcqObj.mcqData = JSON.stringify({ mcq: mcqArray })
    mcqObj.questionCount = mcqArray.length.toString()
    mcqObj.createdAt = new Date().toISOString()

    console.log('MCQ object properties set, dispatching save...')

    // Dispatch save but don't wait for it (non-blocking)
    store.dispatch(objectFunctions.saveObject({ object: mcqObj }))

    console.log('MCQ save dispatched successfully:', {
      obId: mcqObj.obId,
      objName: mcqObj.objName,
      questionCount: mcqArray.length,
    })

    return mcqObj
  } catch (error) {
    console.error('Error saving MCQ to S48:', error)
    throw new Error(`Failed to save MCQ: ${error.message}`)
  }
}
