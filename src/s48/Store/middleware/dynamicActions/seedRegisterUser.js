//IT IS NOT POSSIBLE TO DIRECTLY CREATE A USER - THE USER HAD TO BE SEEDED FROM
//ANOTHER OBJECT THAT HAS THE APPROPRIATE PROPERTIES
//IN THIS WAY WE CAN DO ALL SORTS OF GOOD STUFF LIKE WORKFLOW AND APPROVAL OF SYSTEM USERS
import { gqlAPISeedUserRegistration } from 'src/s48/Core/s48GQL/gqlAPI'

export const seedRegisteredUserExecution = async params => {
  console.log('seedRegisteredUserExecution', params)
  try {
    const dynamicAction = params?.dynamicAction
    if (!dynamicAction) {
      console.error('No dynamic action provided')
      return
    }
    const userSeedParams = dynamicAction?.userSeedParams
    if (!userSeedParams) {
      console.error('No user seed params provided')
      return
    }
    console.log('userSeedParams', userSeedParams)
    const object = params?.object
    const obId = parseValue(userSeedParams?.obId, object)
    console.log('obId', obId)
    const parentId = parseValue(userSeedParams?.parentId, object)
    const archiveSeed = parseValue(userSeedParams?.archiveSeed, object)
    const seedNsChange = parseValue(userSeedParams?.seedNsChange, object)
    const group = dynamicAction?.group

    const mutationPrams = {
      obId,
      seedNsChange,
      parentId,
      group,
      archiveSeed,
      wrap: true
    }
    console.log('mutationPrams', mutationPrams)
    const result = await gqlAPISeedUserRegistration(mutationPrams)
  } catch (error) {
    console.error('Error in seedRegisteredUserExecution:', error)
  }
}

const parseValue = (value, object) => {
  if (typeof value === 'string') {
    return value.replace(/\$\{(\w+)\}/g, (_, key) => object[key] || '')
  }
  return value
}
