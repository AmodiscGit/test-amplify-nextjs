import { getUrl, uploadData, downloadData } from 'aws-amplify/storage'

export const uploadFileToS3 = async (key, file, type, access = 'public', onProgressCallback = null) => {
  try {
    const uploadResult = await uploadData({
      path: `${access}/${key}`,
      data: file,
      options: {
        //accessLevel: access ?? 'public',
        contentType: file?.type ?? type ?? 'text/html',
        // Support progress tracking via callback
        ...(onProgressCallback && {
          onProgress: (event) => {
            onProgressCallback({
              transferredBytes: event.transferredBytes,
              totalBytes: event.totalBytes,
              percent: Math.round((event.transferredBytes / event.totalBytes) * 100)
            })
          }
        })
      }
    }).result
    return uploadResult
  } catch (error) {
    console.error('Error in s3Manager, trying to put file', error.message)
  }
}

export const uploadBlobToS3 = async (key, blob, type, access = 'public') => {
  try {
    const result = await uploadData({
      path: key,
      data: blob,
      options: {
        accessLevel: access ?? 'public',
        contentType: type ?? 'text/html'
      }
    }).result
    return result
  } catch (error) {
    console.error('Error in s3Manager, trying to upload blob', error.message)
  }
}

export const getS3URL = async (key, expiresIn = 20, useAccelerateEndpoint = false) => {
  console.log(`getS3URL, key`, key)
  try {
    const url = await getUrl({
      path: key, //key.replace('public/', ''),
      options: {
        //accessLevel: 'public',
        validateObjectExistence: true,
        expiresIn: expiresIn, // validity of the URL, in seconds. defaults to 900 (15 minutes) and maxes at 3600 (1 hour)
        useAccelerateEndpoint: useAccelerateEndpoint // Whether to use accelerate endpoint
      }
    })
    return url
  } catch (error) {
    console.error('Error  in s3Manager, trying to get url', error.message)
  }
}

// Downloads file content to memory
export const downloadFileFromS3 = async (key, onProgressCallback = null) => {
  //console.log(`downloadFileFromS3 key`, key)
  console.group('Download started', key)

  const downloadResult = await downloadData({
    path: `public/${key}`,
    options: {
      onProgress: event => {
        console.log(`progress: ${(event.transferredBytes / event.totalBytes) * 100}%`)
        if (onProgressCallback) {
          onProgressCallback(event)
          console.log(event.transferredBytes)
        }
      }
    }
  }).result
  console.log('Download complete.', key)
  console.groupEnd()
  return downloadResult
}
