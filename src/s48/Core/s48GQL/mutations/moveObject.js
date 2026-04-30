//we can give it new parentId and save
import { gqlGetById } from '../query/getById'
import { gqlSaveObject } from './saveObject'
//import { gqlListAncestors } from '../lists/listAncestors'

//GET ANCESTORS OF TARGET TO CHECK MOVING OBJECT ISNT ANCESTOR...

export const gqlMoveObject = async (targetId, obId, wrap = true) => {
  // const ancestors = await gqlListAncestors(targetId)
  // if (ancestors) {

  // }
  // const findInAncestors = ancestors.objects.find((obj) => obj.obId === obId)
  // if (!findInAncestors) {
  try {
    console.log(`gqlMoveObject targetId, obId`, targetId, obId)
    const targetObj = await gqlGetById(targetId)
    if (targetObj) {
      const movingObjectResult = await gqlGetById(obId, wrap)
      if (movingObjectResult?.object) {
        const movingObject = movingObjectResult.object.clone()
        if (!movingObject) {
          throw new Error('You do not have access to the object to be moved')
        } else {
          console.log(`gqlMoveObject moving object`, movingObject.objName)
          if (movingObject.parentId !== targetId) {
            //console.log(`gqlMoveObject changing from ${movingObject.parentId} to ${targetId} prev parentId`,)
            movingObject.parentId = targetId
            // console.log(`gqlMoveObject changed parentId`, movingObject.parentId)
            const savedObj = await gqlSaveObject(movingObject)
            //console.log(`gqlMoveObject saved version`, movingObject.parentId)
            return savedObj
          } else {
            console.warn('Cant move to the same parent')
            return movingObject
          }
        }
      }
    } else {
      throw new Error('Target object does not exist')
    }
  } catch (error) {
    console.error(`gqlMoveObject`, error.message)
  }
}
