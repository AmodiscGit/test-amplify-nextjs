import { executeMutation } from './mutationExecutor'

export const gqlGenerateMetadata = async (obId) => {
  const generateMetadataMutation = `mutation generateMetadataMutation {
  generateMetaDataV1(obId: "${obId}") {
    message
    statusCode
  }
}`

  try {
    let response = await executeMutation(generateMetadataMutation, 'generateMetaDataV1')
    return response
  } catch (error) {
    console.error("Error generateMetadataMutation", error.message)
    return null
  }
}

