import { executeMutation } from './mutationExecutor'

export const gqlDeleteFileFromObject = async (fileKey) => {
  const deleteFileMutation = `mutation deleteFileMutation {
  removeFileFromObjectV1(
    fileKey: "${fileKey}") {
    count
    message
    statusCode
  }
}`

  try {
    let response = await executeMutation(deleteFileMutation, 'removeFileFromObjectV1')
    return response
  } catch (error) {
    console.error("Error deleteFileMutation", error.message)
    return null
  }
}

