/**
 * S48 Case Service - Saves case information to AWS backend via S48 store
 * Follows the same pattern as s48TranscriptService
 */

import { store } from 'src/store'
import { objectFunctions } from 'src/s48/Store/slices/objectFunctions'

/**
 * DEPRECATED: Use batchSaveAllObjects from s48BatchSaveService instead
 * This is kept for backward compatibility
 * 
 * Save case information to the S48 backend
 * Creates an object with:
 * - parentId: userId
 * - nameSpace: 'AMO.USER.VFP.CASE'
 * - Case data stored as object properties
 * 
 * @param {Object} caseData - The case information { case, surgeon, hospital, procedureDate, participant }
 * @param {string} userId - The authenticated user's ID
 * @returns {Promise<Object>} The saved object from the backend
 */
export const saveCaseToS48 = async (caseData, userId) => {
  try {
    if (!userId) {
      throw new Error('User ID is required to save case information')
    }

    if (!caseData || typeof caseData !== 'object') {
      throw new Error('Case data is required')
    }

    // Generate a unique timestamp-based name
    const timestamp = new Date().toISOString()
    const caseName = `case||${timestamp}`

    console.log('Creating S48 case object:', {
      parentId: userId,
      nameSpace: 'AMO.USER.VFP.CASE',
      name: caseName,
      caseData
    })

    // Create empty object using the s48 store functions (same as useObject hook)
    const caseObj = await objectFunctions.createEmptyObjectV2({
      parentId: userId,
      nameSpace: 'AMO.USER.VFP.CASE',
      name: caseName,
      siloA: `userId||${userId}`,
      siloB: `caseName||${caseData.case || 'no case'}`,
      siloC: null,
      siloD: null,
      siloE: null,
      siloF: null,
      siloG: null,
    })

    if (!caseObj) {
      throw new Error('Failed to create case object')
    }

    console.log('Case object created:', {
      obId: caseObj.obId,
      nameSpace: caseObj.nameSpace,
      parentId: caseObj.parentId,
      name: caseName,
    })

    // Store case data as properties (following the useSaveActivity pattern)
    // Each field as a string property
    caseObj.case = String(caseData.case || '')
    caseObj.surgeon = String(caseData.surgeon || '')
    caseObj.hospital = String(caseData.hospital || '')
    caseObj.procedureDate = String(caseData.procedureDate || '')
    caseObj.participant = String(caseData.participant || '')
    caseObj.createdAt = new Date().toISOString()

    console.log('Case object properties set, saving to backend...')

    // Save to backend via Redux store (same as useObject hook does)
    store.dispatch(objectFunctions.saveObject({ object: caseObj }))

    console.log('Case saved successfully:', {
      obId: caseObj.obId,
      objName: caseObj.objName,
    })

    return caseObj
  } catch (error) {
    console.error('Error saving case to S48:', error)
    throw new Error(`Failed to save case: ${error.message}`)
  }
}

/**
 * Update an existing case
 * @param {Object} caseObj - The case object to update (must have obId)
 * @param {Object} caseData - Updated case data
 * @returns {Promise<Object>} The updated object from the backend
 */
export const updateCaseInS48 = async (caseObj, caseData) => {
  try {
    if (!caseObj?.obId) {
      throw new Error('Case object ID is required for update')
    }

    if (!caseData || typeof caseData !== 'object') {
      throw new Error('Case data is required')
    }

    // Update case properties
    caseObj.case = String(caseData.case || '')
    caseObj.surgeon = String(caseData.surgeon || '')
    caseObj.hospital = String(caseData.hospital || '')
    caseObj.procedureDate = String(caseData.procedureDate || '')
    caseObj.participant = String(caseData.participant || '')
    caseObj.updatedAt = new Date().toISOString()

    console.log('Updating case in S48 backend...')

    // Save updated object
    store.dispatch(objectFunctions.saveObject({ object: caseObj }))

    console.log('Case updated successfully:', {
      obId: caseObj.obId,
      objName: caseObj.objName,
    })

    return caseObj
  } catch (error) {
    console.error('Error updating case in S48:', error)
    throw new Error(`Failed to update case: ${error.message}`)
  }
}
