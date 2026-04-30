/**
 * S48 Quickfire Service - Saves quickfire flashcard data to AWS backend via Amplify GraphQL
 */

import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

/**
 * Save quickfire flashcards to the S48 backend
 * Creates an object with:
 * - parentId: caseObjectId (the case this quickfire belongs to)
 * - nameSpace: 'AMO.USER.VFP.QUICKFIRE'
 * - Flashcard data stored as JSON property
 * 
 * @param {Array} flashcardsArray - Array of flashcard objects with question and answer
 * @param {string} caseObjectId - The case object ID (parentId)
 * @param {string} userId - The authenticated user's ID
 * @returns {Promise<Object>} The saved object from the backend
 */
export const saveQuickfireToS48 = async (flashcardsArray, caseObjectId, userId) => {
  try {
    if (!flashcardsArray || !Array.isArray(flashcardsArray) || flashcardsArray.length === 0) {
      throw new Error('Flashcards array is required and must not be empty')
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
    const flashcardsName = `Quickfire Flashcards - ${timestamp}`

    console.log('Creating S48 Quickfire object:', {
      parentId: 'quickfirecards',
      nameSpace: 'AMO.USER.VFP.CASE.QUICKFIRE',
      name: flashcardsName,
      cardCount: flashcardsArray.length,
    })

    // Create empty object using the s48 store functions
    const quickfireObj = await objectFunctions.createEmptyObjectV2({
      parentId: caseObjectId || 'quickfirecards',
      nameSpace: 'AMO.USER.VFP.CASE.QUICKFIRE',
      name: flashcardsName,
      siloA: caseObjectId ? `caseObjectId||${caseObjectId}` : null,
      siloB: userId ? `userId||${userId}` : null,
      siloC: null,
      siloD: null,
      siloE: null,
      siloF: null,
      siloG: null,
    })

    if (!quickfireObj) {
      throw new Error('Failed to create Quickfire object')
    }

    console.log('Quickfire object created:', {
      obId: quickfireObj.obId,
      nameSpace: quickfireObj.nameSpace,
      parentId: quickfireObj.parentId,
      name: flashcardsName,
    })

    // Store flashcard data as JSON property
    quickfireObj.flashcardsData = JSON.stringify(flashcardsArray)
    quickfireObj.cardCount = flashcardsArray.length.toString()
    quickfireObj.createdAt = new Date().toISOString()

    console.log('Quickfire object properties set, dispatching save...')

    // Dispatch save but don't wait for it (non-blocking)
    store.dispatch(objectFunctions.saveObject({ object: quickfireObj }))

    console.log('Quickfire save dispatched successfully:', {
      obId: quickfireObj.obId,
      objName: quickfireObj.objName,
      cardCount: flashcardsArray.length,
    })

    return quickfireObj
  } catch (error) {
    console.error('Error saving Quickfire to S48:', error)
    throw new Error(`Failed to save Quickfire: ${error.message}`)
  }
}
