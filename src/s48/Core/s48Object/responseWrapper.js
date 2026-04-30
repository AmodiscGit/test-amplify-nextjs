import { makeObjectFromData, makeLightObjectFromData } from './objects/objectFactory'
import { createVirtualS48Object, createVirtualS48ObjectList, isLazyWrapEnabled } from './objects/lazyObjectProxy'

/**
 * Wraps objects in the response with the local object wrapper...
 * @date 5/12/2023 - 9:24:57 AM
 *
 * @param {*} response
 */
export const wrapResponse = async (response, lightWrap = false, extensionClass) => {
  //console.log(`wrapResponse. lightWrap = `, lightWrap)
  //console.log(`wrapResponse. response = `, response)
  try {
    // If lazy wrap is enabled and this is a standard (non-light) wrap, use virtual proxies
    const useLazy = isLazyWrapEnabled() && lightWrap === false

    if (response?.object) {
      //console.log("\\>\\>\\> wrapper raw obj response.object.subObs", response?.object?.subObs)
      response.object = useLazy
        ? createVirtualS48Object(response.object, extensionClass)
        : await makeObjectFromData(response.object, extensionClass)
      //console.log("\\>\\>\\> wrapper wrapped obj response.object.subObs", response?.object?.subObs)
    }
    if (response?.objects?.length) {
      response.objects = useLazy
        ? createVirtualS48ObjectList(response.objects, extensionClass)
        : await Promise.all(response.objects.map(obj => makeObjectFromData(obj, extensionClass)))
    }
  } catch (error) {
    console.error('wrapResponse error.', error.message)
  }
}

export const wrapResponseSuperLight = async response => {
  try {
    console.log(`wrapResponseSuperLight.`, response)
    if (response?.object) {
      if (lightWrap === false) {
        //console.log(">>>> wrapper raw obj response.object.subObs", response?.object?.subObs)
        response.object = await makeObjectFromData(response.object)
        //console.log(">>>> wrapper wrapped obj response.object.subObs", response?.object?.subObs)
      }
    }
    let wrappedArray = []
    if (response?.objects?.length) {
      if (lightWrap === false) {
        wrappedArray = await Promise.all(response.objects.map(obj => makeObjectFromData(obj)))
      } else {
        wrappedArray = await Promise.all(response.objects.map(obj => makeLightObjectFromData(obj)))
      }
      //console.log("Wrapped array = ", wrappedArray)
      response.objects = wrappedArray
    }
  } catch (error) {
    console.error('wrapResponse error.', error.message)
  }
}
