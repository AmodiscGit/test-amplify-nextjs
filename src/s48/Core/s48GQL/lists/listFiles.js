import { generateClient } from 'aws-amplify/api';
const client = generateClient()

export const gqlListFiles = async (obId, fileGroup) => {
  const queryString = `query listFilesV1Query {
  listFilesV1(fileGroup: "${fileGroup}", obId: "${obId}") {
    files {
      fileContentType
      displaySize
      fileKey
      fileLastMod
      fileName
      fileVersion
      uploadedBy
      uploadedById
    }
    statusCode
    message
    count
  }
}`

  const startTime = Date.now();
  try {
    console.log(`⏱️ [gqlListFiles] Executing GraphQL listFilesV1(${obId}, ${fileGroup})`);
    
    const query = await client.graphql({ query: queryString });
    
    const elapsed = Date.now() - startTime;
    const count = query?.data?.listFilesV1?.count || 0;
    console.log(`⏱️ [gqlListFiles] GraphQL query completed in ${elapsed}ms, got ${count} files`);
    
    let response = query.data.listFilesV1
    //console.log("DAL gqlListFiles result", queryResult)
    return response
  } catch (error) {
    const elapsed = Date.now() - startTime;
    console.error(`⏱️ [gqlListFiles] GraphQL query FAILED after ${elapsed}ms:`, error.message)
    console.error("Full error", error)
  }

}

