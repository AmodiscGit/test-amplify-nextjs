import { superLightInstance } from './s48LightObject'


export const wrapSuperLightResponse = async (response) => {
  //console.log("Super Light Wrapping = ", response)
  try {
    if (response?.object) {
      response.object = superLightInstance(response.object)
      return
    }
    let wrappedArray = []
    if (response?.objects?.length) {
      wrappedArray = response.objects.map(obj =>
        superLightInstance(obj) // Implicit return
      )
      //console.log("Super Light Wrapped array = ", wrappedArray)
      response.objects = wrappedArray
      return
    }
  } catch (error) {
    console.error("wrapSuperLightResponse error.", error.message)
  }
}
