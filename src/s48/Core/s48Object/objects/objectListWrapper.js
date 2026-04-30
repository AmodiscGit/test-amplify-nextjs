import { makeObjectFromData, makeLightObjectFromData } from './objectFactory'
import { superLightInstance } from '../../s48SuperLightObject/s48LightObject'
import { createVirtualS48ObjectList, isLazyWrapEnabled } from './lazyObjectProxy'

export const wrapObjectList = async (objects, lightWrap = false, standardWrap = true) => {
  if (objects?.length) {
    const useLazy = isLazyWrapEnabled() && lightWrap === false && standardWrap === true
    if (useLazy) {
      return createVirtualS48ObjectList(objects)
    }

    let wrappedArray = []
    if (lightWrap === false) {
      if (standardWrap === true) {
        wrappedArray = await Promise.all(objects.map(obj => makeObjectFromData(obj))) // Implicit return
      } else {
        wrappedArray = objects.map(obj => {
          console.log(`wrapObjectList superLightInstance`, obj)
          superLightInstance(obj)
        })
      }
      return wrappedArray
    } else {
      const wrappedArray = await Promise.all(
        objects.map(
          obj => makeLightObjectFromData(obj) // Implicit return
        )
      )
      return wrappedArray
    }
  }
  return []
}

export const wrapObjectListSuperLight = async objects => {
  if (objects?.length) {
    if (lightWrap === false) {
      const wrappedArray = await Promise.all(
        objects.map(
          obj => makeObjectFromData(obj) // Implicit return
        )
      )
      return wrappedArray
    } else {
      const wrappedArray = await Promise.all(
        objects.map(
          obj => makeLightObjectFromData(obj) // Implicit return
        )
      )
      return wrappedArray
    }
  }
  return []
}
