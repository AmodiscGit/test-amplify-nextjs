import { executeMutation } from './mutationExecutor'
import awsmobile from '../../../../aws-exports'

export const gqlAddFileToObject = async fileInfo => {
  //console.log(`gqlAddFileToObject fileInfoIN`, fileInfo)

  const awsBucket = awsmobile.aws_user_files_s3_bucket
  const awsRegion = awsmobile.aws_user_files_s3_bucket_region

  if (!awsBucket) throw new Error('gqlAddFileToObject: awsBucket is not configured')
  //if (!awsRegion) throw new Error("gqlAddFileToObject: awsRegion is not configured")

  const addFileToObjectMutation = `mutation addFileToObjectMutation {
  addFileToObjectV1(fileUploadInfo:
      {
        awsRegion: "${awsRegion}",
        awsBucket: "${awsBucket}"
        fileKey: "${fileInfo.key}",
        fileContentType: "${fileInfo.type}",
        fileGroup: "${fileInfo.group}",
        fileLastMod: "${fileInfo.lastModified}",
        fileName: "${fileInfo.name}",
        fileSize: "${fileInfo.size}",
        parentId: "${fileInfo.parentId}"
      }) {
      count
      detail
    fileInfo {
        displaySize
        fileGroup
        fileVersion
        fileContentType
        fileKey
        fileLastMod
        fileName
        uploadedBy
        uploadedById
      }
      message
      statusCode
    }
}`

  try {
    let response = await executeMutation(addFileToObjectMutation, 'addFileToObjectV1')
    //console.log("addFileToObjectMutation response", response)
    return response
  } catch (error) {
    console.error('Error addFileToObjectMutation addFileToObjectV1', error)
    return null
  }
}
