import { uploadFileToS3, uploadBlobToS3, getS3URL, downloadFileFromS3 } from '../../s48FileStorage/s3Manager'
import { gqlAPIAddFileToObject, gqlAPIListFiles } from '../../s48GQL/gqlAPI'

export class FileManager {
  constructor() { }
  listObjectFiles = async (obId: string, group: string) => {
    //lists all files associated with an object for a group with the following info on each file:
    // files {
    //   fileContentType
    //   displaySize
    //   fileKey
    //   fileLastMod
    //   fileName
    //   fileVersion
    //   uploadedBy
    //   uploadedById
    // }
    //fileKey is then used in the getURL and downloadFile methods
    return await gqlAPIListFiles(obId, group)
  }

  /**
  * Asynchronously uploads a file to S3 storage without writing to the database
  * you generally would not use this unless you are doing something really edge case
  * OR you are handling the gqlAPIAddFileToObject that will associate the upload with an object
  * @param key The key (unique identifier) under which the file is stored in S3.
  * @param file The file object or data to be uploaded.
  * @param type The MIME type of the file
  * @param onProgressCallback Optional callback function to track upload progress
  * @returns A promise that resolves with the result of the upload operation.
  */
  uploadFileRaw = async (key: String, file: any, type: String, onProgressCallback?: any): Promise<any> => {
    return await uploadFileToS3(key, file, type, 'public', onProgressCallback)
  }

  uploadBlobRaw = async (key: String, file: any): Promise<any> => {
    return await uploadBlobToS3(key, file)
  }


  /**
 * Asynchronously uploads a file to S3 snd stores against an object by id and group
 *
 * @param key The key (unique identifier) under which the file is stored in S3.
 * @param file The file object or data to be uploaded.
 * @param parentId The obId of the object to upload the file to.
 * @param group The name of the group the file will be stored against the object.
 * @returns A promise that resolves with the result of the upload operation.
 */
  uploadFileToS48 = async (file: any, parentId: string, group: string, type: string, fileInfo: any): Promise<any> => {
    try {
      const timeStamp = Date.now() //the timestamp makes this particular version unique... //thats all we need for file upload..
      const fileName = file?.name ?? fileInfo?.name
      const fileKeyName = `${timeStamp}-${fileName.replace(/[^a-zA-Z0-9.]/g, "").replace(/\s+/g, "")}`;
      const fileKeyNameLowered = fileKeyName.toLowerCase();
      const fileGroup = group.replace(' ', '').toUpperCase()
      const listKey = `${parentId}| ${fileGroup}`
      const key = `${parentId}/${fileGroup}/${fileKeyNameLowered}` // NO public/ prefix - s3Manager adds it via access param
      //  console.log("pre- s3 upload....>", file)
      const uploadResult = await uploadFileToS3(key, file, fileInfo?.type) // s3Manager will add public/ prefix
      const s48fileInfo = {
        key: key, // NO public/ prefix - gqlAPIAddFileToObject adds it
        type: fileInfo?.type ?? file.type,
        lastModified: file?.lastModified ?? fileInfo?.lastModified,
        name: fileName,
        size: file?.size ?? fileInfo?.size,
        group: fileGroup,
        parentId: parentId
      }
      const fwResult = await gqlAPIAddFileToObject(s48fileInfo)
      return fwResult
    } catch (error) {
      console.error(`Error in FileManager uploadFileToS48`, error.message)
      return null
    }
  }

  getURL = async (key: String, expiresIn: number, useAccelerateEndpoint: boolean): Promise<any> => {
    //console.log(`getURL, key`, key)
    //returns an object StorageGetUrlOutput
    //the link is in url.href
    return await getS3URL(key, expiresIn, useAccelerateEndpoint)
  }

  downloadFile = async (key: String): Promise<any> => {
    //returns a structure that contains a number of formats in the body
    //you can decide what to do with them
    return await downloadFileFromS3(key)
  }

}
